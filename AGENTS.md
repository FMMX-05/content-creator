@'
import hashlib
import os
import re
import sys
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from html.parser import HTMLParser

import requests
from supabase import Client, create_client

OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", "nomic-embed-text")


class CleanHTMLParser(HTMLParser):
    def _init_(self):
        super()._init_()
        self.skip_depth = 0
        self.in_title = False
        self.title_parts = []
        self.text_parts = []

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if t in {"script", "style", "nav", "footer", "header", "noscript", "svg"}:
            self.skip_depth += 1
        elif t == "title" and self.skip_depth == 0:
            self.in_title = True

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in {"script", "style", "nav", "footer", "header", "noscript", "svg"} and self.skip_depth > 0:
            self.skip_depth -= 1
        elif t == "title":
            self.in_title = False
        elif t in {"p", "h1", "h2", "h3", "h4", "li", "br", "div", "section"} and self.skip_depth == 0:
            self.text_parts.append("\n")

    def handle_data(self, data):
        if self.skip_depth > 0:
            return
        cleaned = data.strip()
        if not cleaned:
            return
        if self.in_title:
            self.title_parts.append(cleaned)
        self.text_parts.append(cleaned + " ")


def get_supabase() -> Client:
    url = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL") or "http://127.0.0.1:54321"
    key = os.getenv("SUPABASE_KEY") or os.getenv("VITE_SUPABASE_PUBLISHABLE_KEY")
    if not key:
        raise RuntimeError("Set SUPABASE_KEY first.")
    return create_client(url, key)


def embed_text(text: str):
    res = requests.post(
        f"{OLLAMA_URL}/api/embeddings",
        json={"model": OLLAMA_EMBED_MODEL, "prompt": text},
        timeout=60,
    )
    res.raise_for_status()
    return res.json()["embedding"]


def chunk_text(text: str, size: int = 900, overlap: int = 150):
    cleaned = re.sub(r"\n{3,}", "\n\n", re.sub(r"[ \t]+", " ", text)).strip()
    if not cleaned:
        return []
    chunks = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + size)
        chunks.append(cleaned[start:end].strip())
        if end >= len(cleaned):
            break
        start = max(0, end - overlap)
    return [c for c in chunks if c]


def is_denied(url: str, denylist) -> bool:
    return any(re.search(p, url, re.IGNORECASE) for p in denylist)


def expand_sitemaps(sb: Client, denylist) -> None:
    sitemaps = (
        sb.table("crawl_sources")
        .select("id, url, collection, visibility")
        .eq("enabled", True)
        .eq("kind", "sitemap")
        .execute()
        .data
        or []
    )
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    for sm in sitemaps:
        try:
            resp = requests.get(sm["url"], timeout=20, headers={"User-Agent": "ContentCompassBot/1.0"})
            resp.raise_for_status()
            root = ET.fromstring(resp.text)
            added = 0
            for url_el in root.findall("sm:url", ns):
                loc = url_el.findtext("sm:loc", default="", namespaces=ns).strip()
                lastmod = url_el.findtext("sm:lastmod", default="", namespaces=ns).strip() or None
                if not loc or is_denied(loc, denylist):
                    continue
                sb.table("crawl_sources").upsert(
                    {
                        "url": loc,
                        "kind": "page",
                        "collection": sm["collection"],
                        "visibility": sm["visibility"],
                        "enabled": True,
                        "last_lastmod": lastmod,
                    },
                    on_conflict="url",
                    ignore_duplicates=True,
                ).execute()
                added += 1
            sb.table("crawl_sources").update(
                {"status": "Indexed", "last_crawled": datetime.now(timezone.utc).isoformat()}
            ).eq("id", sm["id"]).execute()
            print(f"[SITEMAP] {sm['url']} -> {added} URLs checked")
        except Exception as exc:
            print(f"[SITEMAP ERR] {sm['url']} -> {exc}")


def main() -> None:
    refresh = "--refresh" in sys.argv
    sb = get_supabase()
    denylist = [r["pattern"] for r in (sb.table("crawl_denylist").select("pattern").execute().data or [])]

    expand_sitemaps(sb, denylist)

    query = (
        sb.table("crawl_sources")
        .select("id, url, kind, collection, visibility")
        .eq("enabled", True)
        .eq("kind", "page")
    )
    if not refresh:
        query = query.eq("status", "Pending").limit(50)

    rows = query.execute().data or []
    print(f"Found {len(rows)} pages ({'refresh' if refresh else 'pending'})...")

    for row in rows:
        url = row["url"]
        if is_denied(url, denylist):
            sb.table("crawl_sources").update({"status": "Skipped"}).eq("id", row["id"]).execute()
            print(f"[SKIP denylist] {url}")
            continue
        try:
            resp = requests.get(url, timeout=20, headers={"User-Agent": "ContentCompassBot/1.0"})
            resp.raise_for_status()
            parser = CleanHTMLParser()
            parser.feed(resp.text)
            title = " ".join(parser.title_parts).strip() or url
            chunks = chunk_text("".join(parser.text_parts))
            if not chunks:
                sb.table("crawl_sources").update({"status": "Failed"}).eq("id", row["id"]).execute()
                continue

            content_hash = hashlib.sha256("\n".join(chunks).encode("utf-8")).hexdigest()
            existing = (
                sb.table("kb_sources")
                .select("id, content_hash")
                .eq("source_ref", url)
                .limit(1)
                .execute()
                .data
            )
            if existing and existing[0].get("content_hash") == content_hash:
                sb.table("crawl_sources").update(
                    {"status": "Indexed", "last_crawled": datetime.now(timezone.utc).isoformat()}
                ).eq("id", row["id"]).execute()
                print(f"[UNCHANGED] {title[:60]}")
                continue

            src_res = (
                sb.table("kb_sources")
                .upsert(
                    {
                        "title": title[:160],
                        "collection": row["collection"],
                        "source_type": "url",
                        "source_ref": url,
                        "status": "Indexed",
                        "visibility": row["visibility"],
                        "chunks": len(chunks),
                        "passage": chunks[0][:240],
                        "content_hash": content_hash,
                    },
                    on_conflict="source_ref",
                )
                .execute()
            )
            source_id = src_res.data[0]["id"]
            sb.table("kb_chunks").delete().eq("source_id", source_id).execute()
            chunk_rows = [
                {
                    "source_id": source_id,
                    "collection": row["collection"],
                    "visibility": row["visibility"],
                    "chunk_index": i,
                    "content": c,
                    "embedding": embed_text(c),
                    "metadata": {"url": url},
                }
                for i, c in enumerate(chunks)
            ]
            sb.table("kb_chunks").insert(chunk_rows).execute()
            sb.table("crawl_sources").update(
                {"status": "Indexed", "last_crawled": datetime.now(timezone.utc).isoformat()}
            ).eq("id", row["id"]).execute()
            tag = "UPDATED" if existing else "OK"
            print(f"[{tag}] {title[:60]} ({len(chunks)} chunks)")
        except Exception as exc:
            sb.table("crawl_sources").update({"status": "Failed"}).eq("id", row["id"]).execute()
            print(f"[ERR] {url} -> {exc}")


main()
'@ | Set-Content -Path "scripts\crawl_kb.py" -Encoding UTF8
"""One-time seed script for loading the 19 extracted Google Drive files into Supabase RAG."""

from __future__ import annotations

import hashlib
import os
import re
import sys
import xml.etree.ElementTree as ET
from pathlib import Path
from typing import Any

import openpyxl
import requests
from pypdf import PdfReader
from supabase import Client, create_client

EMBED_PROVIDER = os.getenv("EMBED_PROVIDER", "ollama").lower()
OLLAMA_URL = os.getenv("OLLAMA_URL", "http://localhost:11434")
OLLAMA_EMBED_MODEL = os.getenv("OLLAMA_EMBED_MODEL", "nomic-embed-text")
OPENAI_API_KEY = os.getenv("OPENAI_API_KEY", "")

MD_COLLECTION_MAP = {
    "01_Org_Types.md": ("Founder knowledge", "public", {}),
    "02_Lines_of_Business.md": ("Platform docs", "public", {}),
    "03_Personas.md": ("Founder knowledge", "public", {}),
    "04_Competitors_by_Segment.md": ("Market context", "internal_only", {}),
    "05_Live_Customers.md": ("Founder knowledge", "internal_only", {"compliance_rules": True}),
    "06_Website_URLs.md": ("Platform docs", "public", {}),
}

STYLE_GUIDE_TEXT = """Brand Rules — Cogitate Style Guide
Tagline: Insurance Technology by Insurance People — Trusted technology partners to insurers of all sizes.
Brand Mood: Formal (~82%), Progressive (~82%), Simple/Clear (~76%), Restrained/Balanced warmth (~68%), Corporate (~24% toward casual), balanced Accessible/Serious.
Adjectives: confident, friendly, thoughtful, happy, professional.
Visual Brand: Primary #2D76FF, Deep #1851B3, Navy #022960, Accent #FF700B.
Typography: Roboto (primary), Raleway (alternate)."""


def get_supabase() -> Client:
    url = os.getenv("SUPABASE_URL") or os.getenv("VITE_SUPABASE_URL")
    key = os.getenv("SUPABASE_KEY") or os.getenv("SUPABASE_SERVICE_ROLE_KEY") or os.getenv("VITE_SUPABASE_PUBLISHABLE_KEY")
    if not url or not key:
        raise RuntimeError("Set SUPABASE_URL and SUPABASE_KEY (or VITE_SUPABASE_URL / VITE_SUPABASE_PUBLISHABLE_KEY).")
    return create_client(url, key)


def embed_text(text: str) -> list[float]:
    if EMBED_PROVIDER == "openai":
        if not OPENAI_API_KEY:
            raise RuntimeError("OPENAI_API_KEY is required when EMBED_PROVIDER=openai.")
        res = requests.post(
            "https://api.openai.com/v1/embeddings",
            headers={"Authorization": f"Bearer {OPENAI_API_KEY}"},
            json={"model": "text-embedding-3-small", "input": text},
            timeout=60,
        )
        res.raise_for_status()
        return res.json()["data"][0]["embedding"]

    res = requests.post(
        f"{OLLAMA_URL}/api/embeddings",
        json={"model": OLLAMA_EMBED_MODEL, "prompt": text},
        timeout=60,
    )
    res.raise_for_status()
    return res.json()["embedding"]


def load_denylist(sb: Client) -> list[str]:
    rows = sb.table("crawl_denylist").select("pattern").execute().data or []
    return [row["pattern"] for row in rows]


def is_denied(url: str, denylist: list[str]) -> bool:
    return any(re.search(pattern, url, re.IGNORECASE) for pattern in denylist)


def chunk_text(text: str, size: int = 900, overlap: int = 150) -> list[str]:
    cleaned = re.sub(r"\n{3,}", "\n\n", text).strip()
    if not cleaned:
        return []
    chunks: list[str] = []
    start = 0
    while start < len(cleaned):
        end = min(len(cleaned), start + size)
        chunks.append(cleaned[start:end].strip())
        if end >= len(cleaned):
            break
        start = max(0, end - overlap)
    return [c for c in chunks if c]


def split_markdown_headings(text: str) -> list[str]:
    sections = re.split(r"(?m)^(?=##\s+)", text.strip())
    return [s.strip() for s in sections if s.strip()]


def upsert_source_and_chunks(
    sb: Client,
    *,
    title: str,
    collection: str,
    source_type: str,
    source_ref: str,
    visibility: str,
    chunks_with_meta: list[tuple[str, dict[str, Any]]],
    metadata: dict[str, Any] | None = None,
) -> None:
    joined = "\n".join(c for c, _ in chunks_with_meta)
    content_hash = hashlib.sha256(joined.encode("utf-8")).hexdigest()
    passage = (chunks_with_meta[0][0][:240] if chunks_with_meta else "")

    res = (
        sb.table("kb_sources")
        .upsert(
            {
                "title": title,
                "collection": collection,
                "source_type": source_type,
                "source_ref": source_ref,
                "status": "Indexed",
                "visibility": visibility,
                "chunks": len(chunks_with_meta),
                "passage": passage,
                "content_hash": content_hash,
                "metadata": metadata or {},
            },
            on_conflict="source_ref",
        )
        .execute()
    )
    source_id = res.data[0]["id"]
    sb.table("kb_chunks").delete().eq("source_id", source_id).execute()

    rows = []
    for idx, (content, chunk_meta) in enumerate(chunks_with_meta):
        rows.append(
            {
                "source_id": source_id,
                "collection": collection,
                "visibility": visibility,
                "chunk_index": idx,
                "content": content,
                "embedding": embed_text(content),
                "metadata": chunk_meta,
            }
        )
    if rows:
        sb.table("kb_chunks").insert(rows).execute()
    print(f"[OK] {title} -> {collection} ({visibility}, {len(rows)} chunks)")


def seed_urls(sb: Client, urls: list[tuple[str, str | None]], collection: str, denylist: list[str]) -> None:
    for url, lastmod in urls:
        clean = url.strip().rstrip(").,")
        if not clean.startswith("http") or is_denied(clean, denylist):
            continue
        sb.table("crawl_sources").upsert(
            {
                "url": clean,
                "kind": "page",
                "collection": collection,
                "visibility": "public",
                "enabled": True,
                "last_lastmod": lastmod,
            },
            on_conflict="url",
        ).execute()


def process_markdown(sb: Client, path: Path, denylist: list[str]) -> None:
    collection, visibility, meta = MD_COLLECTION_MAP.get(path.name, ("Founder knowledge", "public", {}))
    text = path.read_text(encoding="utf-8")
    sections = split_markdown_headings(text)
    chunks = [(sec, {"file": path.name}) for sec in sections]
    upsert_source_and_chunks(
        sb,
        title=path.name,
        collection=collection,
        source_type="drive_file",
        source_ref=f"drive/{path.name}",
        visibility=visibility,
        chunks_with_meta=chunks,
        metadata=meta,
    )
    if path.name == "06_Website_URLs.md":
        found = [(u, None) for u in re.findall(r"https?://[^\s)>\"']+", text) if "#" not in u]
        seed_urls(sb, found, "Platform docs", denylist)


def process_pdf(sb: Client, path: Path) -> None:
    if path.name == "Cogitate Style Guide.pdf":
        upsert_source_and_chunks(
            sb,
            title=path.name,
            collection="Brand rules",
            source_type="manual_rule",
            source_ref=f"drive/{path.name}",
            visibility="public",
            chunks_with_meta=[(STYLE_GUIDE_TEXT, {"visual_deck": True})],
            metadata={"source": "visual_slide_deck"},
        )
        return

    collection = "Market context" if "AM Best" in path.name else "Domain reference"
    reader = PdfReader(str(path))
    chunks: list[tuple[str, dict[str, Any]]] = []
    for page_num, page in enumerate(reader.pages, start=1):
        text = page.extract_text() or ""
        for piece in chunk_text(text, size=900, overlap=150):
            chunks.append((piece, {"page": page_num, "file": path.name}))
    upsert_source_and_chunks(
        sb,
        title=path.name,
        collection=collection,
        source_type="drive_file",
        source_ref=f"drive/{path.name}",
        visibility="public",
        chunks_with_meta=chunks,
    )


def process_xlsx(sb: Client, path: Path) -> None:
    wb = openpyxl.load_workbook(path, data_only=True)
    ws = wb["Content Sources"] if "Content Sources" in wb.sheetnames else wb.active
    headers = [str(c.value or "").strip() for c in next(ws.iter_rows(min_row=1, max_row=1))]
    lines: list[tuple[str, dict[str, Any]]] = []
    for row_idx, row in enumerate(ws.iter_rows(min_row=2, values_only=True), start=2):
        if not any(row):
            continue
        vals = {headers[i]: (str(row[i]).strip() if i < len(row) and row[i] is not None else "") for i in range(len(headers))}
        line = " | ".join(f"{k}: {v}" for k, v in vals.items() if v)
        lines.append((line, {"row": row_idx, "file": path.name}))
    upsert_source_and_chunks(
        sb,
        title=path.name,
        collection="Market context",
        source_type="drive_file",
        source_ref=f"drive/{path.name}",
        visibility="internal_only",
        chunks_with_meta=lines,
    )


def process_sitemap(sb: Client, path: Path, denylist: list[str]) -> None:
    collection = "Platform docs" if "page-sitemap" in path.name else "Published content"
    tree = ET.parse(path)
    root = tree.getroot()
    ns = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
    urls: list[tuple[str, str | None]] = []
    for url_el in root.findall("sm:url", ns):
        loc = url_el.findtext("sm:loc", default="", namespaces=ns).strip()
        lastmod = url_el.findtext("sm:lastmod", default="", namespaces=ns).strip() or None
        if loc:
            urls.append((loc, lastmod))
    seed_urls(sb, urls, collection, denylist)
    print(f"[OK] {path.name} -> queued {len(urls)} URLs (denylist filtered) into crawl_sources")


def main() -> None:
    if len(sys.argv) < 2:
        raise SystemExit("Usage: py scripts/seed_drive_kb.py <path-to-extracted-drive-folder>")
    drive_dir = Path(sys.argv[1])
    if not drive_dir.is_dir():
        raise SystemExit(f"Folder not found: {drive_dir}")

    sb = get_supabase()
    denylist = load_denylist(sb)

    for file_path in sorted(drive_dir.rglob('*')):
        if not file_path.is_file():
            continue
        suffix = file_path.suffix.lower()
        if suffix == ".md":
            process_markdown(sb, file_path, denylist)
        elif suffix == ".pdf":
            process_pdf(sb, file_path)
        elif suffix == ".xlsx":
            process_xlsx(sb, file_path)
        elif suffix == ".xml":
            process_sitemap(sb, file_path, denylist)
        else:
            print(f"[SKIP] {file_path.name}")


if __name__ == "__main__":
    main()







$root = 'D:\fmmx_2026\content-compass'
$stamp = Get-Date -Format yyyyMMdd_HHmmss
Copy-Item "$root\src" "$root\src_backup_$stamp" -Recurse
$dot = [string][char]0xB7

$files = @(
  'src\components\studio\ContentStudio.tsx',
  'src\components\studio\RequestComposer.tsx',
  'src\components\studio\ReviewWorkspace.tsx',
  'src\routes\index.tsx',
  'src\routes\__root.tsx',
  'src\services\api.ts'
)

$pairs = @'
 sample source${ ::: {NONE}
added to the local queue. ::: added to the queue.
The sample source ::: The source
Sample reminder ::: Reminder
Switch sample role ::: Switch role
${item} sample role. ::: ${item} role.
<span>Sample data {DOT} For internal review only</span> ::: <span>For internal review only</span>
Powered by ModNexus <span>{DOT}</span> Sample workspace ::: Powered by ModNexus
Choose a sample role to explore the studio. ::: Choose your role to continue.
htmlFor="login-role">Sample role<Select ::: htmlFor="login-role">Role<Select
Enter sample workspace ::: Enter workspace
<p className="mt-4 text-center text-[11px] leading-5 text-muted-foreground">Demo sign-in only. No account or external service is used.</p> ::: {NONE}
THIS IS A SAMPLE EXPERIENCE ::: MODNEXUS WORKSPACE
2026 Content Producer Studio ::: 2026 ModNexus
eyebrow="Wednesday, November 11" title="Good morning, Maya" ::: eyebrow={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} title="Welcome back"
all sample requests ::: all requests
Your sample workspace ::: Your workspace
Guardrail results are examples for this sample workspace. ::: Every draft is checked against your guardrails.
YOUR SAMPLE DRAFT IS TAKING SHAPE ::: YOUR DRAFT IS TAKING SHAPE
Sample generation {DOT} ::: Generation {DOT}
Working with local sample data ::: Checking against your knowledge base
} sample draft${ ::: } draft${
Find a sample request ::: Find a request
 Every item here is illustrative sample data. ::: {NONE}
sample documents in your workspace ::: documents in your workspace
Only sample data is included in this workspace. ::: Sorting and filtering will be added soon.
 {DOT} sample record only ::: {NONE}
Source details {DOT} sample ::: Source details
Sample passage ::: Passage
This illustrative sample is not verified reference material. ::: Verify this passage against the original document.
A shared sample rubric ::: A shared rubric
Sample voice settings saved locally. ::: Voice settings saved.
Sample copy {DOT} not a company claim ::: Illustration of the tone
Sample banned phrase added. ::: Phrase added to words to avoid.
Add example guardrail ::: Add phrase to avoid
this sample rubric ::: this rubric
A sample timeline of reviews ::: A timeline of reviews
Sample audit records {DOT} local to this preview ::: Activity recorded in this workspace
Manage your sample profile ::: Manage your profile
 {DOT} Sample profile ::: {NONE}
maya.chen@example.test ::: user@modnexus.com
Current sample role ::: Current role
in this sample workspace. ::: in your workspace.
Actions vary by role in this sample experience. ::: Actions vary by role.
Explore all sample workspace controls. ::: Full access to all workspace controls.
Manage source examples and voice guidance. ::: Manage sources and voice guidance.
Sample preview only. This page does not send data to an external service. ::: This page does not send data to an external service.
All generated content is sample output and needs human review. ::: All generated content needs human review.
e.g. Modernising policy administration ::: e.g. Your topic for the next article
Loading sample draft ::: Loading draft
} sample downloaded. ::: } downloaded.
This local sample is plain text ::: This export is plain text
revise this sample draft ::: revise this draft
"Sample draft approved." ::: "Draft approved."
Sample draft {DOT} Version ::: Draft {DOT} Version
<span className="ml-auto text-xs text-muted-foreground">Sample data</span> ::: {NONE}
Sample draft {DOT} {content ::: Draft {DOT} {content
This 40% sample claim is intentionally unsupported. ::: This claim has no supporting source.
The related sample claim ::: The related claim
This sample feedback ::: This feedback
Approve this sample draft? ::: Approve this draft?
the local sample request ::: the request
A sample workspace for requesting, reviewing and approving insurance marketing content. ::: ModNexus workspace for requesting, reviewing and approving marketing content.
Recently added sample source. ::: Recently added source.
'@ -split "`r?`n" | Where-Object { $_.Trim() }

$text = @{}
foreach ($f in $files) { $text[$f] = [IO.File]::ReadAllText("$root\$f", [Text.Encoding]::UTF8) }

$miss = @()
foreach ($line in $pairs) {
  $a, $b = $line -split ' ::: ', 2
  $a = $a.Replace('{DOT}', $dot)
  $b = $b.Replace('{DOT}', $dot)
  if ($b -eq '{NONE}') { $b = '' }
  $hit = 0
  foreach ($f in $files) {
    if ($text[$f].Contains($a)) { $text[$f] = $text[$f].Replace($a, $b); $hit++ }
  }
  if (-not $hit) { $miss += $a }
}

# dashboard "Sample workspace" banner removed completely
$f0 = 'src\components\studio\ContentStudio.tsx'
$text[$f0] = [regex]::Replace($text[$f0], '<div className="sample-banner">.*?</div>', '')

$enc = New-Object Text.UTF8Encoding($false)
foreach ($f in $files) { [IO.File]::WriteAllText("$root\$f", $text[$f], $enc) }

Write-Host "Done. Backup: src_backup_$stamp" -ForegroundColor Green
if ($miss.Count) { Write-Host "Not found (already changed or different text):" -ForegroundColor Yellow; $miss }
Select-String -Path "$root\src\components\studio\*.tsx","$root\src\routes\*.tsx" -Pattern 'sample' -SimpleMatch | ForEach-Object { "$($_.Filename):$($_.LineNumber)" }
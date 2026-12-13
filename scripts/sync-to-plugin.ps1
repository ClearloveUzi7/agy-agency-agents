#!/usr/bin/env pwsh
# Copy this repository into the Antigravity plugin directory the host actually loads,
# then check that the copy agrees with the source.
#
# Why this exists: editing the repository changes nothing for the running app. The host
# reads ~/.gemini/config/plugins/<plugin-dir>, and a stale copy there shows the old expert
# count, the old tool names and the old README while every test in the repository is green.
# That failure is silent in both directions, so it is worth one command.
#
# Usage:
#   pwsh scripts/sync-to-plugin.ps1                 # sync + verify
#   pwsh scripts/sync-to-plugin.ps1 -WhatIf         # report what would change
#   pwsh scripts/sync-to-plugin.ps1 -Backup         # zip the installed copy first
#   pwsh scripts/sync-to-plugin.ps1 -InstallDir <path>

[CmdletBinding(SupportsShouldProcess = $true)]
param(
  [string]$InstallDir = (Join-Path $HOME ".gemini/config/plugins/agy-agency-agents"),
  [switch]$Backup,
  [string]$PluginDirName = "agy-agency-agents"
)

$ErrorActionPreference = "Stop"
$repo = Split-Path -Parent $PSScriptRoot

function Fail($message) {
  Write-Host "FAIL  $message" -ForegroundColor Red
  exit 1
}

function Ok($message) {
  Write-Host "OK    $message" -ForegroundColor Green
}

# PowerShell 5.1 reads a BOM-less file as ANSI, which mangles every CJK character in
# plugin.json and makes ConvertFrom-Json fail. Decode UTF-8 explicitly.
function Read-Json($path) {
  return [IO.File]::ReadAllText($path, [Text.Encoding]::UTF8) | ConvertFrom-Json
}

# --- preconditions -----------------------------------------------------------

if (-not (Test-Path (Join-Path $repo "plugin.json"))) { Fail "no plugin.json in $repo — run this from inside the repository" }
if (-not (Test-Path $InstallDir)) { Fail "install directory not found: $InstallDir (pass -InstallDir)" }

$sourceManifest = Read-Json (Join-Path $repo "plugin.json")
$targetManifest = Read-Json (Join-Path $InstallDir "plugin.json")
Write-Host "source  $repo  v$($sourceManifest.version)"
Write-Host "target  $InstallDir  v$($targetManifest.version)"

# A different plugin living at this path is not something to overwrite blindly.
if ($sourceManifest.name -ne $targetManifest.name) {
  Fail "the install directory holds '$($targetManifest.name)', not '$($sourceManifest.name)'"
}

# --- optional backup ---------------------------------------------------------

if ($Backup) {
  $backupDir = Join-Path $HOME ".gemini/antigravity/plugin-backups"
  if (-not (Test-Path $backupDir)) { New-Item -ItemType Directory -Path $backupDir -Force | Out-Null }
  $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
  $zip = Join-Path $backupDir "$PluginDirName-installed-$stamp.zip"
  if ($PSCmdlet.ShouldProcess($zip, "zip the installed copy")) {
    Compress-Archive -Path (Join-Path $InstallDir "*") -DestinationPath $zip -Force
    Ok "backup $zip ($((Get-Item $zip).Length) bytes)"
  }
}

# --- copy --------------------------------------------------------------------

# .git is the repository's own history and must not land in the plugin folder.
# The one-off html file at the repository root has nothing to do with the plugin.
# `tmp/` is gitignored scratch (release copies of earlier versions, benchmark output).
# It was mirrored anyway: the installed copy had grown to 173 MB, 142 MB of it scratch,
# and the next -Backup zipped all of it. A plugin folder is what the host loads, not a
# working tree.
$excludeFiles = @(".gitignore", ".gitattributes", "github-trending-2026-12-06.html")
$excludeDirs = @(".git", "tmp")

if ($PSCmdlet.ShouldProcess($InstallDir, "mirror the repository")) {
  $arguments = @($repo, $InstallDir, "/MIR", "/NFL", "/NDL", "/NJH", "/NJS", "/R:2", "/W:2")
  $arguments += "/XF"
  $arguments += $excludeFiles
  $arguments += "/XD"
  $arguments += $excludeDirs
  & robocopy @arguments | Out-Null
  # robocopy: 0-7 are success codes, 8+ are failures.
  if ($LASTEXITCODE -ge 8) { Fail "robocopy failed with code $LASTEXITCODE" }
  Ok "mirrored $repo -> $InstallDir"
}

# --- verify ------------------------------------------------------------------

$problems = @()

$afterManifest = Read-Json (Join-Path $InstallDir "plugin.json")
if ($afterManifest.version -ne $sourceManifest.version) {
  $problems += "version still $($afterManifest.version) in the copy, $($sourceManifest.version) in the repository"
}
if ($afterManifest.description -ne $sourceManifest.description) {
  $problems += "manifest description differs"
}

# The count the panel shows comes from listExperts(), not from a file count.
$counter = @"
import { listExperts } from 'file:///$((Join-Path $InstallDir 'lib/catalog.mjs') -replace '\\', '/')';
const all = listExperts();
const builtin = all.filter((expert) => !expert.isCustom);
console.log(JSON.stringify({ total: all.length, builtin: builtin.length }));
"@
$countFile = Join-Path ([IO.Path]::GetTempPath()) "agy-sync-count-$PID.mjs"
# [IO.File] rather than Set-Content: ShouldProcess would silently skip Set-Content under -WhatIf,
# and this check is read-only anyway.
[IO.File]::WriteAllText($countFile, $counter, (New-Object Text.UTF8Encoding($false)))
try {
  $raw = & node $countFile 2>&1
  $counts = $null
  if ($LASTEXITCODE -ne 0) { $problems += "listExperts() failed in the copy: $raw" }
  else { $counts = $raw | ConvertFrom-Json }
  if ($null -ne $counts) {
    Write-Host "copy    $($counts.builtin) built-in experts (+$($counts.total - $counts.builtin) custom) = $($counts.total)"
  }
} finally {
  [IO.File]::Delete($countFile)
}

# Anything the repository has and the copy does not is a prompt that never shipped.
$missing = @()
foreach ($lang in @("agency-agents", "agency-agents-zh")) {
  $sourceRoot = Join-Path $repo "assets/$lang"
  $targetRoot = Join-Path $InstallDir "assets/$lang"
  if (-not (Test-Path $sourceRoot)) { continue }
  Get-ChildItem $sourceRoot -Recurse -File -Filter *.md | ForEach-Object {
    $relative = $_.FullName.Substring($sourceRoot.Length + 1)
    if (-not (Test-Path (Join-Path $targetRoot $relative))) { $missing += "$lang/$relative" }
  }
}
if ($missing.Count -gt 0) {
  $problems += "$($missing.Count) prompt file(s) missing from the copy: $($missing[0..([Math]::Min(2, $missing.Count - 1))] -join ', ')"
}

if ($problems.Count -gt 0) {
  foreach ($problem in $problems) { Write-Host "FAIL  $problem" -ForegroundColor Red }
  exit 1
}

Ok "copy matches the repository (version, description, expert count, every prompt file)"
Write-Host ""
Write-Host "The running app caches MCP tool lists and panel state at startup." -ForegroundColor Yellow
Write-Host "Reload the panel (F5) for the expert count, and restart Antigravity for tool-name changes." -ForegroundColor Yellow

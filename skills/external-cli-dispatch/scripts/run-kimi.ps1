<#
.SYNOPSIS
    Safe, policy-locked wrapper for dispatching Kimi Code CLI non-interactively.

.DESCRIPTION
    Enforces model policy and handles Windows PowerShell UTF-8/quoting and recursion safely:
      - Resolves KIMI_CLI_PATH, ~/.kimi-code/bin/kimi.exe, or kimi on PATH.
      - Locks model strictly to 'kimi-code/k3.1-pro' unless -AllowOtherModel is passed
        after explicit user approval (prevents falling back to a default model or
        burning 2x quota on k3.1-pro-highspeed).
      - Verifies ~/.kimi-code/config.toml keeps [thinking] enabled=true and effort="max".
      - Supports generic -AddDir and -SkillsDir flags for mounting extra directories or skills.
      - Sets EXTERNAL_CLI_DISPATCH_ACTIVE=1 on the child process to prevent recursion.
      - Supports listing/resuming shared CLI + Kimi Code Desktop sessions.
      - Uses Win32-safe process invocation so multi-line / quoted / Unicode prompts
        never get mangled by Windows PowerShell 5.1 argument splitting.
#>
[CmdletBinding()]
param(
    [ValidateSet("prompt", "sessions")]
    [string]$Mode = "prompt",

    [string]$Prompt = "",
    [string]$PromptFile = "",
    [string]$WorkDir = "",

    [string]$Model = "kimi-code/k3.1-pro",
    [switch]$AllowOtherModel,

    [ValidateSet("default", "yolo", "auto")]
    [string]$Permission = "default",

    [string]$SessionId = "",
    [switch]$Continue,

    [ValidateSet("text", "stream-json")]
    [string]$OutputFormat = "text",

    [string[]]$AddDir = @(),
    [string[]]$SkillsDir = @(),
    [string]$OutputLastMessage = "",

    [switch]$All,
    [int]$Limit = 20,
    [switch]$Json,

    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding = $utf8NoBom

if ($env:EXTERNAL_CLI_DISPATCH_ACTIVE -eq "1") {
    throw "Recursion block: EXTERNAL_CLI_DISPATCH_ACTIVE=1 is already set. Refusing to invoke Kimi Code CLI recursively from inside an external CLI child session."
}

function Resolve-KimiBinary {
    if (-not [string]::IsNullOrWhiteSpace($env:KIMI_CLI_PATH) -and (Test-Path -LiteralPath $env:KIMI_CLI_PATH)) {
        return (Resolve-Path -LiteralPath $env:KIMI_CLI_PATH).Path
    }
    $candidates = @(
        (Join-Path $HOME ".kimi-code\bin\kimi.exe"),
        (Join-Path $HOME ".kimi-code\bin\kimi")
    )
    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) {
            return $candidate
        }
    }
    $cmd = Get-Command kimi -ErrorAction SilentlyContinue
    if ($cmd) {
        return $cmd.Source
    }
    throw "Kimi Code CLI not found. Set KIMI_CLI_PATH or add 'kimi' to PATH."
}

function Assert-KimiMaxThinking {
    $cfgPath = Join-Path $HOME ".kimi-code\config.toml"
    if (-not (Test-Path -LiteralPath $cfgPath)) {
        Write-Warning "Kimi config.toml not found at $cfgPath; cannot confirm [thinking] effort = 'max'."
        return
    }
    $raw = [System.IO.File]::ReadAllText($cfgPath, $utf8NoBom)
    $m = [regex]::Match($raw, '(?ms)^\[thinking\]\s*(?<body>.*?)(?=^\[|\z)')
    if (-not $m.Success) {
        Write-Warning "Kimi config.toml has no [thinking] section; K3.1 Pro may fall back to a lower default effort."
        return
    }
    $body = $m.Groups['body'].Value
    $enabledOk = $body -match '(?m)^\s*enabled\s*=\s*true\b'
    $effortMax = $body -match '(?m)^\s*effort\s*=\s*"max"'
    if (-not ($enabledOk -and $effortMax)) {
        Write-Warning "Kimi config.toml [thinking] is not set to enabled=true and effort='max'. Please check $cfgPath."
    }
}

function Format-Win32Arg([string]$Arg) {
    if ($null -eq $Arg) { return '""' }
    if ($Arg.Length -eq 0) { return '""' }
    if ($Arg -notmatch '[\s"`r`n\t]') {
        return $Arg
    }
    $sb = New-Object System.Text.StringBuilder
    [void]$sb.Append('"')
    $backslashes = 0
    for ($i = 0; $i -lt $Arg.Length; $i++) {
        $ch = $Arg[$i]
        if ($ch -eq '\') {
            $backslashes++
        } elseif ($ch -eq '"') {
            [void]$sb.Append('\', $backslashes * 2 + 1)
            [void]$sb.Append('"')
            $backslashes = 0
        } else {
            if ($backslashes -gt 0) {
                [void]$sb.Append('\', $backslashes)
                $backslashes = 0
            }
            [void]$sb.Append($ch)
        }
    }
    if ($backslashes -gt 0) {
        [void]$sb.Append('\', $backslashes * 2)
    }
    [void]$sb.Append('"')
    return $sb.ToString()
}

$kimiExe = Resolve-KimiBinary
$effectiveDir = if ([string]::IsNullOrWhiteSpace($WorkDir)) { (Get-Location).Path } else { (Resolve-Path -LiteralPath $WorkDir).Path }

$argsList = New-Object System.Collections.Generic.List[string]
$resolvedAddDirs = New-Object System.Collections.Generic.List[string]

if ($Mode -eq "sessions") {
    $argsList.Add("session")
    $argsList.Add("list")
    if ($All) {
        $argsList.Add("--all")
    } elseif (-not [string]::IsNullOrWhiteSpace($WorkDir)) {
        $argsList.Add("--cwd")
        $argsList.Add($effectiveDir)
    }
    if ($Limit -gt 0) {
        $argsList.Add("--limit")
        $argsList.Add([string]$Limit)
    }
    if ($Json) {
        $argsList.Add("--json")
    }
} else {
    # Policy guardrail: lock to kimi-code/k3.1-pro
    if ($Model -ne "kimi-code/k3.1-pro" -and -not $AllowOtherModel) {
        throw "Policy block: Model '$Model' is blocked. Policy restricts Kimi Code to 'kimi-code/k3.1-pro' (avoiding unexpected fallback and 2x highspeed burn). Re-run with -AllowOtherModel ONLY after explicit user approval."
    }

    Assert-KimiMaxThinking

    $promptText = $Prompt
    if (-not [string]::IsNullOrWhiteSpace($PromptFile)) {
        if (-not (Test-Path -LiteralPath $PromptFile)) {
            throw "PromptFile not found: $PromptFile"
        }
        $promptText = [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $PromptFile).Path, $utf8NoBom)
    }
    if ([string]::IsNullOrWhiteSpace($promptText)) {
        throw "Mode 'prompt' requires -Prompt or -PromptFile."
    }

    $argsList.Add("-m")
    $argsList.Add($Model)

    switch ($Permission) {
        "yolo" { $argsList.Add("--yolo") }
        "auto" { $argsList.Add("--auto") }
        "default" { }
    }

    if (-not [string]::IsNullOrWhiteSpace($SessionId)) {
        $argsList.Add("-S")
        $argsList.Add($SessionId)
    } elseif ($Continue) {
        $argsList.Add("-c")
    }

    foreach ($dir in $AddDir) {
        if (-not [string]::IsNullOrWhiteSpace($dir)) {
            $fullDir = (Resolve-Path -LiteralPath $dir).Path
            if (-not $resolvedAddDirs.Contains($fullDir)) {
                $resolvedAddDirs.Add($fullDir)
            }
        }
    }
    foreach ($dir in $resolvedAddDirs) {
        $argsList.Add("--add-dir")
        $argsList.Add($dir)
    }

    foreach ($sdir in $SkillsDir) {
        if (-not [string]::IsNullOrWhiteSpace($sdir)) {
            $argsList.Add("--skills-dir")
            $argsList.Add((Resolve-Path -LiteralPath $sdir).Path)
        }
    }

    if ($OutputFormat -ne "text") {
        $argsList.Add("--output-format")
        $argsList.Add($OutputFormat)
    }

    $argsList.Add("-p")
    $argsList.Add($promptText)
}

if ($DryRun) {
    Write-Output "Binary        : $kimiExe"
    Write-Output "WorkDir       : $effectiveDir"
    Write-Output "Mode          : $Mode"
    if ($Mode -eq "prompt") {
        Write-Output "Model         : $Model (thinking=max via ~/.kimi-code/config.toml)"
        Write-Output "Permission    : $Permission"
        Write-Output "RecursionLock : EXTERNAL_CLI_DISPATCH_ACTIVE=1"
        if ($resolvedAddDirs.Count -gt 0) { Write-Output ("AddDirs       : " + ($resolvedAddDirs -join "; ")) }
        if ($SkillsDir.Count -gt 0) { Write-Output ("SkillsDirs    : " + ($SkillsDir -join "; ")) }
        if (-not [string]::IsNullOrWhiteSpace($SessionId)) { Write-Output "SessionId     : $SessionId" }
    }
    Write-Output ("Args          : " + (($argsList | ForEach-Object { if ($_.Length -gt 80) { $_.Substring(0, 77) + "..." } else { $_ } }) -join " "))
    exit 0
}

# Execute directly via ProcessStartInfo with UTF-8 stdio and Win32-safe escaping
$psi = New-Object System.Diagnostics.ProcessStartInfo
$psi.FileName = $kimiExe
$psi.WorkingDirectory = $effectiveDir
$psi.Arguments = (($argsList | ForEach-Object { Format-Win32Arg $_ }) -join " ")
$psi.UseShellExecute = $false
$psi.RedirectStandardOutput = $true
$psi.RedirectStandardError = $true
$psi.StandardOutputEncoding = $utf8NoBom
$psi.StandardErrorEncoding = $utf8NoBom
$psi.EnvironmentVariables["EXTERNAL_CLI_DISPATCH_ACTIVE"] = "1"

$proc = New-Object System.Diagnostics.Process
$proc.StartInfo = $psi
[void]$proc.Start()

$stdoutTask = $proc.StandardOutput.ReadToEndAsync()
$stderrTask = $proc.StandardError.ReadToEndAsync()
$proc.WaitForExit()

$stdout = $stdoutTask.Result
$stderr = $stderrTask.Result

if (-not [string]::IsNullOrWhiteSpace($OutputLastMessage) -and $Mode -eq "prompt") {
    [System.IO.File]::WriteAllText($OutputLastMessage, $stdout, $utf8NoBom)
}

if (-not [string]::IsNullOrEmpty($stdout)) {
    [Console]::Out.Write($stdout)
}
if (-not [string]::IsNullOrEmpty($stderr)) {
    [Console]::Error.Write($stderr)
}

exit $proc.ExitCode

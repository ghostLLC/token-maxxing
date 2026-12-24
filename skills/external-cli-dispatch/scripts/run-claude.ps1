<#
.SYNOPSIS
    Safe, policy-locked wrapper for dispatching Claude Code CLI non-interactively.

.DESCRIPTION
    Enforces model policy and handles Windows PowerShell UTF-8/stdin and recursion safely:
      - Resolves CLAUDE_CLI_PATH, common local/npm install paths, or claude on PATH.
      - Defaults to Model='opus' with Effort='high' (allowing opus / sonnet / haiku).
      - Blocks models outside the Opus/Sonnet/Haiku families unless -AllowOtherModel is passed.
      - Warns loudly if ~/.claude/settings.json redirects ANTHROPIC_BASE_URL to a third-party endpoint.
      - Enforces EXTERNAL_CLI_DISPATCH_ACTIVE=1 anti-recursion lock.
      - Pipes multi-line / quoted / Unicode prompts cleanly over UTF-8 stdin into `claude -p --output-format json`.
#>
[CmdletBinding()]
param(
    [ValidateSet("print", "auth", "doctor")]
    [string]$Mode = "print",

    [string]$Prompt = "",
    [string]$PromptFile = "",
    [string]$WorkDir = "",

    [string]$Model = "opus",
    [switch]$AllowOtherModel,

    [ValidateSet("low", "medium", "high", "xhigh", "max")]
    [string]$Effort = "high",

    [ValidateSet("plan", "acceptEdits", "auto", "dontAsk", "bypassPermissions", "manual")]
    [string]$Permission = "plan",

    [string]$Resume = "",
    [switch]$Continue,
    [switch]$Ephemeral,
    [string[]]$AddDir = @(),
    [switch]$Worktree,
    [string]$WorktreeName = "",
    [string]$FallbackModel = "",
    [switch]$SafeMode,

    [string]$OutputLastMessage = "",
    [switch]$Json,
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding = $utf8NoBom

if ($env:EXTERNAL_CLI_DISPATCH_ACTIVE -eq "1") {
    throw "Recursion block: EXTERNAL_CLI_DISPATCH_ACTIVE=1 is already set. Refusing to invoke Claude Code CLI recursively from inside an external CLI child session."
}

function Resolve-ClaudeBinary {
    if (-not [string]::IsNullOrWhiteSpace($env:CLAUDE_CLI_PATH) -and (Test-Path -LiteralPath $env:CLAUDE_CLI_PATH)) {
        return (Resolve-Path -LiteralPath $env:CLAUDE_CLI_PATH).Path
    }
    $candidates = @(
        (Join-Path $HOME ".npm-global\node_modules\@anthropic-ai\claude-code\bin\claude.exe"),
        (Join-Path $HOME ".local\bin\claude.exe"),
        (Join-Path $HOME ".local\bin\claude")
    )
    if (-not [string]::IsNullOrWhiteSpace($env:APPDATA)) {
        $candidates += (Join-Path $env:APPDATA "npm\node_modules\@anthropic-ai\claude-code\bin\claude.exe")
    }
    foreach ($candidate in $candidates) {
        if (Test-Path -LiteralPath $candidate) {
            return $candidate
        }
    }
    $cmd = Get-Command claude -ErrorAction SilentlyContinue
    if ($cmd) {
        return $cmd.Source
    }
    throw "Claude Code CLI not found. Set CLAUDE_CLI_PATH or add 'claude' to PATH."
}

function Warn-IfThirdPartyBaseUrl {
    $settingsPath = Join-Path $HOME ".claude\settings.json"
    if (-not (Test-Path -LiteralPath $settingsPath)) { return }
    try {
        $cfg = [System.IO.File]::ReadAllText($settingsPath, $utf8NoBom) | ConvertFrom-Json
        if ($cfg.env -and $cfg.env.ANTHROPIC_BASE_URL) {
            $url = [string]$cfg.env.ANTHROPIC_BASE_URL
            if ($url -notmatch '(?i)^https?://api\.anthropic\.com') {
                [Console]::Error.WriteLine("[run-claude] WARNING: ~/.claude/settings.json sets ANTHROPIC_BASE_URL='$url' (non-Anthropic endpoint). Verify this override is intentional.")
            }
        }
    } catch {}
}

function Test-AllowedClaudeModel([string]$Name) {
    if ([string]::IsNullOrWhiteSpace($Name)) { return $false }
    return ($Name.Trim() -match '(?i)^(opus|sonnet|haiku|claude-(opus|sonnet|haiku)([-.].*)?)$')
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

function Invoke-ClaudeProcess {
    param(
        [string]$ExePath,
        [string]$WorkingDir,
        [string[]]$ArgArray,
        [string]$StdinText = ""
    )

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $ExePath
    $psi.WorkingDirectory = $WorkingDir
    $psi.Arguments = (($ArgArray | ForEach-Object { Format-Win32Arg $_ }) -join " ")
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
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

    $stdinWriter = New-Object System.IO.StreamWriter($proc.StandardInput.BaseStream, $utf8NoBom)
    if (-not [string]::IsNullOrEmpty($StdinText)) {
        $stdinWriter.Write($StdinText)
    }
    $stdinWriter.Close()

    $proc.WaitForExit()

    return [PSCustomObject]@{
        ExitCode = $proc.ExitCode
        StdOut   = $stdoutTask.Result
        StdErr   = $stderrTask.Result
    }
}

$claudeExe = Resolve-ClaudeBinary
$effectiveDir = if ([string]::IsNullOrWhiteSpace($WorkDir)) { (Get-Location).Path } else { (Resolve-Path -LiteralPath $WorkDir).Path }

if ($Mode -eq "auth") {
    $argArray = @("auth", "status")
    if ($DryRun) {
        Write-Output "Binary : $claudeExe"
        Write-Output "Mode   : auth"
        Write-Output "Args   : auth status"
        exit 0
    }
    $res = Invoke-ClaudeProcess -ExePath $claudeExe -WorkingDir $effectiveDir -ArgArray $argArray
    if (-not [string]::IsNullOrEmpty($res.StdOut)) { [Console]::Out.Write($res.StdOut) }
    if (-not [string]::IsNullOrEmpty($res.StdErr)) { [Console]::Error.Write($res.StdErr) }
    exit $res.ExitCode
}

if ($Mode -eq "doctor") {
    $argArray = @("doctor")
    if ($DryRun) {
        Write-Output "Binary : $claudeExe"
        Write-Output "Mode   : doctor"
        Write-Output "Args   : doctor"
        exit 0
    }
    $res = Invoke-ClaudeProcess -ExePath $claudeExe -WorkingDir $effectiveDir -ArgArray $argArray
    if (-not [string]::IsNullOrEmpty($res.StdOut)) { [Console]::Out.Write($res.StdOut) }
    if (-not [string]::IsNullOrEmpty($res.StdErr)) { [Console]::Error.Write($res.StdErr) }
    exit $res.ExitCode
}

# Mode = print
# Policy guardrail: allow opus / sonnet / haiku families unless -AllowOtherModel is supplied
if (-not (Test-AllowedClaudeModel $Model) -and -not $AllowOtherModel) {
    throw "Policy block: Model '$Model' is outside the allowed Opus/Sonnet/Haiku families. Default is 'opus' (effort=high). Re-run with -AllowOtherModel ONLY after explicit user approval."
}
if (-not [string]::IsNullOrWhiteSpace($FallbackModel) -and -not (Test-AllowedClaudeModel $FallbackModel) -and -not $AllowOtherModel) {
    throw "Policy block: FallbackModel '$FallbackModel' is outside the allowed Opus/Sonnet/Haiku families. Re-run with -AllowOtherModel ONLY after explicit user approval."
}

Warn-IfThirdPartyBaseUrl

$promptText = $Prompt
if (-not [string]::IsNullOrWhiteSpace($PromptFile)) {
    if (-not (Test-Path -LiteralPath $PromptFile)) {
        throw "PromptFile not found: $PromptFile"
    }
    $promptText = [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $PromptFile).Path, $utf8NoBom)
}
if ([string]::IsNullOrWhiteSpace($promptText)) {
    throw "Mode 'print' requires -Prompt or -PromptFile."
}

$argsList = New-Object System.Collections.Generic.List[string]
$argsList.Add("-p")
$argsList.Add("--output-format")
$argsList.Add("json")
$argsList.Add("--model")
$argsList.Add($Model)
$argsList.Add("--effort")
$argsList.Add($Effort)
$argsList.Add("--permission-mode")
$argsList.Add($Permission)
$argsList.Add("--no-chrome")

if ($SafeMode) {
    $argsList.Add("--safe-mode")
}
if ($Ephemeral) {
    $argsList.Add("--no-session-persistence")
}
if (-not [string]::IsNullOrWhiteSpace($FallbackModel)) {
    $argsList.Add("--fallback-model")
    $argsList.Add($FallbackModel)
}
if (-not [string]::IsNullOrWhiteSpace($Resume)) {
    $argsList.Add("--resume")
    $argsList.Add($Resume)
} elseif ($Continue) {
    $argsList.Add("--continue")
}
foreach ($dir in $AddDir) {
    if (-not [string]::IsNullOrWhiteSpace($dir)) {
        $argsList.Add("--add-dir")
        $argsList.Add((Resolve-Path -LiteralPath $dir).Path)
    }
}
if ($Worktree) {
    $argsList.Add("--worktree")
    if (-not [string]::IsNullOrWhiteSpace($WorktreeName)) {
        $argsList.Add($WorktreeName)
    }
}

if ($DryRun) {
    Write-Output "Binary        : $claudeExe"
    Write-Output "WorkDir       : $effectiveDir"
    Write-Output "Mode          : print"
    Write-Output "Model         : $Model (effort=$Effort)"
    Write-Output "Permission    : $Permission"
    Write-Output "SafeMode      : $SafeMode"
    Write-Output "Ephemeral     : $Ephemeral"
    Write-Output "RecursionLock : EXTERNAL_CLI_DISPATCH_ACTIVE=1"
    Write-Output ("Args          : " + ($argsList -join " "))
    Write-Output "Prompt        : $($promptText.Length) chars via UTF-8 stdin"
    exit 0
}

$res = Invoke-ClaudeProcess -ExePath $claudeExe -WorkingDir $effectiveDir -ArgArray $argsList.ToArray() -StdinText $promptText

if (-not [string]::IsNullOrEmpty($res.StdErr)) {
    [Console]::Error.Write($res.StdErr)
}

$parsed = $null
if (-not [string]::IsNullOrWhiteSpace($res.StdOut)) {
    try {
        $parsed = $res.StdOut.Trim() | ConvertFrom-Json
    } catch {
        $parsed = $null
    }
}

if ($null -ne $parsed) {
    $resultText = $null
    if ($parsed.PSObject.Properties['result']) {
        $resultText = [string]$parsed.result
    }

    if (-not [string]::IsNullOrWhiteSpace($OutputLastMessage) -and $null -ne $resultText) {
        [System.IO.File]::WriteAllText($OutputLastMessage, $resultText, $utf8NoBom)
    }

    if ($Json) {
        Write-Output ($parsed | ConvertTo-Json -Depth 12)
    } else {
        $resolvedModels = @()
        if ($parsed.PSObject.Properties['modelUsage'] -and $null -ne $parsed.modelUsage) {
            $resolvedModels = @($parsed.modelUsage.PSObject.Properties | ForEach-Object { $_.Name })
        }
        $modelLabel = if ($resolvedModels.Count -gt 0) { ($resolvedModels -join ", ") } else { $Model }
        Write-Output ("Model     : " + $modelLabel + " (effort=" + $Effort + ")")
        if ($parsed.PSObject.Properties['session_id']) {
            Write-Output ("SessionId : " + $parsed.session_id)
        }
        if ($parsed.PSObject.Properties['subtype']) {
            Write-Output ("Status    : " + $parsed.subtype)
        }
        if ($parsed.PSObject.Properties['duration_ms']) {
            Write-Output ("Duration  : " + $parsed.duration_ms + " ms")
        }
        if ($parsed.PSObject.Properties['total_cost_usd']) {
            Write-Output ("CostUSD   : " + $parsed.total_cost_usd)
        }
        Write-Output "--------"
        if ($null -ne $resultText) {
            [Console]::Out.Write($resultText)
            if (-not $resultText.EndsWith("`n")) {
                [Console]::Out.WriteLine("")
            }
        }
    }
} else {
    if (-not [string]::IsNullOrEmpty($res.StdOut)) {
        [Console]::Out.Write($res.StdOut)
    }
}

exit $res.ExitCode

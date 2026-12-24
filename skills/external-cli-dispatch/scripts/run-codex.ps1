<#
.SYNOPSIS
    Safe, policy-locked wrapper for dispatching OpenAI Codex CLI non-interactively.

.DESCRIPTION
    Enforces model/sandbox policy and handles Windows PowerShell UTF-8/stdin and recursion safely:
      - Resolves CODEX_CLI_PATH, newest bundled Codex Desktop codex.exe, or codex on PATH.
      - Defaults to gpt-6.2-sol with model_reasoning_effort="high".
      - Blocks Astra models unless -AllowAstra is explicitly passed after user approval.
      - Clears CODEX_API_KEY in-process so Codex uses ChatGPT OAuth quota when signed in.
      - Honors -Proxy or existing HTTP_PROXY/HTTPS_PROXY (no hardcoded proxy URL).
      - Enforces EXTERNAL_CLI_DISPATCH_ACTIVE=1 anti-recursion lock on child processes.
      - Delivers prompts over UTF-8 stdin ('-') to prevent non-TTY hangs and quoting bugs.
      - Auto-adds --skip-git-repo-check when target directory is outside a Git repository.
#>
[CmdletBinding()]
param(
    [ValidateSet("exec", "resume", "review", "quota")]
    [string]$Mode = "exec",

    [string]$Prompt = "",
    [string]$PromptFile = "",
    [string]$WorkDir = "",

    [ValidateSet("read-only", "workspace-write", "danger-full-access")]
    [string]$Sandbox = "read-only",

    [string]$Model = "gpt-6.2-sol",
    [switch]$AllowAstra,

    [ValidateSet("low", "medium", "high", "xhigh", "max", "ultra")]
    [string]$Effort = "high",

    [string]$SessionId = "",
    [switch]$Last,

    [switch]$Uncommitted,
    [string]$Base = "",
    [string]$Commit = "",

    [string]$OutputLastMessage = "",
    [switch]$Ephemeral,
    [switch]$Json,
    [switch]$SkipGitRepoCheck,

    [string]$Proxy = "",
    [switch]$DryRun
)

$ErrorActionPreference = "Stop"
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[Console]::InputEncoding = $utf8NoBom
[Console]::OutputEncoding = $utf8NoBom
$OutputEncoding = $utf8NoBom

if ($env:EXTERNAL_CLI_DISPATCH_ACTIVE -eq "1") {
    throw "Recursion block: EXTERNAL_CLI_DISPATCH_ACTIVE=1 is already set. Refusing to invoke Codex CLI recursively from inside an external CLI child session."
}

function Resolve-CodexBinary {
    if (-not [string]::IsNullOrWhiteSpace($env:CODEX_CLI_PATH) -and (Test-Path -LiteralPath $env:CODEX_CLI_PATH)) {
        return (Resolve-Path -LiteralPath $env:CODEX_CLI_PATH).Path
    }
    if (-not [string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) {
        $desktopBinRoot = Join-Path $env:LOCALAPPDATA "OpenAI\Codex\bin"
        if (Test-Path -LiteralPath $desktopBinRoot) {
            $candidates = Get-ChildItem -Path $desktopBinRoot -Directory -ErrorAction SilentlyContinue |
                ForEach-Object { Join-Path $_.FullName "codex.exe" } |
                Where-Object { Test-Path -LiteralPath $_ } |
                ForEach-Object { Get-Item -LiteralPath $_ } |
                Sort-Object LastWriteTime -Descending
            if ($candidates -and $candidates.Count -gt 0) {
                return $candidates[0].FullName
            }
        }
    }
    $cmd = Get-Command codex -ErrorAction SilentlyContinue
    if ($cmd) {
        return $cmd.Source
    }
    throw "Codex CLI not found. Set CODEX_CLI_PATH or add 'codex' to PATH."
}

function Test-InGitRepo([string]$DirPath) {
    if ([string]::IsNullOrWhiteSpace($DirPath)) {
        return $false
    }
    try {
        $cur = (Resolve-Path -LiteralPath $DirPath -ErrorAction Stop).Path
    } catch {
        return $false
    }
    while (-not [string]::IsNullOrEmpty($cur)) {
        if (Test-Path -LiteralPath (Join-Path $cur ".git")) {
            return $true
        }
        $parent = Split-Path -Path $cur -Parent
        if ($parent -eq $cur) { break }
        $cur = $parent
    }
    return $false
}

function Invoke-CodexQuota {
    param(
        [string]$CodexExe,
        [string]$ProxyUrl,
        [switch]$RawJson
    )

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $CodexExe
    $psi.Arguments = "app-server"
    $psi.UseShellExecute = $false
    $psi.RedirectStandardInput = $true
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = $utf8NoBom
    $psi.StandardErrorEncoding = $utf8NoBom
    $psi.EnvironmentVariables["EXTERNAL_CLI_DISPATCH_ACTIVE"] = "1"

    if ($psi.EnvironmentVariables.ContainsKey("CODEX_API_KEY")) {
        $psi.EnvironmentVariables.Remove("CODEX_API_KEY")
    }
    if ($ProxyUrl -eq "none") {
        $psi.EnvironmentVariables.Remove("HTTP_PROXY")
        $psi.EnvironmentVariables.Remove("HTTPS_PROXY")
    } elseif (-not [string]::IsNullOrWhiteSpace($ProxyUrl)) {
        $psi.EnvironmentVariables["HTTP_PROXY"] = $ProxyUrl
        $psi.EnvironmentVariables["HTTPS_PROXY"] = $ProxyUrl
    }

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi
    [void]$proc.Start()

    try {
        $stdinWriter = New-Object System.IO.StreamWriter($proc.StandardInput.BaseStream, $utf8NoBom)
        $stdinWriter.AutoFlush = $true

        $initReq = '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"clientInfo":{"name":"external-cli-dispatch","version":"1.0"}}}'
        $stdinWriter.WriteLine($initReq)

        $deadline = [DateTime]::UtcNow.AddSeconds(15)
        $initialized = $false
        $quotaMsg = $null

        while ([DateTime]::UtcNow -lt $deadline) {
            $remainingMs = [int][Math]::Max(100, ($deadline - [DateTime]::UtcNow).TotalMilliseconds)
            $readTask = $proc.StandardOutput.ReadLineAsync()
            if (-not $readTask.Wait($remainingMs)) {
                break
            }
            $line = $readTask.Result
            if ($null -eq $line) { break }
            if ([string]::IsNullOrWhiteSpace($line)) { continue }

            $obj = $null
            try { $obj = $line | ConvertFrom-Json } catch { continue }

            if (-not $initialized -and $obj.id -eq 1) {
                $initialized = $true
                $stdinWriter.WriteLine('{"jsonrpc":"2.0","method":"initialized","params":{}}')
                $stdinWriter.WriteLine('{"jsonrpc":"2.0","id":2,"method":"account/rateLimits/read","params":{}}')
            } elseif ($obj.id -eq 2) {
                $quotaMsg = $obj
                break
            }
        }

        if ($null -eq $quotaMsg) {
            throw "Timed out waiting for account/rateLimits/read from codex app-server."
        }
        if ($quotaMsg.error) {
            throw ("Codex app-server error: " + ($quotaMsg.error | ConvertTo-Json -Compress))
        }

        $res = $quotaMsg.result
        if ($RawJson) {
            Write-Output ($res | ConvertTo-Json -Depth 12)
            return
        }

        function Format-UnixLocal([object]$UnixSec) {
            if ($null -eq $UnixSec) { return "N/A" }
            $dt = [DateTimeOffset]::FromUnixTimeSeconds([int64]$UnixSec).ToLocalTime()
            return $dt.ToString("yyyy-MM-dd HH:mm:ss zzz")
        }

        $rl = $res.rateLimits
        Write-Output ("Plan            : " + ($rl.planType))
        Write-Output ("Usage Allowed   : " + ($res.ordinaryUsageAllowed))
        if ($rl.primary) {
            $used = [int]$rl.primary.usedPercent
            $rem = 100 - $used
            $hrs = [Math]::Round(([double]$rl.primary.windowDurationMins) / 60.0, 1)
            Write-Output ("Primary ({0}h)  : used {1}% | remaining {2}% | resets {3}" -f $hrs, $used, $rem, (Format-UnixLocal $rl.primary.resetsAt))
        }
        if ($rl.secondary) {
            $used = [int]$rl.secondary.usedPercent
            $rem = 100 - $used
            $days = [Math]::Round(([double]$rl.secondary.windowDurationMins) / 1440.0, 1)
            Write-Output ("Secondary ({0}d) : used {1}% | remaining {2}% | resets {3}" -f $days, $used, $rem, (Format-UnixLocal $rl.secondary.resetsAt))
        }
        if ($rl.credits) {
            Write-Output ("Credits         : hasCredits={0}, unlimited={1}, balance={2}" -f $rl.credits.hasCredits, $rl.credits.unlimited, $rl.credits.balance)
        }
        if ($res.rateLimitResetCredits -and $res.rateLimitResetCredits.availableCount -gt 0) {
            Write-Output ("Reset Credits   : {0} available" -f $res.rateLimitResetCredits.availableCount)
            foreach ($c in $res.rateLimitResetCredits.credits) {
                if ($c.status -eq "available") {
                    Write-Output ("  - {0} (expires {1})" -f $c.title, (Format-UnixLocal $c.expiresAt))
                }
            }
        }
    } finally {
        try {
            if (-not $proc.HasExited) { $proc.Kill() }
        } catch {}
        $proc.Dispose()
    }
}

$effectiveProxy = if (-not [string]::IsNullOrWhiteSpace($Proxy)) {
    $Proxy
} elseif (-not [string]::IsNullOrWhiteSpace($env:HTTPS_PROXY)) {
    $env:HTTPS_PROXY
} elseif (-not [string]::IsNullOrWhiteSpace($env:HTTP_PROXY)) {
    $env:HTTP_PROXY
} else {
    ""
}

# Handle zero-token real-time quota check early
if ($Mode -eq "quota") {
    $codexExe = Resolve-CodexBinary
    if ($DryRun) {
        Write-Output "Binary        : $codexExe"
        Write-Output "Mode          : quota (JSON-RPC account/rateLimits/read via codex app-server, 0 tokens)"
        Write-Output "Proxy         : $(if ($effectiveProxy) { $effectiveProxy } else { '(none)' })"
        Write-Output "Clear         : CODEX_API_KEY"
        Write-Output "RecursionLock : EXTERNAL_CLI_DISPATCH_ACTIVE=1"
        exit 0
    }
    Invoke-CodexQuota -CodexExe $codexExe -ProxyUrl $effectiveProxy -RawJson:$Json
    exit 0
}

# Policy guardrail: never burn Astra quota without explicit approval
if ($Model -match 'astra' -and -not $AllowAstra) {
    throw "Policy block: Model '$Model' is an Astra model. Default is 'gpt-6.2-sol' (high) to preserve Astra quota. Re-run with -AllowAstra ONLY after explicit user approval."
}

# Resolve prompt text
$promptText = $Prompt
if (-not [string]::IsNullOrWhiteSpace($PromptFile)) {
    if (-not (Test-Path -LiteralPath $PromptFile)) {
        throw "PromptFile not found: $PromptFile"
    }
    $promptText = [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $PromptFile).Path, $utf8NoBom)
}

if ($Mode -eq "exec" -and [string]::IsNullOrWhiteSpace($promptText)) {
    throw "Mode 'exec' requires -Prompt or -PromptFile."
}
if ($Mode -eq "resume") {
    if ([string]::IsNullOrWhiteSpace($SessionId) -and -not $Last) {
        throw "Mode 'resume' requires -SessionId <uuid> or -Last."
    }
    if ([string]::IsNullOrWhiteSpace($promptText)) {
        throw "Mode 'resume' requires -Prompt or -PromptFile."
    }
}

$codexExe = Resolve-CodexBinary
$effectiveDir = if ([string]::IsNullOrWhiteSpace($WorkDir)) { (Get-Location).Path } else { (Resolve-Path -LiteralPath $WorkDir).Path }
$inGitRepo = Test-InGitRepo $effectiveDir

# Build argument list
$argsList = New-Object System.Collections.Generic.List[string]
$argsList.Add("exec")

if ($Mode -eq "exec") {
    $argsList.Add("-m")
    $argsList.Add($Model)
    $argsList.Add("-c")
    $argsList.Add("model_reasoning_effort=$Effort")
    $argsList.Add("-s")
    $argsList.Add($Sandbox)
    if (-not [string]::IsNullOrWhiteSpace($WorkDir)) {
        $argsList.Add("-C")
        $argsList.Add($effectiveDir)
    }
    if ($Ephemeral) { $argsList.Add("--ephemeral") }
    if ($Json) { $argsList.Add("--json") }
    if ($SkipGitRepoCheck -or (-not $inGitRepo)) { $argsList.Add("--skip-git-repo-check") }
    if (-not [string]::IsNullOrWhiteSpace($OutputLastMessage)) {
        $argsList.Add("-o")
        $argsList.Add($OutputLastMessage)
    }
    $argsList.Add("-")
} elseif ($Mode -eq "resume") {
    $argsList.Add("resume")
    $argsList.Add("-m")
    $argsList.Add($Model)
    $argsList.Add("-c")
    $argsList.Add("model_reasoning_effort=$Effort")
    if ($Ephemeral) { $argsList.Add("--ephemeral") }
    if ($Json) { $argsList.Add("--json") }
    if ($SkipGitRepoCheck -or (-not $inGitRepo)) { $argsList.Add("--skip-git-repo-check") }
    if (-not [string]::IsNullOrWhiteSpace($OutputLastMessage)) {
        $argsList.Add("-o")
        $argsList.Add($OutputLastMessage)
    }
    if ($Last) {
        $argsList.Add("--last")
    } else {
        $argsList.Add($SessionId)
    }
    $argsList.Add("-")
} elseif ($Mode -eq "review") {
    $argsList.Add("review")
    $argsList.Add("-m")
    $argsList.Add($Model)
    $argsList.Add("-c")
    $argsList.Add("model_reasoning_effort=$Effort")
    if ($Uncommitted) { $argsList.Add("--uncommitted") }
    if (-not [string]::IsNullOrWhiteSpace($Base)) {
        $argsList.Add("--base")
        $argsList.Add($Base)
    }
    if (-not [string]::IsNullOrWhiteSpace($Commit)) {
        $argsList.Add("--commit")
        $argsList.Add($Commit)
    }
    if ($Ephemeral) { $argsList.Add("--ephemeral") }
    if ($Json) { $argsList.Add("--json") }
    if ($SkipGitRepoCheck -or (-not $inGitRepo)) { $argsList.Add("--skip-git-repo-check") }
    if (-not [string]::IsNullOrWhiteSpace($OutputLastMessage)) {
        $argsList.Add("-o")
        $argsList.Add($OutputLastMessage)
    }
    if (-not [string]::IsNullOrWhiteSpace($promptText)) {
        $argsList.Add("-")
    }
}

if ($DryRun) {
    Write-Output "Binary        : $codexExe"
    Write-Output "WorkDir       : $effectiveDir (git=$inGitRepo)"
    Write-Output "Model         : $Model (effort=$Effort, sandbox=$Sandbox)"
    Write-Output "Proxy         : $(if ($effectiveProxy) { $effectiveProxy } else { '(none)' })"
    Write-Output "Clear         : CODEX_API_KEY"
    Write-Output "RecursionLock : EXTERNAL_CLI_DISPATCH_ACTIVE=1"
    Write-Output ("Args          : " + ($argsList -join " "))
    if (-not [string]::IsNullOrWhiteSpace($promptText)) {
        Write-Output "Prompt        : $($promptText.Length) chars via UTF-8 stdin"
    }
    exit 0
}

# Save & adjust process-local environment
$savedCodexApiKey = $env:CODEX_API_KEY
$savedHttpProxy = $env:HTTP_PROXY
$savedHttpsProxy = $env:HTTPS_PROXY
$savedDispatchActive = $env:EXTERNAL_CLI_DISPATCH_ACTIVE
$pushedDir = $false

try {
    Remove-Item Env:CODEX_API_KEY -ErrorAction SilentlyContinue
    $env:EXTERNAL_CLI_DISPATCH_ACTIVE = "1"
    if ($effectiveProxy -eq "none") {
        Remove-Item Env:HTTP_PROXY -ErrorAction SilentlyContinue
        Remove-Item Env:HTTPS_PROXY -ErrorAction SilentlyContinue
    } elseif (-not [string]::IsNullOrWhiteSpace($effectiveProxy)) {
        $env:HTTP_PROXY = $effectiveProxy
        $env:HTTPS_PROXY = $effectiveProxy
    }

    if ($Mode -ne "exec" -and -not [string]::IsNullOrWhiteSpace($WorkDir)) {
        Push-Location -LiteralPath $effectiveDir
        $pushedDir = $true
    }

    if (-not [string]::IsNullOrWhiteSpace($promptText)) {
        $promptText | & $codexExe @argsList
    } else {
        $null | & $codexExe @argsList
    }
    $exitCode = $LASTEXITCODE
} finally {
    if ($pushedDir) { Pop-Location }
    if ($null -ne $savedCodexApiKey) { $env:CODEX_API_KEY = $savedCodexApiKey } else { Remove-Item Env:CODEX_API_KEY -ErrorAction SilentlyContinue }
    if ($null -ne $savedHttpProxy) { $env:HTTP_PROXY = $savedHttpProxy } else { Remove-Item Env:HTTP_PROXY -ErrorAction SilentlyContinue }
    if ($null -ne $savedHttpsProxy) { $env:HTTPS_PROXY = $savedHttpsProxy } else { Remove-Item Env:HTTPS_PROXY -ErrorAction SilentlyContinue }
    if ($null -ne $savedDispatchActive) { $env:EXTERNAL_CLI_DISPATCH_ACTIVE = $savedDispatchActive } else { Remove-Item Env:EXTERNAL_CLI_DISPATCH_ACTIVE -ErrorAction SilentlyContinue }
}

exit $exitCode

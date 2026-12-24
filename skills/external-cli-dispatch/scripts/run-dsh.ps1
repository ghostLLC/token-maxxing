<#
.SYNOPSIS
    Safe, policy-locked wrapper for dispatching DeepSeek Harness CLI (dsh) non-interactively.

.DESCRIPTION
    Enforces model policy and handles Windows PowerShell UTF-8/stdin and recursion safely:
      - Resolves DSH_BIN, global npm prefix (@deepseek-ai/dsh/lib/bin.js), or ~/.npm-global.
      - Requires Node.js >= 24.9 (honors NODE_EXE, PATH node, or bundled ~/.dsh/dsh-runtimes node).
      - Applies scripts/dsh-flash-max.patch.yml via --patch so headless mode reuses local
        DeepSeek Harness desktop account credentials (~/.dsh/.credentials.yaml) without
        mutating ~/.dsh/profiles/*.
      - Strictly locks model to 'deepseek-flash' with reasoningEffort='max' unless
        -AllowOtherModel is explicitly passed after user approval.
      - Enforces EXTERNAL_CLI_DISPATCH_ACTIVE=1 anti-recursion lock.
      - Delivers multi-line / quoted / Unicode prompts cleanly over UTF-8 stdin ('-').
#>
[CmdletBinding()]
param(
    [ValidateSet("headless", "dump-config")]
    [string]$Mode = "headless",

    [string]$Prompt = "",
    [string]$PromptFile = "",
    [string]$WorkDir = "",

    [string]$Model = "deepseek-flash",
    [string]$Effort = "max",
    [switch]$AllowOtherModel,

    [ValidateSet("read-only", "workspace-write", "danger-full-access")]
    [string]$Permission = "read-only",

    [ValidateSet("never", "ask")]
    [string]$ApprovalPolicy = "never",

    [string]$SessionId = "",
    [string[]]$AddDir = @(),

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
    throw "Recursion block: EXTERNAL_CLI_DISPATCH_ACTIVE=1 is already set. Refusing to invoke DeepSeek Harness CLI recursively from inside an external CLI child session."
}

function Test-NodeVersionSupported([string]$NodeExe) {
    if (-not (Test-Path -LiteralPath $NodeExe)) { return $false }
    try {
        $verStr = (& $NodeExe --version 2>$null).Trim()
        if ($verStr -match '^v(\d+)\.(\d+)\.') {
            $maj = [int]$Matches[1]
            $min = [int]$Matches[2]
            return ($maj -gt 24) -or ($maj -eq 24 -and $min -ge 9)
        }
    } catch {}
    return $false
}

function Resolve-DshRuntime {
    $nodeExe = $null
    if (-not [string]::IsNullOrWhiteSpace($env:NODE_EXE) -and (Test-NodeVersionSupported $env:NODE_EXE)) {
        $nodeExe = (Resolve-Path -LiteralPath $env:NODE_EXE).Path
    }
    if (-not $nodeExe) {
        $pathNode = Get-Command node -ErrorAction SilentlyContinue
        if ($pathNode -and (Test-NodeVersionSupported $pathNode.Source)) {
            $nodeExe = $pathNode.Source
        }
    }
    if (-not $nodeExe) {
        $bundledCandidates = @(
            (Join-Path $HOME ".dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node.exe"),
            (Join-Path $HOME ".dsh\dsh-runtimes\dsh-primary-runtime\dependencies\node\bin\node")
        )
        foreach ($bundled in $bundledCandidates) {
            if (Test-NodeVersionSupported $bundled) {
                $nodeExe = $bundled
                break
            }
        }
    }
    if (-not $nodeExe) {
        throw "Node.js >= 24.9.0 is required for @deepseek-ai/dsh. Set NODE_EXE or install Node >= 24.9 on PATH."
    }

    $dshCandidates = @()
    if (-not [string]::IsNullOrWhiteSpace($env:DSH_BIN)) {
        $dshCandidates += $env:DSH_BIN
    }
    try {
        $npmRoot = (& npm root -g 2>$null)
        if ($npmRoot) {
            $dshCandidates += (Join-Path $npmRoot.Trim() "@deepseek-ai\dsh\lib\bin.js")
        }
    } catch {}
    $dshCandidates += (Join-Path $HOME ".npm-global\node_modules\@deepseek-ai\dsh\lib\bin.js")
    if (-not [string]::IsNullOrWhiteSpace($env:APPDATA)) {
        $dshCandidates += (Join-Path $env:APPDATA "npm\node_modules\@deepseek-ai\dsh\lib\bin.js")
    }

    $dshBin = $null
    foreach ($candidate in $dshCandidates) {
        if (-not [string]::IsNullOrWhiteSpace($candidate) -and (Test-Path -LiteralPath $candidate)) {
            $dshBin = (Resolve-Path -LiteralPath $candidate).Path
            break
        }
    }
    if (-not $dshBin) {
        throw "DeepSeek Harness CLI (@deepseek-ai/dsh) not found. Set DSH_BIN or install via: npm i -g @deepseek-ai/dsh@latest"
    }

    return [PSCustomObject]@{
        NodeExe = $nodeExe
        BinJs   = $dshBin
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

# Policy guardrail: strictly lock deepseek-flash + reasoningEffort=max
$normalizedModel = $Model.Trim().ToLowerInvariant()
$normalizedEffort = $Effort.Trim().ToLowerInvariant()
if (($normalizedModel -ne "deepseek-flash" -or $normalizedEffort -ne "max") -and -not $AllowOtherModel) {
    throw "Policy block: Model='$Model' Effort='$Effort' is blocked. Policy restricts DeepSeek Harness to model='deepseek-flash' with reasoningEffort='max'. Re-run with -AllowOtherModel ONLY after explicit user approval."
}

$runtime = Resolve-DshRuntime
$patchFile = Join-Path $PSScriptRoot "dsh-flash-max.patch.yml"
if (-not (Test-Path -LiteralPath $patchFile)) {
    throw "Missing patch overlay file: $patchFile"
}

$effectiveDir = if ([string]::IsNullOrWhiteSpace($WorkDir)) { (Get-Location).Path } else { (Resolve-Path -LiteralPath $WorkDir).Path }

$argList = New-Object System.Collections.Generic.List[string]
$argList.Add($runtime.BinJs)
$argList.Add("--profile")
$argList.Add("headless")
$argList.Add("--patch")
$argList.Add($patchFile)

$tempPatch = $null
if ($AllowOtherModel -and ($normalizedModel -ne "deepseek-flash" -or $normalizedEffort -ne "max")) {
    $tempPatch = Join-Path ([System.IO.Path]::GetTempPath()) ("dsh-override-" + [Guid]::NewGuid().ToString("N") + ".patch.yml")
    $yaml = @(
        "- id: agent-default-model"
        '  name: "@deepseek-ai/dsh-agent-default-model"'
        "  config:"
        "    provider: deepseek-account"
        "    model: $Model"
        "    reasoningEffort: $Effort"
    ) -join "`n"
    [System.IO.File]::WriteAllText($tempPatch, $yaml, $utf8NoBom)
    $argList.Add("--patch")
    $argList.Add($tempPatch)
}

$promptText = ""
if ($Mode -eq "dump-config") {
    $argList.Add("--dump-config")
} else {
    $promptText = $Prompt
    if (-not [string]::IsNullOrWhiteSpace($PromptFile)) {
        if (-not (Test-Path -LiteralPath $PromptFile)) {
            throw "PromptFile not found: $PromptFile"
        }
        $promptText = [System.IO.File]::ReadAllText((Resolve-Path -LiteralPath $PromptFile).Path, $utf8NoBom)
    }
    if ([string]::IsNullOrWhiteSpace($promptText)) {
        throw "Mode 'headless' requires -Prompt or -PromptFile."
    }

    $argList.Add("--permission-mode")
    $argList.Add($Permission)
    $argList.Add("--approval-policy")
    $argList.Add($ApprovalPolicy)

    if ($Json) {
        $argList.Add("--json")
    }
    if (-not [string]::IsNullOrWhiteSpace($SessionId)) {
        $argList.Add("--session-id")
        $argList.Add($SessionId)
    }
    foreach ($dir in $AddDir) {
        if (-not [string]::IsNullOrWhiteSpace($dir)) {
            $argList.Add("--add-dir")
            $argList.Add((Resolve-Path -LiteralPath $dir).Path)
        }
    }
    $argList.Add("-")
}

if ($DryRun) {
    Write-Output "NodeExe       : $($runtime.NodeExe)"
    Write-Output "DshBin        : $($runtime.BinJs)"
    Write-Output "WorkDir       : $effectiveDir"
    Write-Output "Mode          : $Mode"
    Write-Output "Model         : $Model (reasoningEffort=$Effort, provider=deepseek-account)"
    Write-Output "PatchOverlay  : $patchFile"
    Write-Output "Permission    : $Permission (approval=$ApprovalPolicy)"
    Write-Output "RecursionLock : EXTERNAL_CLI_DISPATCH_ACTIVE=1"
    Write-Output ("Args          : " + (($argList | Select-Object -Skip 1) -join " "))
    if (-not [string]::IsNullOrWhiteSpace($promptText)) {
        Write-Output "Prompt        : $($promptText.Length) chars via UTF-8 stdin"
    }
    if ($tempPatch -and (Test-Path -LiteralPath $tempPatch)) { Remove-Item -LiteralPath $tempPatch -Force -ErrorAction SilentlyContinue }
    exit 0
}

try {
    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $runtime.NodeExe
    $psi.WorkingDirectory = $effectiveDir
    $psi.Arguments = (($argList | ForEach-Object { Format-Win32Arg $_ }) -join " ")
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
    if ($Mode -eq "headless" -and -not [string]::IsNullOrWhiteSpace($promptText)) {
        $stdinWriter.Write($promptText)
    }
    $stdinWriter.Close()

    $proc.WaitForExit()
    $stdout = $stdoutTask.Result
    $stderr = $stderrTask.Result
    $exitCode = $proc.ExitCode

    if (-not [string]::IsNullOrWhiteSpace($OutputLastMessage) -and $Mode -eq "headless" -and -not $Json) {
        [System.IO.File]::WriteAllText($OutputLastMessage, $stdout, $utf8NoBom)
    }

    if (-not [string]::IsNullOrEmpty($stdout)) {
        [Console]::Out.Write($stdout)
    }
    if (-not [string]::IsNullOrEmpty($stderr)) {
        [Console]::Error.Write($stderr)
    }
} finally {
    if ($tempPatch -and (Test-Path -LiteralPath $tempPatch)) {
        Remove-Item -LiteralPath $tempPatch -Force -ErrorAction SilentlyContinue
    }
}

exit $exitCode

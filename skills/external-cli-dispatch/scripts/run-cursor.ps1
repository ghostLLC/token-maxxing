<#
.SYNOPSIS
    Safe, policy-locked wrapper for dispatching Cursor CLI (agent) non-interactively.

.DESCRIPTION
    Enforces model policy and handles Windows PowerShell UTF-8/quoting and recursion safely:
      - Auto-discovers the latest versioned Cursor CLI node.exe + index.js under
        %LOCALAPPDATA%\cursor-agent\versions\.
      - Strictly locks model to Grok 4.7 Extra High:
          * Default: 'grok-4.7-xhigh' (Fast OFF by default).
          * Fast mode: 'grok-4.7-xhigh-fast' ONLY when -Fast is explicitly passed
            after the user directly requests Fast (and remaining quota is not < 15%).
          * Auto-fallback: if -Fast is requested and hits a fast/quota limit error,
            automatically retries once with 'grok-4.7-xhigh' unless -NoAutoFallback is set.
      - Blocks any other model unless -AllowOtherModel is explicitly passed after user approval.
      - Enforces EXTERNAL_CLI_DISPATCH_ACTIVE=1 anti-recursion lock.
      - Uses Win32-safe process invocation with UTF-8 stdio so multi-line / quoted / Unicode
        prompts never get mangled by Windows PowerShell 5.1.
#>
[CmdletBinding()]
param(
    [ValidateSet("prompt", "models", "status", "about")]
    [string]$Mode = "prompt",

    [string]$Prompt = "",
    [string]$PromptFile = "",
    [string]$WorkDir = "",

    [string]$Model = "",
    [switch]$Fast,
    [double]$RemainingQuotaPercent = -1,
    [switch]$AllowOtherModel,
    [switch]$NoAutoFallback,

    [ValidateSet("plan", "ask", "auto-review", "force")]
    [string]$Permission = "plan",

    [string]$Resume = "",
    [switch]$Continue,
    [string[]]$AddDir = @(),
    [switch]$Worktree,
    [string]$WorktreeName = "",
    [ValidateSet("", "enabled", "disabled")]
    [string]$Sandbox = "",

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
    throw "Recursion block: EXTERNAL_CLI_DISPATCH_ACTIVE=1 is already set. Refusing to invoke Cursor CLI recursively from inside an external CLI child session."
}

function Parse-CursorVersion([string]$Name) {
    $datePart = $Name.Split('-')[0]
    $parts = $datePart.Split('.')
    if ($parts.Length -ne 3) { return 0 }
    return [int]($parts[0] + $parts[1].PadLeft(2, '0') + $parts[2].PadLeft(2, '0'))
}

function Resolve-CursorRuntime {
    $localAppData = if (-not [string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) { $env:LOCALAPPDATA } else { Join-Path $HOME "AppData\Local" }
    $root = Join-Path $localAppData "cursor-agent"
    if (-not (Test-Path -LiteralPath $root)) {
        throw "Cursor CLI not found at '$root'. Install the Cursor CLI first."
    }

    $promoteStaged = Join-Path $root "versions\promote-staged.cmd"
    if (Test-Path -LiteralPath $promoteStaged) {
        & $promoteStaged | Out-Null
    }

    if ((Test-Path -LiteralPath (Join-Path $root "node.exe")) -and (Test-Path -LiteralPath (Join-Path $root "index.js"))) {
        return [PSCustomObject]@{
            NodeExe = (Join-Path $root "node.exe")
            IndexJs = (Join-Path $root "index.js")
            Version = "local"
        }
    }

    $versionsDir = Join-Path $root "versions"
    $versionDir = Get-ChildItem -Path $versionsDir -Directory -ErrorAction SilentlyContinue |
        Where-Object { $_.Name -match '^\d{4}\.\d{1,2}\.\d{1,2}(-\d{2}-\d{2}-\d{2})?-[a-f0-9]+$' } |
        Sort-Object { Parse-CursorVersion $_.Name } -Descending |
        Select-Object -First 1

    if (-not $versionDir) {
        throw "No Cursor CLI version directory found under '$versionsDir'."
    }

    return [PSCustomObject]@{
        NodeExe = (Join-Path $versionDir.FullName "node.exe")
        IndexJs = (Join-Path $versionDir.FullName "index.js")
        Version = $versionDir.Name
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

function Invoke-CursorProcess {
    param(
        [object]$Runtime,
        [string]$WorkingDir,
        [string[]]$ArgArray
    )

    $fullArgs = @($Runtime.IndexJs) + $ArgArray

    $psi = New-Object System.Diagnostics.ProcessStartInfo
    $psi.FileName = $Runtime.NodeExe
    $psi.WorkingDirectory = $WorkingDir
    $psi.Arguments = (($fullArgs | ForEach-Object { Format-Win32Arg $_ }) -join " ")
    $psi.UseShellExecute = $false
    $psi.RedirectStandardOutput = $true
    $psi.RedirectStandardError = $true
    $psi.StandardOutputEncoding = $utf8NoBom
    $psi.StandardErrorEncoding = $utf8NoBom
    $psi.EnvironmentVariables["EXTERNAL_CLI_DISPATCH_ACTIVE"] = "1"
    if (-not $psi.EnvironmentVariables.ContainsKey("CURSOR_INVOKED_AS")) {
        $psi.EnvironmentVariables["CURSOR_INVOKED_AS"] = "agent"
    }
    if (-not $psi.EnvironmentVariables.ContainsKey("NODE_COMPILE_CACHE") -and -not [string]::IsNullOrWhiteSpace($env:LOCALAPPDATA)) {
        $psi.EnvironmentVariables["NODE_COMPILE_CACHE"] = (Join-Path $env:LOCALAPPDATA "cursor-compile-cache")
    }

    $proc = New-Object System.Diagnostics.Process
    $proc.StartInfo = $psi
    [void]$proc.Start()

    $stdoutTask = $proc.StandardOutput.ReadToEndAsync()
    $stderrTask = $proc.StandardError.ReadToEndAsync()
    $proc.WaitForExit()

    return [PSCustomObject]@{
        ExitCode = $proc.ExitCode
        StdOut   = $stdoutTask.Result
        StdErr   = $stderrTask.Result
    }
}

function Test-FastOrQuotaError([string]$Text) {
    if ([string]::IsNullOrWhiteSpace($Text)) { return $false }
    return ($Text -match '(?i)(quota|rate.?limit|fast.*limit|fast.*unavailable|resource.?exhausted|429|usage limit|limit reached)')
}

function Build-PromptArgs {
    param(
        [string]$TargetModel,
        [string]$PromptText,
        [string]$EffectiveWorkspace
    )
    $list = New-Object System.Collections.Generic.List[string]
    $list.Add("-p")
    $list.Add("--model")
    $list.Add($TargetModel)
    $list.Add("--output-format")
    $list.Add("json")
    $list.Add("--trust")

    if (-not [string]::IsNullOrWhiteSpace($EffectiveWorkspace)) {
        $list.Add("--workspace")
        $list.Add($EffectiveWorkspace)
    }

    switch ($Permission) {
        "plan" {
            $list.Add("--mode")
            $list.Add("plan")
        }
        "ask" {
            $list.Add("--mode")
            $list.Add("ask")
        }
        "auto-review" {
            $list.Add("--auto-review")
        }
        "force" {
            $list.Add("--force")
        }
    }

    if (-not [string]::IsNullOrWhiteSpace($Sandbox)) {
        $list.Add("--sandbox")
        $list.Add($Sandbox)
    }

    if (-not [string]::IsNullOrWhiteSpace($Resume)) {
        $list.Add("--resume")
        $list.Add($Resume)
    } elseif ($Continue) {
        $list.Add("--continue")
    }

    foreach ($dir in $AddDir) {
        if (-not [string]::IsNullOrWhiteSpace($dir)) {
            $list.Add("--add-dir")
            $list.Add((Resolve-Path -LiteralPath $dir).Path)
        }
    }

    if ($Worktree) {
        $list.Add("--worktree")
        if (-not [string]::IsNullOrWhiteSpace($WorktreeName)) {
            $list.Add($WorktreeName)
        }
    }

    $list.Add($PromptText)
    return $list.ToArray()
}

$runtime = Resolve-CursorRuntime
$effectiveDir = if ([string]::IsNullOrWhiteSpace($WorkDir)) { (Get-Location).Path } else { (Resolve-Path -LiteralPath $WorkDir).Path }

if ($Mode -in @("models", "status", "about")) {
    $argArray = @($Mode)
    if ($Json -and $Mode -in @("status", "about")) {
        $argArray += @("--format", "json")
    }
    if ($DryRun) {
        Write-Output "Runtime : $($runtime.Version) ($($runtime.NodeExe))"
        Write-Output "Mode    : $Mode"
        Write-Output ("Args    : " + ($argArray -join " "))
        exit 0
    }
    $res = Invoke-CursorProcess -Runtime $runtime -WorkingDir $effectiveDir -ArgArray $argArray
    if (-not [string]::IsNullOrEmpty($res.StdOut)) { [Console]::Out.Write($res.StdOut) }
    if (-not [string]::IsNullOrEmpty($res.StdErr)) { [Console]::Error.Write($res.StdErr) }
    exit $res.ExitCode
}

# Mode = prompt
# Policy:
#   - Default is strictly 'grok-4.7-xhigh' (Fast OFF).
#   - 'grok-4.7-xhigh-fast' is ONLY allowed when -Fast is explicitly passed after user request,
#     and downgraded if RemainingQuotaPercent is known to be < 15%.
$lowQuota = ($RemainingQuotaPercent -ge 0 -and $RemainingQuotaPercent -lt 15)

if ([string]::IsNullOrWhiteSpace($Model)) {
    if ($Fast -and -not $lowQuota) {
        $Model = "grok-4.7-xhigh-fast"
    } else {
        $Model = "grok-4.7-xhigh"
    }
} else {
    if ($Model -eq "grok-4.7-xhigh-fast") {
        if (-not $Fast) {
            throw "Policy block: 'grok-4.7-xhigh-fast' requires -Fast ONLY when the user explicitly requests Fast mode. Default is 'grok-4.7-xhigh' (Fast OFF)."
        }
        if ($lowQuota) {
            $Model = "grok-4.7-xhigh"
        }
    }
}

$allowedModels = @("grok-4.7-xhigh", "grok-4.7-xhigh-fast")
if (($allowedModels -notcontains $Model) -and -not $AllowOtherModel) {
    throw "Policy block: Model '$Model' is blocked. Policy restricts Cursor CLI to 'grok-4.7-xhigh' (default, Fast OFF) or 'grok-4.7-xhigh-fast' (ONLY with -Fast). Re-run with -AllowOtherModel ONLY after explicit user approval."
}

if ($Fast -and $lowQuota) {
    [Console]::Error.WriteLine("[run-cursor] Remaining quota ($RemainingQuotaPercent%) is below 15%; ignoring -Fast -> using 'grok-4.7-xhigh'.")
}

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

$canAutoFallback = (-not $NoAutoFallback) -and ($Model -eq "grok-4.7-xhigh-fast")
$primaryArgs = Build-PromptArgs -TargetModel $Model -PromptText $promptText -EffectiveWorkspace $effectiveDir

if ($DryRun) {
    Write-Output "Runtime       : $($runtime.Version)"
    Write-Output "WorkDir       : $effectiveDir"
    Write-Output "Mode          : prompt"
    Write-Output "Model         : $Model"
    Write-Output "FastMode      : $(if ($Model -eq 'grok-4.7-xhigh-fast') { 'ON (explicit -Fast)' } else { 'OFF (default)' })"
    Write-Output "FastFallback  : $(if ($canAutoFallback) { 'grok-4.7-xhigh' } else { 'N/A' })"
    Write-Output "Permission    : $Permission"
    Write-Output "RecursionLock : EXTERNAL_CLI_DISPATCH_ACTIVE=1"
    $previewArgs = $primaryArgs | ForEach-Object { if ($_.Length -gt 80) { $_.Substring(0, 77) + "..." } else { $_ } }
    Write-Output ("Args          : " + ($previewArgs -join " "))
    exit 0
}

$usedModel = $Model
$res = Invoke-CursorProcess -Runtime $runtime -WorkingDir $effectiveDir -ArgArray $primaryArgs

$parsed = $null
if (-not [string]::IsNullOrWhiteSpace($res.StdOut)) {
    try {
        $parsed = $res.StdOut.Trim() | ConvertFrom-Json
    } catch {
        $parsed = $null
    }
}

$isErr = ($res.ExitCode -ne 0) -or ($null -ne $parsed -and $parsed.is_error -eq $true)
if ($isErr -and $canAutoFallback -and (Test-FastOrQuotaError ($res.StdErr + "`n" + $res.StdOut))) {
    [Console]::Error.WriteLine("[run-cursor] 'grok-4.7-xhigh-fast' hit Fast/quota limit; auto-retrying with 'grok-4.7-xhigh'...")
    $usedModel = "grok-4.7-xhigh"
    $fallbackArgs = Build-PromptArgs -TargetModel $usedModel -PromptText $promptText -EffectiveWorkspace $effectiveDir
    $res = Invoke-CursorProcess -Runtime $runtime -WorkingDir $effectiveDir -ArgArray $fallbackArgs
    $parsed = $null
    if (-not [string]::IsNullOrWhiteSpace($res.StdOut)) {
        try {
            $parsed = $res.StdOut.Trim() | ConvertFrom-Json
        } catch {
            $parsed = $null
        }
    }
}

if (-not [string]::IsNullOrEmpty($res.StdErr)) {
    [Console]::Error.Write($res.StdErr)
}

if ($null -ne $parsed) {
    $resultText = $null
    if ($parsed.PSObject.Properties['result']) {
        $resultText = [string]$parsed.result
    } elseif ($parsed.PSObject.Properties['response']) {
        $resultText = [string]$parsed.response
    }

    if (-not [string]::IsNullOrWhiteSpace($OutputLastMessage) -and $null -ne $resultText) {
        [System.IO.File]::WriteAllText($OutputLastMessage, $resultText, $utf8NoBom)
    }

    if ($Json) {
        $parsed | Add-Member -NotePropertyName "dispatched_model" -NotePropertyValue $usedModel -Force
        Write-Output ($parsed | ConvertTo-Json -Depth 12)
    } else {
        Write-Output ("Model     : " + $usedModel)
        if ($parsed.PSObject.Properties['session_id']) {
            Write-Output ("SessionId : " + $parsed.session_id)
        }
        if ($parsed.PSObject.Properties['subtype']) {
            Write-Output ("Status    : " + $parsed.subtype)
        } elseif ($parsed.PSObject.Properties['is_error']) {
            Write-Output ("IsError   : " + $parsed.is_error)
        }
        if ($parsed.PSObject.Properties['duration_ms']) {
            Write-Output ("Duration  : " + $parsed.duration_ms + " ms")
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

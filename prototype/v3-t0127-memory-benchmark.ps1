param(
  [Parameter(Mandatory=$true)][string]$SourceRoot,
  [Parameter(Mandatory=$true)][string]$OutputPath,
  [string]$SourceRevision = '63c4550ffe93b38d3c12461d792aca7662215371',
  [int[]]$Days = @(30,90),
  [int]$Repetitions = 3,
  [string]$Label = 'baseline',
  [string]$RunnerFileName = 'v3-t0127-memory-workload.mjs',
  [string[]]$RunnerDependencies = @()
)
$ErrorActionPreference='Stop'
$runner = Join-Path (Join-Path $SourceRoot 'prototype') $RunnerFileName
$dependencyHashes=@{}
foreach($dependency in $RunnerDependencies){$dependencyHashes[$dependency]=(Get-FileHash -LiteralPath (Join-Path $SourceRoot $dependency)).Hash}
if (!(Test-Path -LiteralPath $runner)) { throw 'Missing bounded workload' }
$resultRoot = Split-Path -Parent ([IO.Path]::GetFullPath($OutputPath))
New-Item -ItemType Directory -Path $resultRoot -Force | Out-Null
$report = [ordered]@{status='RUNNING';label=$Label;sourceRevision=$SourceRevision;sourceRoot=$SourceRoot;runnerSha256=(Get-FileHash $runner).Hash;runnerFileName=$RunnerFileName;instrumentationSources=$dependencyHashes;node=(& node --version);os=[Environment]::OSVersion.VersionString;options=@('--expose-gc','--max-old-space-size=8192');samplingMs=250;runs=@()}
foreach($window in $Days) {
  if($window -notin @(30,90)) { throw 'Only bounded 30/90-day windows allowed' }
  for($repeat=1;$repeat -le $Repetitions;$repeat++) {
    $prefix=Join-Path $resultRoot "$Label-$window-$repeat"
    $outPath="$prefix.stdout.json"; $errPath="$prefix.stderr.log"
    $proc=Start-Process -FilePath (Get-Command node).Source -ArgumentList @('--expose-gc','--max-old-space-size=8192',('"'+$runner+'"'),"--days=$window") -WorkingDirectory $SourceRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput $outPath -RedirectStandardError $errPath
    $watch=[Diagnostics.Stopwatch]::StartNew();$peak=0L;$reason=$null
    while(!$proc.HasExited) {
      $proc.Refresh()
      $peak=[Math]::Max($peak,$proc.PeakWorkingSet64)
      if($peak -gt 6GB) {$reason='memory_limit_6GiB';$proc.Kill();break}
      if($watch.Elapsed.TotalSeconds -gt $(if($window -eq 30){600}else{1800})) {$reason='bounded_time_limit';$proc.Kill();break}
      Start-Sleep -Milliseconds 250
    }
    $proc.WaitForExit();$watch.Stop();$proc.Refresh()
    $exitCode=$proc.ExitCode
    if($reason -or $exitCode -ne 0) {
      $report.status='NONPASS';$report.runs+=@{days=$window;repeat=$repeat;exitCode=$exitCode;abortReason=$reason;peakWorkingSetBytes=$peak;wallMs=$watch.ElapsedMilliseconds;stderr=$errPath}
      $report | ConvertTo-Json -Depth 20 | Set-Content -LiteralPath $OutputPath -Encoding utf8
      throw "Benchmark failed ($window/$repeat). See $errPath"
    }
    $data=Get-Content -LiteralPath $outPath -Raw | ConvertFrom-Json
    if($data.status -ne 'PASS' -or $data.days -ne $window) {throw 'Invalid runner result'}
    $report.runs+=@{days=$window;repeat=$repeat;exitCode=$exitCode;peakWorkingSetBytes=$peak;nativeMaxRssBytes=$data.nativeMaxRssBytes;wallMs=$watch.ElapsedMilliseconds;workload=$data}
    $report | ConvertTo-Json -Depth 30 | Set-Content -LiteralPath $OutputPath -Encoding utf8
    Write-Output "$Label ${window}d repeat=$repeat PASS peak=$peak native=$($data.nativeMaxRssBytes) hash=$($data.stateHash)"
  }
}
$report.status='PASS'
$report | ConvertTo-Json -Depth 30 | Set-Content -LiteralPath $OutputPath -Encoding utf8

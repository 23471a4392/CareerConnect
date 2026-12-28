@echo off
setlocal EnableExtensions
title Stop CareerConnect

echo Stopping CareerConnect Vite dev server...

powershell -NoProfile -Command "$procs = Get-CimInstance Win32_Process -Filter \"Name = 'node.exe'\" | Where-Object { $_.CommandLine -like '*CareerConnect*' -and $_.CommandLine -like '*vite*' }; if ($procs) { foreach ($p in $procs) { Write-Host ('Stopping PID ' + $p.ProcessId); Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue }; Write-Host 'CareerConnect server stopped.' } else { Write-Host 'No running CareerConnect Vite process found.' }"

echo.
pause
endlocal

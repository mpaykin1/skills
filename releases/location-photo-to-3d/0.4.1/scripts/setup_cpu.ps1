$ErrorActionPreference = 'Stop'
Set-Location (Resolve-Path (Join-Path $PSScriptRoot '..'))
if (-not (Test-Path '.venv')) { py -3 -m venv .venv; if ($LASTEXITCODE -ne 0) { throw 'venv failed' } }
$py = '.\.venv\Scripts\python.exe'
& $py -m pip install --upgrade pip
if ($LASTEXITCODE -ne 0) { throw 'pip update failed' }
& $py -m pip install --index-url https://download.pytorch.org/whl/cpu torch torchvision
if ($LASTEXITCODE -ne 0) { throw 'CPU PyTorch install failed' }
& $py -m pip install pillow numpy trimesh "opencv-python-headless>=4.10,<5" huggingface_hub
if ($LASTEXITCODE -ne 0) { throw 'dependencies failed' }
& $py -m pip install git+https://github.com/microsoft/MoGe.git
if ($LASTEXITCODE -ne 0) { throw 'MoGe install failed' }
if (-not (Test-Path 'vendor\Depth-Anything-V2\depth_anything_v2\dpt.py')) {
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git is required' }
  New-Item -ItemType Directory -Force 'vendor' | Out-Null
  git clone --depth 1 https://github.com/DepthAnything/Depth-Anything-V2.git vendor/Depth-Anything-V2
  if ($LASTEXITCODE -ne 0) { throw 'Depth Anything V2 clone failed' }
}
if (-not (Test-Path 'vendor\MobileSAM\mobile_sam\__init__.py')) {
  if (-not (Get-Command git -ErrorAction SilentlyContinue)) { throw 'Git is required' }
  New-Item -ItemType Directory -Force 'vendor' | Out-Null
  git clone --depth 1 https://github.com/ChaoningZhang/MobileSAM.git vendor/MobileSAM
  if ($LASTEXITCODE -ne 0) { throw 'MobileSAM clone failed' }
}
Write-Host 'CPU-only MoGe-2 + DA-V2 + MobileSAM + OpenCV 4 setup complete. First inference downloads official model weights.' 
Write-Host 'Run: .\.venv\Scripts\python.exe scripts\build_location.py photo.jpg -o location.html'

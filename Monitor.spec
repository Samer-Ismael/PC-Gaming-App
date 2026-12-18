# -*- mode: python ; coding: utf-8 -*-
from pathlib import Path
from PyInstaller.utils.hooks import collect_all, collect_data_files

spec_root = Path(SPECPATH)

datas = []
binaries = []
hiddenimports = [
    'clr',
    'wmi',
    'pynvml',
    'pycaw',
    'comtypes',
    'OpenHardwareMonitor',
    'hardware_monitor',
    'processes',
    'cpu',
    'gpu',
    'ram',
    'disk',
    'media',
    'updater',
    'system_info',
    'network_monitor',
    'remote_desktop',
    'speedtest_custom',
    'icon',
    'config',
    'psutil',
    'requests',
    'certifi',
    'urllib3',
    'pyautogui',
    'PIL',
    'win32api',
    'win32con',
    'pythonnet',
    'PyQt5',
    'PyQt5.QtWidgets',
    'PyQt5.QtCore',
    'PyQt5.QtGui',
    'PyQt5.QtWebEngineWidgets',
    'flask',
    'werkzeug',
    'jinja2',
]

datas += collect_data_files('certifi')

for folder in ('templates', 'static', 'lib', 'utils'):
    path = spec_root / folder
    if path.exists():
        datas.append((str(path), folder))

icon_png = spec_root / 'icon.png'
if icon_png.exists():
    datas.append((str(icon_png), '.'))

for pkg in ('pycaw', 'comtypes', 'PyQt5', 'PyQtWebEngine'):
    try:
        pkg_datas, pkg_binaries, pkg_hidden = collect_all(pkg)
        datas += pkg_datas
        binaries += pkg_binaries
        hiddenimports += pkg_hidden
    except Exception:
        pass

a = Analysis(
    ['Monitor.py'],
    pathex=[str(spec_root)],
    binaries=binaries,
    datas=datas,
    hiddenimports=hiddenimports,
    hookspath=[],
    hooksconfig={},
    runtime_hooks=[],
    excludes=[],
    noarchive=False,
    optimize=0,
)

pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    a.binaries,
    a.datas,
    [],
    name='Monitor',
    debug=False,
    bootloader_ignore_signals=False,
    strip=False,
    upx=True,
    upx_exclude=[],
    runtime_tmpdir=None,
    console=False,
    disable_windowed_traceback=False,
    argv_emulation=False,
    target_arch=None,
    codesign_identity=None,
    entitlements_file=None,
    icon=str(icon_png) if icon_png.exists() else None,
)

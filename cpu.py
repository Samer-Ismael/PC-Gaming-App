import os
import subprocess
import json
import ctypes
import psutil

from hardware_monitor import get_cpu_reading

try:
    import wmi
    WMI_AVAILABLE = True
except ImportError:
    WMI_AVAILABLE = False

_wmi_failed = False
_wmi_error_logged = False
<<<<<<< HEAD
_cpu_identity_cache = None
=======
_cpu_identity = None
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267

psutil.cpu_percent(interval=None)


def is_admin():
    try:
        return ctypes.windll.shell32.IsUserAnAdmin()
    except Exception:
        return False


def _create_no_window():
    if os.name == 'nt':
        return getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000)
    return 0


def _cpu_identity():
    """CPU model and base clock. Cached — these do not change at runtime."""
<<<<<<< HEAD
    global _cpu_identity_cache
    if _cpu_identity_cache is not None:
        return _cpu_identity_cache
=======
    global _cpu_identity
    if _cpu_identity is not None:
        return _cpu_identity
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267

    identity = {
        'name': None,
        'base_mhz': None,
        'cores': psutil.cpu_count(logical=False),
        'threads': psutil.cpu_count(logical=True),
    }

    if WMI_AVAILABLE:
        try:
            for proc in wmi.WMI().Win32_Processor():
                name = (proc.Name or '').strip()
                if name:
                    identity['name'] = name
                if proc.MaxClockSpeed:
                    identity['base_mhz'] = float(proc.MaxClockSpeed)
                break
        except Exception:
            pass

    if identity['name'] is None or identity['base_mhz'] is None:
        try:
            cmd = (
                'Get-CimInstance Win32_Processor | '
                'Select-Object -First 1 Name, MaxClockSpeed | ConvertTo-Json'
            )
            result = subprocess.run(
                ['powershell', '-NoProfile', '-NonInteractive', '-Command', cmd],
                capture_output=True,
                text=True,
                timeout=8,
                creationflags=_create_no_window(),
            )
            if result.returncode == 0 and result.stdout.strip():
                data = json.loads(result.stdout)
                if isinstance(data, list):
                    data = data[0] if data else {}
                name = (data.get('Name') or '').strip()
                if name and not identity['name']:
                    identity['name'] = name
                if data.get('MaxClockSpeed') and not identity['base_mhz']:
                    identity['base_mhz'] = float(data['MaxClockSpeed'])
        except Exception:
            pass

    if not identity['name']:
        ohm_name = get_cpu_reading().get('name')
        identity['name'] = ohm_name or 'CPU'

<<<<<<< HEAD
    _cpu_identity_cache = identity
=======
    _cpu_identity = identity
>>>>>>> 27e15a09d2d276a11ec7d92413f05b67342f8267
    return identity


def get_cpu_temperature_wmi():
    """ACPI thermal zone — last resort, often not package temp."""
    global _wmi_failed, _wmi_error_logged
    if _wmi_failed or not WMI_AVAILABLE:
        return None
    try:
        w = wmi.WMI(namespace='root\\wmi')
        zones = w.MSAcpi_ThermalZoneTemperature()
        if zones:
            return (zones[0].CurrentTemperature / 10.0) - 273.15
        return None
    except Exception as e:
        _wmi_failed = True
        if not _wmi_error_logged:
            msg = str(e)
            if '0x80041003' not in msg and 'COM Error' not in msg:
                print(f'Error retrieving CPU temperature from WMI: {e}')
            _wmi_error_logged = True
        return None


def get_cpu_temperature_metrics():
    reading = get_cpu_reading()
    if reading.get('temperature') is not None:
        return reading['temperature']
    fallback = get_cpu_temperature_wmi()
    if fallback is not None:
        return round(fallback, 1)
    return None


def get_cpu_metrics():
    identity = _cpu_identity()
    reading = get_cpu_reading()

    usage = psutil.cpu_percent(interval=None)
    per_core = psutil.cpu_percent(interval=None, percpu=True)

    freq = psutil.cpu_freq()
    current_mhz = reading.get('clock_mhz')
    if current_mhz is None and freq and freq.current:
        current_mhz = round(freq.current, 0)

    base_mhz = identity.get('base_mhz')
    if base_mhz is None and freq and freq.max and freq.max > 0:
        # On Windows freq.max is often equal to current. Only use it if it looks like a base clock.
        if not current_mhz or abs(freq.max - current_mhz) > 50:
            base_mhz = round(freq.max, 0)

    temperature = reading.get('temperature')
    if temperature is None:
        temperature = get_cpu_temperature_wmi()
        if temperature is not None:
            temperature = round(temperature, 1)

    return {
        'usage': round(usage, 1) if usage is not None else None,
        'per_core': [round(v, 1) for v in per_core] if per_core else [],
        'frequency_mhz': current_mhz,
        'frequency_base_mhz': base_mhz,
        'temperature': temperature,
        'name': identity.get('name'),
        'cores': identity.get('cores'),
        'threads': identity.get('threads'),
        # Legacy keys so older clients still parse something
        'Frequency-curent': current_mhz if current_mhz is not None else 'N/A',
        'Frequency-current': current_mhz if current_mhz is not None else 'N/A',
        'Frequency-max': base_mhz if base_mhz is not None else 'N/A',
    }

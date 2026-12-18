from hardware_monitor import get_gpu_reading

try:
    import pynvml
    PYNVML_AVAILABLE = True
    try:
        pynvml.nvmlInit()
    except Exception:
        PYNVML_AVAILABLE = False
except Exception:
    PYNVML_AVAILABLE = False


def _unavailable():
    return {
        'name': None,
        'temperature': None,
        'utilization': None,
        'memory_used': None,
        'memory_total': None,
        'memory_percent': None,
        'clock_mhz': None,
        'power_w': None,
        'fan_percent': None,
    }


def get_gpu_metrics_pynvml():
    if not PYNVML_AVAILABLE:
        return None
    try:
        if pynvml.nvmlDeviceGetCount() == 0:
            return None

        handle = pynvml.nvmlDeviceGetHandleByIndex(0)

        name_bytes = pynvml.nvmlDeviceGetName(handle)
        name = name_bytes.decode('utf-8') if isinstance(name_bytes, bytes) else name_bytes

        try:
            temp = pynvml.nvmlDeviceGetTemperature(handle, pynvml.NVML_TEMPERATURE_GPU)
        except Exception:
            temp = None

        try:
            utilization = pynvml.nvmlDeviceGetUtilizationRates(handle).gpu
        except Exception:
            utilization = None

        try:
            mem = pynvml.nvmlDeviceGetMemoryInfo(handle)
            memory_used = round(mem.used / 1024 / 1024, 1)
            memory_total = round(mem.total / 1024 / 1024, 1)
        except Exception:
            memory_used = None
            memory_total = None

        try:
            clock = pynvml.nvmlDeviceGetClockInfo(handle, pynvml.NVML_CLOCK_GRAPHICS)
        except Exception:
            clock = None

        try:
            power_w = round(pynvml.nvmlDeviceGetPowerUsage(handle) / 1000.0, 1)
        except Exception:
            power_w = None

        try:
            fan = pynvml.nvmlDeviceGetFanSpeed(handle)
        except Exception:
            fan = None

        memory_percent = None
        if memory_used is not None and memory_total:
            memory_percent = round((memory_used / memory_total) * 100, 1)

        return {
            'name': name,
            'temperature': temp,
            'utilization': round(utilization, 1) if utilization is not None else None,
            'memory_used': memory_used,
            'memory_total': memory_total,
            'memory_percent': memory_percent,
            'clock_mhz': round(clock, 0) if clock is not None else None,
            'power_w': power_w,
            'fan_percent': round(fan, 0) if fan is not None else None,
        }
    except Exception as e:
        print(f'Error fetching GPU metrics from pynvml: {e}')
        return None


def get_gpu_metrics_openhardware():
    reading = get_gpu_reading()
    if not reading.get('name') and reading.get('utilization') is None and reading.get('temperature') is None:
        return None

    memory_percent = None
    used = reading.get('memory_used')
    total = reading.get('memory_total')
    if used is not None and total:
        memory_percent = round((used / total) * 100, 1)

    return {
        'name': reading.get('name'),
        'temperature': reading.get('temperature'),
        'utilization': reading.get('utilization'),
        'memory_used': used,
        'memory_total': total,
        'memory_percent': memory_percent,
        'clock_mhz': reading.get('clock_mhz'),
        'power_w': reading.get('power_w'),
        'fan_percent': reading.get('fan_percent'),
    }


def get_gpu_metrics():
    nvidia = get_gpu_metrics_pynvml()
    ohm = get_gpu_metrics_openhardware()

    if nvidia:
        if ohm:
            for key in ('clock_mhz', 'power_w', 'fan_percent', 'name'):
                if nvidia.get(key) is None and ohm.get(key) is not None:
                    nvidia[key] = ohm[key]
        return nvidia

    if ohm:
        return ohm

    return _unavailable()

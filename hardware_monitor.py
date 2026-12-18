"""
Shared OpenHardwareMonitor session.

Opening a new Computer() on every poll leaks handles and returns stale first-sensor
values. Keep one instance, Update() on a short interval, pick named sensors.
"""
import atexit
import os
import time
from threading import Lock

_dll_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'lib', 'OpenHardwareMonitorLib.dll')

Hardware = None
try:
    import clr
    if os.path.exists(_dll_path):
        clr.AddReference(_dll_path)
        from OpenHardwareMonitor import Hardware as _Hardware
        Hardware = _Hardware
except Exception:
    Hardware = None


def _sensor_type_name(sensor_type):
    try:
        return str(sensor_type)
    except Exception:
        return ''


def _hardware_type_name(hw_type):
    try:
        return str(hw_type)
    except Exception:
        return ''


class HardwareMonitor:
    def __init__(self):
        self._lock = Lock()
        self._computer = None
        self._last_update = 0.0
        self._min_interval = 0.4
        self._cpu_sensors = {}
        self._gpu_sensors = {}
        self._available = False
        self._open()

    def _open(self):
        if Hardware is None:
            return
        try:
            computer = Hardware.Computer()
            computer.CPUEnabled = True
            computer.GPUEnabled = True
            computer.Open()
            self._computer = computer
            self._available = True
        except Exception:
            self._computer = None
            self._available = False

    def close(self):
        with self._lock:
            if self._computer is not None:
                try:
                    self._computer.Close()
                except Exception:
                    pass
                self._computer = None
            self._available = False

    def update(self, force=False):
        with self._lock:
            if not self._available or self._computer is None:
                return False
            now = time.monotonic()
            if not force and (now - self._last_update) < self._min_interval:
                return True
            try:
                cpu = {}
                gpu = {}
                for hw in self._computer.Hardware:
                    try:
                        hw.Update()
                    except Exception:
                        continue
                    hw_type = _hardware_type_name(hw.HardwareType)
                    sensors = {}
                    try:
                        for sensor in hw.Sensors:
                            if sensor.Value is None:
                                continue
                            key = f"{sensor.Name}|{_sensor_type_name(sensor.SensorType)}"
                            sensors[key] = {
                                'name': sensor.Name,
                                'type': _sensor_type_name(sensor.SensorType),
                                'value': float(sensor.Value),
                            }
                    except Exception:
                        continue

                    if 'CPU' in hw_type:
                        cpu['name'] = getattr(hw, 'Name', None)
                        cpu['sensors'] = sensors
                    elif 'Gpu' in hw_type or 'GPU' in hw_type:
                        gpu['name'] = getattr(hw, 'Name', None)
                        gpu['sensors'] = sensors

                self._cpu_sensors = cpu
                self._gpu_sensors = gpu
                self._last_update = now
                return True
            except Exception:
                return False

    def cpu(self):
        self.update()
        return self._cpu_sensors

    def gpu(self):
        self.update()
        return self._gpu_sensors


def _pick(sensors, names, type_contains=None):
    if not sensors:
        return None
    wanted = [n.lower() for n in names]
    for sensor in sensors.values():
        name = sensor['name'].lower()
        stype = sensor['type']
        if type_contains and type_contains not in stype:
            continue
        if name in wanted:
            return sensor['value']
    for sensor in sensors.values():
        name = sensor['name'].lower()
        stype = sensor['type']
        if type_contains and type_contains not in stype:
            continue
        if any(w in name for w in wanted):
            return sensor['value']
    return None


def _first_of_type(sensors, type_contains, name_contains=None):
    if not sensors:
        return None
    for sensor in sensors.values():
        if type_contains not in sensor['type']:
            continue
        if name_contains and name_contains.lower() not in sensor['name'].lower():
            continue
        return sensor['value']
    return None


def _average_matching(sensors, type_contains, name_contains):
    if not sensors:
        return None
    values = []
    needle = name_contains.lower()
    for sensor in sensors.values():
        if type_contains not in sensor['type']:
            continue
        if needle in sensor['name'].lower():
            values.append(sensor['value'])
    if not values:
        return None
    return sum(values) / len(values)


monitor = HardwareMonitor()
atexit.register(monitor.close)


def get_cpu_reading():
    data = monitor.cpu()
    sensors = data.get('sensors') or {}
    temperature = _pick(
        sensors,
        ['cpu package', 'cpu die', 'core average', 'cpu core average', 'package'],
        type_contains='Temperature',
    )
    if temperature is None:
        temperature = _first_of_type(sensors, 'Temperature', 'cpu')
    if temperature is None:
        temperature = _first_of_type(sensors, 'Temperature')

    load = _pick(sensors, ['cpu total', 'total'], type_contains='Load')
    if load is None:
        load = _first_of_type(sensors, 'Load', 'cpu')

    clock = _average_matching(sensors, 'Clock', 'cpu core')
    if clock is None:
        clock = _pick(sensors, ['cpu core #1', 'core #1', 'cpu clock'], type_contains='Clock')

    return {
        'name': data.get('name'),
        'temperature': round(temperature, 1) if temperature is not None else None,
        'load': round(load, 1) if load is not None else None,
        'clock_mhz': round(clock, 0) if clock is not None else None,
    }


def get_gpu_reading():
    data = monitor.gpu()
    sensors = data.get('sensors') or {}

    temperature = _pick(sensors, ['gpu core', 'gpu hotspot', 'gpu'], type_contains='Temperature')
    if temperature is None:
        temperature = _first_of_type(sensors, 'Temperature', 'gpu core')
    if temperature is None:
        temperature = _first_of_type(sensors, 'Temperature')

    utilization = _pick(sensors, ['gpu core'], type_contains='Load')
    if utilization is None:
        utilization = _first_of_type(sensors, 'Load', 'core')
    if utilization is None:
        utilization = _first_of_type(sensors, 'Load', 'gpu')

    memory_used = _pick(sensors, ['gpu memory used', 'memory used'], type_contains='Data')
    if memory_used is None:
        memory_used = _pick(sensors, ['gpu memory used', 'memory used'], type_contains='SmallData')

    memory_total = _pick(sensors, ['gpu memory total', 'memory total'], type_contains='Data')
    if memory_total is None:
        memory_total = _pick(sensors, ['gpu memory total', 'memory total'], type_contains='SmallData')

    clock = _pick(sensors, ['gpu core'], type_contains='Clock')
    power = _pick(sensors, ['gpu power', 'power'], type_contains='Power')
    fan = _first_of_type(sensors, 'Fan') or _first_of_type(sensors, 'Control', 'fan')

    return {
        'name': data.get('name'),
        'temperature': round(temperature, 1) if temperature is not None else None,
        'utilization': round(utilization, 1) if utilization is not None else None,
        'memory_used': round(memory_used, 1) if memory_used is not None else None,
        'memory_total': round(memory_total, 1) if memory_total is not None else None,
        'clock_mhz': round(clock, 0) if clock is not None else None,
        'power_w': round(power, 1) if power is not None else None,
        'fan_percent': round(fan, 0) if fan is not None else None,
    }

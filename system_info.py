"""
System and hardware information.
Uses CIM/WMI — not the deprecated wmic tool, and not platform.processor().
"""
import json
import os
import platform
import socket
import subprocess
import psutil
import logging

logger = logging.getLogger('PCGamingApp')

try:
    import wmi as wmi_mod
    WMI_AVAILABLE = True
except ImportError:
    WMI_AVAILABLE = False


def _create_no_window():
    if os.name == 'nt':
        return getattr(subprocess, 'CREATE_NO_WINDOW', 0x08000000)
    return 0


def _cim_first(class_name, fields):
    if WMI_AVAILABLE:
        try:
            items = getattr(wmi_mod.WMI(), class_name)()
            if items:
                obj = items[0]
                return {field: getattr(obj, field, None) for field in fields}
        except Exception as e:
            logger.debug(f'WMI {class_name} failed: {e}')

    try:
        props = ','.join(fields)
        cmd = (
            f'Get-CimInstance {class_name} | '
            f'Select-Object -First 1 {props} | ConvertTo-Json -Compress'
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
            return data
    except Exception as e:
        logger.debug(f'CIM {class_name} failed: {e}')
    return {}


def get_system_info():
    try:
        cpu_info = _cim_first('Win32_Processor', ['Name', 'MaxClockSpeed', 'NumberOfCores', 'NumberOfLogicalProcessors'])
        board_info = _cim_first('Win32_BaseBoard', ['Manufacturer', 'Product'])

        cpu_freq = psutil.cpu_freq()
        model = (cpu_info.get('Name') or '').strip() or None

        info = {
            'hostname': platform.node(),
            'os': {
                'system': platform.system(),
                'release': platform.release(),
                'version': platform.version(),
                'machine': platform.machine(),
                'architecture': platform.architecture()[0],
            },
            'cpu': {
                'model': model,
                'physical_cores': cpu_info.get('NumberOfCores') or psutil.cpu_count(logical=False),
                'logical_cores': cpu_info.get('NumberOfLogicalProcessors') or psutil.cpu_count(logical=True),
                'base_mhz': cpu_info.get('MaxClockSpeed'),
                'max_frequency': f"{cpu_info['MaxClockSpeed']} MHz" if cpu_info.get('MaxClockSpeed') else (
                    f'{cpu_freq.max:.0f} MHz' if cpu_freq and cpu_freq.max else '—'
                ),
            },
            'memory': {
                'total_gb': round(psutil.virtual_memory().total / (1024 ** 3), 2),
                'available_gb': round(psutil.virtual_memory().available / (1024 ** 3), 2),
            },
            'disk': [],
            'network': {
                'hostname': platform.node(),
                'interfaces': [],
            },
        }

        if board_info.get('Manufacturer') or board_info.get('Product'):
            info['motherboard'] = {
                'manufacturer': (board_info.get('Manufacturer') or '').strip() or '—',
                'product': (board_info.get('Product') or '').strip() or '—',
            }

        for partition in psutil.disk_partitions():
            try:
                usage = psutil.disk_usage(partition.mountpoint)
                if not usage.total:
                    continue
                info['disk'].append({
                    'device': partition.device.rstrip('\\/'),
                    'mountpoint': partition.mountpoint,
                    'fstype': partition.fstype,
                    'total_gb': round(usage.total / (1024 ** 3), 2),
                    'used_gb': round(usage.used / (1024 ** 3), 2),
                    'free_gb': round(usage.free / (1024 ** 3), 2),
                    'percent': usage.percent,
                })
            except (PermissionError, OSError):
                pass

        net_if_addrs = psutil.net_if_addrs()
        net_if_stats = psutil.net_if_stats()
        for interface_name, addresses in net_if_addrs.items():
            stats = net_if_stats.get(interface_name)
            interface_info = {
                'name': interface_name,
                'addresses': [],
                'is_up': bool(stats.isup) if stats else False,
                'speed': f'{stats.speed} Mbps' if stats and stats.speed > 0 else '—',
            }
            skip_families = {
                getattr(psutil, 'AF_LINK', None),
                getattr(socket, 'AF_PACKET', None),
            }
            for addr in addresses:
                if addr.family in skip_families:
                    continue
                family_name = getattr(addr.family, 'name', str(addr.family))
                interface_info['addresses'].append({
                    'family': family_name,
                    'address': addr.address,
                    'netmask': addr.netmask,
                })
            if interface_info['addresses']:
                info['network']['interfaces'].append(interface_info)

        return info
    except Exception as e:
        logger.error(f'Error getting system info: {e}')
        return {
            'error': str(e),
            'hostname': platform.node(),
            'os': {'system': platform.system()},
            'cpu': {},
            'memory': {},
            'disk': [],
            'network': {},
        }

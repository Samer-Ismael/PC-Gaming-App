import os
import shutil
import tempfile
import time
import psutil

_prev_io = None
_prev_t = None


def _round(value, digits=2):
    if value is None:
        return None
    return round(value, digits)


def get_drives():
    drives = []
    for part in psutil.disk_partitions(all=False):
        opts = (part.opts or '').lower()
        if 'cdrom' in opts or part.fstype in ('', None):
            continue
        try:
            usage = psutil.disk_usage(part.mountpoint)
        except (PermissionError, OSError):
            continue
        if not usage.total:
            continue
        device = part.device.rstrip('\\/')
        drives.append({
            'device': device,
            'mountpoint': part.mountpoint,
            'fstype': part.fstype,
            'total_gb': _round(usage.total / (1024 ** 3)),
            'used_gb': _round(usage.used / (1024 ** 3)),
            'free_gb': _round(usage.free / (1024 ** 3)),
            'percent': usage.percent,
        })
    drives.sort(key=lambda d: d['device'])
    return drives


def disk_io_rates():
    """Read/write throughput in MB/s using a real time delta."""
    global _prev_io, _prev_t
    try:
        io = psutil.disk_io_counters()
    except Exception:
        return 0.0, 0.0
    now = time.monotonic()
    if io is None:
        return 0.0, 0.0
    if _prev_io is None:
        _prev_io, _prev_t = io, now
        return 0.0, 0.0
    dt = max(now - _prev_t, 0.001)
    read_mbs = max(0.0, (io.read_bytes - _prev_io.read_bytes) / dt / (1024 * 1024))
    write_mbs = max(0.0, (io.write_bytes - _prev_io.write_bytes) / dt / (1024 * 1024))
    _prev_io, _prev_t = io, now
    return round(read_mbs, 2), round(write_mbs, 2)


def get_disk_metrics():
    drives = get_drives()
    read_mbs, write_mbs = disk_io_rates()

    main = None
    for drive in drives:
        if drive['device'].upper().startswith('C:'):
            main = drive
            break
    if main is None and drives:
        main = drives[0]

    if main is None:
        return {
            'usage': None,
            'free_space': None,
            'total_gb': None,
            'used_gb': None,
            'label': None,
            'read_mbs': read_mbs,
            'write_mbs': write_mbs,
            'read_speed': read_mbs,
            'write_speed': write_mbs,
            'drives': [],
        }

    return {
        'usage': main['percent'],
        'free_space': main['free_gb'],
        'total_gb': main['total_gb'],
        'used_gb': main['used_gb'],
        'label': main['device'],
        'read_mbs': read_mbs,
        'write_mbs': write_mbs,
        'read_speed': read_mbs,
        'write_speed': write_mbs,
        'drives': drives,
    }


def delete_files_in_directory(directory):
    if not os.path.exists(directory):
        return {'deleted': 0, 'skipped': 0, 'errors': 0}

    deleted = 0
    skipped = 0
    errors = 0

    try:
        for filename in os.listdir(directory):
            file_path = os.path.join(directory, filename)
            try:
                if os.path.isdir(file_path):
                    shutil.rmtree(file_path)
                    deleted += 1
                else:
                    os.remove(file_path)
                    deleted += 1
            except PermissionError:
                skipped += 1
            except FileNotFoundError:
                pass
            except Exception:
                errors += 1
        return {'deleted': deleted, 'skipped': skipped, 'errors': errors}
    except Exception as e:
        raise Exception(f'Error accessing directory {directory}: {str(e)}')


def _temp_directories():
    dirs = []
    seen = set()

    def add(path):
        if not path:
            return
        normalized = os.path.abspath(path)
        key = os.path.normcase(normalized)
        if key in seen or not os.path.isdir(normalized):
            return
        seen.add(key)
        dirs.append(normalized)

    add(tempfile.gettempdir())
    add(os.environ.get('TEMP'))
    add(os.environ.get('TMP'))
    local_app = os.environ.get('LOCALAPPDATA')
    if local_app:
        add(os.path.join(local_app, 'Temp'))
    windir = os.environ.get('WINDIR', r'C:\Windows')
    add(os.path.join(windir, 'Temp'))
    return dirs


def clear_temp_files():
    results = {
        'directories': [],
        'total_deleted': 0,
        'total_skipped': 0,
        'total_errors': 0,
    }
    try:
        for directory in _temp_directories():
            result = delete_files_in_directory(directory)
            results['directories'].append({'path': directory, **result})
            results['total_deleted'] += result['deleted']
            results['total_skipped'] += result['skipped']
            results['total_errors'] += result['errors']
        return results
    except Exception as e:
        raise Exception(f'Error clearing temp files: {str(e)}')

import gc
import os
import subprocess
import time
import ctypes
import psutil


def is_admin():
    try:
        return ctypes.windll.shell32.IsUserAnAdmin()
    except Exception:
        return False


def get_ram_metrics():
    ram = psutil.virtual_memory()
    total_gb = round(ram.total / (1024 ** 3), 2)
    available_gb = round(ram.available / (1024 ** 3), 2)
    used_gb = round(ram.used / (1024 ** 3), 2)
    return {
        'usage': round(ram.percent, 1),
        'total': total_gb,
        'available': available_gb,
        'used': used_gb,
        'free': available_gb,  # legacy: this was always available, not free
    }


def clear_cache_mem():
    if not is_admin():
        raise PermissionError(
            'Administrator privileges required to clear memory cache. '
            'Please run the application as administrator.'
        )

    current_dir = os.path.dirname(os.path.abspath(__file__))
    path = os.path.join(current_dir, 'lib', 'EmptyStandbyList.exe')

    if not os.path.exists(path):
        raise FileNotFoundError(
            f'EmptyStandbyList.exe not found at {path}. '
            'This tool is required to clear memory cache.'
        )

    def clear_cache_once():
        try:
            result1 = subprocess.run(
                [path, 'workingsets'],
                check=False,
                capture_output=True,
                text=True,
                timeout=10,
            )
            time.sleep(1)
            result2 = subprocess.run(
                [path, 'standbylist'],
                check=False,
                capture_output=True,
                text=True,
                timeout=10,
            )
            if result1.returncode != 0 and result2.returncode != 0:
                error_msg = result1.stderr or result2.stderr or 'Unknown error'
                raise subprocess.CalledProcessError(
                    result1.returncode or result2.returncode,
                    path,
                    error_msg,
                )
            return True
        except subprocess.TimeoutExpired:
            raise TimeoutError('Memory clearing operation timed out.')
        except Exception as e:
            raise Exception(f'Error during memory clearing: {str(e)}')

    try:
        clear_cache_once()
        time.sleep(0.5)
        try:
            clear_cache_once()
        except Exception:
            pass
        gc.collect()
        return True
    except subprocess.CalledProcessError as e:
        raise Exception(f'Memory clearing failed: {e}')

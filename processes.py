"""
Process Manager — top processes by CPU or memory.
cpu_percent() is 0 on the first call per process; keep a primed iterator.
"""
import time
import psutil
import logging

logger = logging.getLogger('PCGamingApp')

_primed = False
_last_prime = 0.0


def _prime_cpu():
    global _primed, _last_prime
    now = time.monotonic()
    if _primed and (now - _last_prime) < 15:
        return
    for proc in psutil.process_iter(['pid']):
        try:
            proc.cpu_percent(interval=None)
        except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
            pass
    _primed = True
    _last_prime = now
    time.sleep(0.12)


def get_top_processes(limit=12, sort_by='cpu'):
    try:
        _prime_cpu()
        processes = []
        for proc in psutil.process_iter(['pid', 'name', 'cpu_percent', 'memory_percent', 'memory_info']):
            try:
                pinfo = proc.info
                name = pinfo.get('name') or 'Unknown'
                processes.append({
                    'pid': pinfo['pid'],
                    'name': name,
                    'cpu_percent': round(pinfo['cpu_percent'] or 0, 1),
                    'memory_percent': round(pinfo['memory_percent'] or 0, 1),
                    'memory_mb': round((pinfo['memory_info'].rss / 1024 / 1024), 1) if pinfo.get('memory_info') else 0,
                })
            except (psutil.NoSuchProcess, psutil.AccessDenied, psutil.ZombieProcess):
                pass

        key = 'cpu_percent' if sort_by == 'cpu' else 'memory_percent'
        processes.sort(key=lambda x: x[key], reverse=True)
        return processes[:limit]
    except Exception as e:
        logger.error(f'Error getting top processes: {e}')
        return []


def kill_process(pid):
    try:
        process = psutil.Process(pid)
        name = process.name()
        process.terminate()
        try:
            process.wait(timeout=3)
        except psutil.TimeoutExpired:
            process.kill()
        return True, f'Process {pid} ({name}) terminated'
    except psutil.NoSuchProcess:
        return False, f'Process {pid} not found'
    except psutil.AccessDenied:
        return False, f'Access denied. Cannot end process {pid}. Run as administrator.'
    except Exception as e:
        logger.error(f'Error killing process {pid}: {e}')
        return False, f'Error ending process: {str(e)}'

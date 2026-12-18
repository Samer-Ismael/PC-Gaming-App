"""
Real-time network usage and connection monitoring.
Speeds use the actual elapsed time between samples.
"""
import time
import psutil
import logging

logger = logging.getLogger('PCGamingApp')

_prev_stats = None
_prev_t = None


def _format_bytes(num):
    if num is None:
        return None
    units = ['B', 'KB', 'MB', 'GB', 'TB']
    value = float(num)
    unit = 0
    while value >= 1024 and unit < len(units) - 1:
        value /= 1024
        unit += 1
    digits = 1 if unit >= 2 else 0
    return {'value': round(value, digits), 'unit': units[unit], 'bytes': int(num)}


def get_network_stats():
    global _prev_stats, _prev_t
    try:
        net_io = psutil.net_io_counters()
        now = time.monotonic()
        current = {
            'bytes_sent': net_io.bytes_sent,
            'bytes_recv': net_io.bytes_recv,
            'packets_sent': net_io.packets_sent,
            'packets_recv': net_io.packets_recv,
            'errin': net_io.errin,
            'errout': net_io.errout,
            'dropin': net_io.dropin,
            'dropout': net_io.dropout,
        }

        if _prev_stats is not None and _prev_t is not None:
            dt = max(now - _prev_t, 0.001)
            upload_bps = (current['bytes_sent'] - _prev_stats['bytes_sent']) / dt
            download_bps = (current['bytes_recv'] - _prev_stats['bytes_recv']) / dt
            current['upload_mbps'] = round(max(0.0, upload_bps * 8) / (1024 * 1024), 2)
            current['download_mbps'] = round(max(0.0, download_bps * 8) / (1024 * 1024), 2)
        else:
            current['upload_mbps'] = 0.0
            current['download_mbps'] = 0.0

        sent = _format_bytes(current['bytes_sent'])
        recv = _format_bytes(current['bytes_recv'])
        current['sent'] = sent
        current['received'] = recv
        current['bytes_sent_mb'] = round(current['bytes_sent'] / (1024 * 1024), 2)
        current['bytes_recv_mb'] = round(current['bytes_recv'] / (1024 * 1024), 2)
        current['upload_speed_mbps'] = current['upload_mbps']
        current['download_speed_mbps'] = current['download_mbps']

        _prev_stats = current.copy()
        _prev_t = now
        return current
    except Exception as e:
        logger.error(f'Error getting network stats: {e}')
        return {
            'bytes_sent_mb': 0,
            'bytes_recv_mb': 0,
            'upload_mbps': 0,
            'download_mbps': 0,
            'upload_speed_mbps': 0,
            'download_speed_mbps': 0,
            'packets_sent': 0,
            'packets_recv': 0,
        }


def get_active_connections(limit=20, filter_time_wait=True):
    try:
        connections = []
        for conn in psutil.net_connections(kind='inet'):
            try:
                if filter_time_wait and conn.status == 'TIME_WAIT':
                    continue
                conn_info = {
                    'status': conn.status,
                    'local_address': f'{conn.laddr.ip}:{conn.laddr.port}' if conn.laddr else '—',
                    'remote_address': f'{conn.raddr.ip}:{conn.raddr.port}' if conn.raddr else '—',
                    'pid': conn.pid,
                    'process_name': None,
                }
                if conn.pid:
                    try:
                        conn_info['process_name'] = psutil.Process(conn.pid).name()
                    except (psutil.NoSuchProcess, psutil.AccessDenied):
                        pass
                if conn_info['process_name']:
                    connections.append(conn_info)
            except (psutil.AccessDenied, psutil.NoSuchProcess):
                pass
        return connections[:limit]
    except Exception as e:
        logger.error(f'Error getting active connections: {e}')
        return []

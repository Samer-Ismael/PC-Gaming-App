"""
Custom error classes and error handling utilities
"""
import logging
from flask import jsonify
from functools import wraps

logger = logging.getLogger('PCGamingApp')

class HardwareError(Exception):
    """Raised when hardware monitoring fails"""
    pass

class MetricUnavailableError(Exception):
    """Raised when a metric cannot be retrieved"""
    pass

def handle_api_errors(f):
    """Decorator to handle API errors gracefully"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        try:
            return f(*args, **kwargs)
        except MetricUnavailableError as e:
            logger.warning(f"Metric unavailable in {f.__name__}: {e}")
            return jsonify({"error": str(e)}), 503
        except HardwareError as e:
            logger.error(f"Hardware error in {f.__name__}: {e}")
            return jsonify({"error": f"Hardware error: {str(e)}"}), 500
        except Exception as e:
            logger.exception(f"Unexpected error in {f.__name__}: {e}")
            return jsonify({"error": f"Unexpected error: {str(e)}"}), 500
    return decorated_function


"""
Remote Desktop - Live screen viewing and mouse/keyboard control
"""
import io
import logging

import pyautogui
from PIL import Image

logger = logging.getLogger('PCGamingApp')

pyautogui.FAILSAFE = False
pyautogui.PAUSE = 0

_MAX_FRAME_WIDTH = 1600
_JPEG_QUALITY = 55


def get_screen_frame():
    """Capture the screen as JPEG bytes, scaled for streaming."""
    try:
        screenshot = pyautogui.screenshot().convert('RGB')
        if screenshot.width > _MAX_FRAME_WIDTH:
            ratio = _MAX_FRAME_WIDTH / screenshot.width
            screenshot = screenshot.resize(
                (_MAX_FRAME_WIDTH, max(1, int(screenshot.height * ratio))),
                Image.Resampling.BILINEAR,
            )
        buf = io.BytesIO()
        screenshot.save(buf, format='JPEG', quality=_JPEG_QUALITY, optimize=True)
        return buf.getvalue()
    except Exception as e:
        logger.error(f"Error getting screen frame: {e}")
        raise


def move_mouse(x, y, relative=False):
    try:
        if relative:
            pyautogui.moveRel(x, y, duration=0)
        else:
            pyautogui.moveTo(x, y, duration=0)
        return True
    except Exception as e:
        logger.error(f"Error moving mouse: {e}")
        return False


def click_mouse(button='left', x=None, y=None):
    try:
        pyautogui.click(button=button)
        return True
    except Exception as e:
        logger.error(f"Error clicking mouse: {e}")
        return False


def scroll_mouse(x, y, clicks):
    try:
        pyautogui.scroll(clicks, x=x, y=y)
        return True
    except Exception as e:
        logger.error(f"Error scrolling mouse: {e}")
        return False


def press_key(key):
    try:
        pyautogui.press(key)
        return True
    except Exception as e:
        logger.error(f"Error pressing key: {e}")
        return False


def type_text(text):
    try:
        pyautogui.write(text, interval=0.01)
        return True
    except Exception as e:
        logger.error(f"Error typing text: {e}")
        return False


def get_screen_size():
    try:
        size = pyautogui.size()
        return int(size.width), int(size.height)
    except Exception as e:
        logger.error(f"Error getting screen size: {e}")
        return (1920, 1080)

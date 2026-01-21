import sys
from loguru import logger
from pathlib import Path

# Remove default handler
logger.remove()

# Create logs directory if it doesn't exist
logs_dir = Path("logs")
logs_dir.mkdir(exist_ok=True)

# Console handler - colored output for development
logger.add(
    sys.stdout,
    format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level: <8}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
    level="INFO",
    colorize=True
)

# File handler - rotating logs with retention
logger.add(
    "logs/app_{time:YYYY-MM-DD}.log",
    format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function}:{line} - {message}",
    level="DEBUG",
    rotation="500 MB",  # Create new log file when reaches 500MB
    retention="10 days",  # Keep logs for 10 days
    compression="zip",  # Compress old logs
    encoding="utf-8"
)

# Error handler - separate file for errors only
logger.add(
    "logs/error_{time:YYYY-MM-DD}.log",
    format="{time:YYYY-MM-DD HH:mm:ss} | {level: <8} | {name}:{function}:{line} - {message}\n{exception}",
    level="ERROR",
    rotation="100 MB",
    retention="30 days",  # Keep error logs longer
    compression="zip",
    encoding="utf-8",
    backtrace=True,  # Include full traceback
    diagnose=True    # Include variable values
)

# Export logger for use in other modules
__all__ = ["logger"]

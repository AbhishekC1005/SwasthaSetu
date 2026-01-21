"""
Cloudinary Configuration

Setup for cloud-based file storage
"""
import cloudinary
import cloudinary.uploader
import cloudinary.api
from app.core.config import settings

# Configure Cloudinary
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True
)

# Verify configuration on startup
def verify_cloudinary_config():
    """Verify Cloudinary credentials are set"""
    if not all([
        settings.CLOUDINARY_CLOUD_NAME,
        settings.CLOUDINARY_API_KEY,
        settings.CLOUDINARY_API_SECRET
    ]):
        raise ValueError(
            "Cloudinary credentials not configured. "
            "Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in .env"
        )
    
    return True


# Export cloudinary modules
__all__ = ['cloudinary', 'verify_cloudinary_config']

"""
File Upload Utilities for Cloudinary

Handles image and document uploads to Cloudinary
"""
from fastapi import UploadFile, HTTPException, status
import cloudinary.uploader
from typing import Optional, Dict, Any
import os
from app.core.config import settings
from app.core.logger import logger


# File type validation
ALLOWED_IMAGE_EXTENSIONS = settings.ALLOWED_IMAGE_TYPES.split(',')
ALLOWED_DOCUMENT_EXTENSIONS = settings.ALLOWED_DOCUMENT_TYPES.split(',')
MAX_FILE_SIZE = settings.MAX_FILE_SIZE_MB * 1024 * 1024  # Convert MB to bytes


def validate_file(file: UploadFile, allowed_types: list, max_size: int = MAX_FILE_SIZE) -> None:
    """Validate file type and size"""
    # Check file extension
    file_ext = file.filename.split('.')[-1].lower() if file.filename else ''
    if file_ext not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid file type. Allowed types: {', '.join(allowed_types)}"
        )
    
    # Check file size (if available)
    if file.size and file.size > max_size:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File too large. Maximum size: {settings.MAX_FILE_SIZE_MB}MB"
        )


async def upload_profile_picture(
    file: UploadFile,
    user_id: str,
    folder: str = "swastha-setu/profiles"
) -> Dict[str, Any]:
    """
    Upload profile picture to Cloudinary
    
    Args:
        file: Upload file object
        user_id: User ID for naming
        folder: Cloudinary folder path
        
    Returns:
        Dict with url, public_id, and metadata
    """
    # Validate file
    validate_file(file, ALLOWED_IMAGE_EXTENSIONS)
    
    try:
        # Upload to Cloudinary with transformations
        result = cloudinary.uploader.upload(
            file.file,
            folder=folder,
            public_id=f"user_{user_id}",
            overwrite=True,
            resource_type="image",
            transformation=[
                {"width": 500, "height": 500, "crop": "fill", "gravity": "face"},
                {"quality": "auto:good"},
                {"fetch_format": "auto"}
            ]
        )
        
        logger.info(f"Profile picture uploaded for user {user_id}: {result['public_id']}")
        
        return {
            "url": result["secure_url"],
            "public_id": result["public_id"],
            "width": result.get("width"),
            "height": result.get("height"),
            "format": result.get("format"),
            "resource_type": result.get("resource_type")
        }
        
    except Exception as e:
        logger.error(f"Failed to upload profile picture: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Upload failed: {str(e)}"
        )


async def upload_medical_document(
    file: UploadFile,
    patient_id: str,
    document_type: str = "general",
    folder: str = "swastha-setu/documents"
) -> Dict[str, Any]:
    """
    Upload medical document to Cloudinary
    
    Args:
        file: Upload file object
        patient_id: Patient ID for organization
        document_type: Type of document (lab_report, prescription, scan, etc.)
        folder: Cloudinary folder path
        
    Returns:
        Dict with url, public_id, and metadata
    """
    # Validate file
    validate_file(file, ALLOWED_DOCUMENT_EXTENSIONS)
    
    try:
        # Determine resource type based on file extension
        file_ext = file.filename.split('.')[-1].lower()
        resource_type = "image" if file_ext in ['jpg', 'jpeg', 'png', 'webp'] else "raw"
        
        # Generate unique filename
        timestamp = cloudinary.utils.now()
        filename = f"{document_type}_{timestamp}"
        
        # Upload to Cloudinary
        result = cloudinary.uploader.upload(
            file.file,
            folder=f"{folder}/{patient_id}",
            public_id=filename,
            resource_type=resource_type,
            use_filename=True,
            unique_filename=True
        )
        
        logger.info(f"Medical document uploaded for patient {patient_id}: {result['public_id']}")
        
        return {
            "url": result["secure_url"],
            "public_id": result["public_id"],
            "original_filename": file.filename,
            "document_type": document_type,
            "format": result.get("format"),
            "resource_type": result.get("resource_type"),
            "bytes": result.get("bytes"),
            "created_at": result.get("created_at")
        }
        
    except Exception as e:
        logger.error(f"Failed to upload medical document: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Upload failed: {str(e)}"
        )


async def delete_file(public_id: str, resource_type: str = "image") -> bool:
    """
    Delete file from Cloudinary
    
    Args:
        public_id: Cloudinary public ID
        resource_type: Type of resource (image or raw)
        
    Returns:
        True if deleted successfully
    """
    try:
        result = cloudinary.uploader.destroy(public_id, resource_type=resource_type)
        
        if result.get("result") == "ok":
            logger.info(f"File deleted from Cloudinary: {public_id}")
            return True
        else:
            logger.warning(f"File deletion failed: {result}")
            return False
            
    except Exception as e:
        logger.error(f"Failed to delete file from Cloudinary: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Delete failed: {str(e)}"
        )


def get_file_url(public_id: str, transformation: Optional[list] = None) -> str:
    """
    Get Cloudinary URL for a file with optional transformations
    
    Args:
        public_id: Cloudinary public ID
        transformation: Optional list of transformations
        
    Returns:
        Secure URL for the file
    """
    try:
        url = cloudinary.CloudinaryImage(public_id).build_url(
            secure=True,
            transformation=transformation
        )
        return url
    except Exception as e:
        logger.error(f"Failed to generate file URL: {e}")
        return ""

"""
File Upload Router

Endpoints for uploading profile pictures and medical documents
"""
from fastapi import APIRouter, Depends, UploadFile, File, HTTPException, status
from typing import List, Optional
from datetime import datetime
from bson import ObjectId

from app.models.user import UserResponse
from app.core.deps import get_current_user
from app.core.database import get_database
from app.utils.file_upload import upload_profile_picture, upload_medical_document, delete_file
from app.core.logger import logger
from pydantic import BaseModel

router = APIRouter(prefix="/upload", tags=["upload"])


class DocumentResponse(BaseModel):
    """Response model for document metadata"""
    id: str
    url: str
    public_id: str
    original_filename: str
    document_type: str
    uploaded_at: datetime
    uploaded_by: str


class ProfilePictureResponse(BaseModel):
    """Response model for profile picture upload"""
    url: str
    public_id: str
    message: str


@router.post(
    "/profile-picture",
    response_model=ProfilePictureResponse,
    summary="Upload profile picture",
    description="Upload or update user profile picture"
)
async def upload_profile_pic(
    file: UploadFile = File(..., description="Image file (JPG, PNG, WebP)"),
    current_user: UserResponse = Depends(get_current_user)
):
    """Upload profile picture"""
    try:
        # Upload to Cloudinary
        upload_result = await upload_profile_picture(file, current_user.id)
        
        # Update user profile in database
        db = await get_database()
        await db.users.update_one(
            {"_id": ObjectId(current_user.id)},
            {
                "$set": {
                    "profile_picture_url": upload_result["url"],
                    "profile_picture_public_id": upload_result["public_id"],
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        logger.info(f"Profile picture updated for user {current_user.id}")
        
        return ProfilePictureResponse(
            url=upload_result["url"],
            public_id=upload_result["public_id"],
            message="Profile picture uploaded successfully"
        )
        
    except Exception as e:
        logger.error(f"Profile picture upload failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )


@router.post(
    "/medical-document",
    response_model=DocumentResponse,
    summary="Upload medical document",
    description="Upload medical documents (lab reports, prescriptions, scans)"
)
async def upload_document(
    file: UploadFile = File(..., description="Document file (PDF, JPG, PNG)"),
    document_type: str = "general",
    current_user: UserResponse = Depends(get_current_user)
):
    """Upload medical document"""
    # Only patients can upload their own documents
    # Doctors can upload for their patients (future enhancement)
    
    try:
        # Upload to Cloudinary
        upload_result = await upload_medical_document(
            file,
            current_user.id,
            document_type
        )
        
        # Save document metadata to database
        db = await get_database()
        document_data = {
            "user_id": current_user.id,
            "url": upload_result["url"],
            "public_id": upload_result["public_id"],
            "original_filename": upload_result["original_filename"],
            "document_type": document_type,
            "format": upload_result["format"],
            "resource_type": upload_result["resource_type"],
            "bytes": upload_result.get("bytes"),
            "uploaded_at": datetime.utcnow(),
            "uploaded_by": current_user.id
        }
        
        result = await db.medical_documents.insert_one(document_data)
        document_data["id"] = str(result.inserted_id)
        
        logger.info(f"Medical document uploaded: {document_data['id']}")
        
        return DocumentResponse(**document_data)
        
    except Exception as e:
        logger.error(f"Document upload failed: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=str(e)
        )


@router.get(
    "/documents/{patient_id}",
    response_model=List[DocumentResponse],
    summary="Get patient documents",
    description="Retrieve all medical documents for a patient"
)
async def get_patient_documents(
    patient_id: str,
    current_user: UserResponse = Depends(get_current_user)
):
    """Get all documents for a patient"""
    # Allow access to own documents or if user is their doctor
    if current_user.id != patient_id and current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to view these documents"
        )
    
    db = await get_database()
    
    documents = await db.medical_documents.find({
        "user_id": patient_id
    }).sort("uploaded_at", -1).to_list(length=None)
    
    for doc in documents:
        doc["id"] = str(doc["_id"])
    
    return [DocumentResponse(**doc) for doc in documents]


@router.delete(
    "/document/{document_id}",
    summary="Delete document",
    description="Delete a medical document"
)
async def delete_document(
    document_id: str,
    current_user: UserResponse = Depends(get_current_user)
):
    """Delete a medical document"""
    db = await get_database()
    
    # Get document
    document = await db.medical_documents.find_one({"_id": ObjectId(document_id)})
    if not document:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found"
        )
    
    # Check ownership
    if document["user_id"] != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Not authorized to delete this document"
        )
    
    # Delete from Cloudinary
    try:
        await delete_file(
            document["public_id"],
            document.get("resource_type", "image")
        )
    except Exception as e:
        logger.warning(f"Failed to delete file from Cloudinary: {e}")
    
    # Delete from database
    await db.medical_documents.delete_one({"_id": ObjectId(document_id)})
    
    logger.info(f"Document deleted: {document_id}")
    
    return {"status": "success", "message": "Document deleted successfully"}


@router.get(
    "/documents",
    response_model=List[DocumentResponse],
    summary="Get my documents",
    description="Get all documents for current user"
)
async def get_my_documents(current_user: UserResponse = Depends(get_current_user)):
    """Get current user's documents"""
    return await get_patient_documents(current_user.id, current_user)

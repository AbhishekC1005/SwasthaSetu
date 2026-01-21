"""
Tests for consultation endpoints.
"""
import pytest
from httpx import AsyncClient
from bson import ObjectId

class TestConsultationEndpoints:
    """Test suite for consultation request endpoints."""
    
    @pytest.mark.asyncio
    async def test_create_consultation_request_success(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test patient can send consultation request to doctor."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        response = await test_client.post(
            "/consultation/request",
            headers=patient_token["headers"],
            json={
                "doctor_id": doctor_id,
                "patient_message": "I need help with my health condition"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["doctor_id"] == doctor_id
        assert data["patient_id"] == str(patient_token["user"]["_id"])
        assert data["status"] == "pending"
    
    @pytest.mark.asyncio
    async def test_create_consultation_duplicate_pending(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test cannot create duplicate pending consultation request."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        # First request
        await test_client.post(
            "/consultation/request",
            headers=patient_token["headers"],
            json={"doctor_id": doctor_id}
        )
        
        # Second request - should fail
        response = await test_client.post(
            "/consultation/request",
            headers=patient_token["headers"],
            json={"doctor_id": doctor_id}
        )
        
        assert response.status_code == 400
        assert "already have a pending request" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_doctor_get_consultation_requests(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test doctor can view consultation requests."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        # Create a consultation request
        await test_client.post(
            "/consultation/request",
            headers=patient_token["headers"],
            json={"doctor_id": doctor_id, "patient_message": "Test message"}
        )
        
        # Doctor retrieves requests
        response = await test_client.get(
            "/consultation/requests",
            headers=doctor_token["headers"]
        )
        
        assert response.status_code == 200
        requests = response.json()
        assert len(requests) >= 1
        assert requests[0]["status"] == "pending"
        assert "patient" in requests[0]  # Should include patient details
    
    @pytest.mark.asyncio
    async def test_doctor_accept_consultation(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test doctor can accept consultation request."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        # Create request
        create_response = await test_client.post(
            "/consultation/request",
            headers=patient_token["headers"],
            json={"doctor_id": doctor_id}
        )
        request_id = create_response.json()["id"]
        
        # Accept request
        response = await test_client.put(
            f"/consultation/request/{request_id}/accept",
            headers=doctor_token["headers"]
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
        
        # Verify patient is assigned to doctor
        patient = await test_db.users.find_one({"_id": ObjectId(patient_token["user"]["_id"])})
        assert patient["doctor_id"] == doctor_id
    
    @pytest.mark.asyncio
    async def test_doctor_reject_consultation(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test doctor can reject consultation request."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        # Create request
        create_response = await test_client.post(
            "/consultation/request",
            headers=patient_token["headers"],
            json={"doctor_id": doctor_id}
        )
        request_id = create_response.json()["id"]
        
        # Reject request
        response = await test_client.put(
            f"/consultation/request/{request_id}/reject",
            headers=doctor_token["headers"]
        )
        
        assert response.status_code == 200
        
        # Verify status changed
        consultation = await test_db.consultation_requests.find_one({"_id": ObjectId(request_id)})
        assert consultation["status"] == "rejected"
    
    @pytest.mark.asyncio
    async def test_get_consultation_status(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test checking consultation status between patient and doctor."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        # No consultation yet
        response = await test_client.get(
            f"/consultation/status/{doctor_id}",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "none"
        assert response.json()["has_consultation"] == False
        
        # Create and accept consultation
        create_response = await test_client.post(
            "/consultation/request",
            headers=patient_token["headers"],
            json={"doctor_id": doctor_id}
        )
        request_id = create_response.json()["id"]
        
        await test_client.put(
            f"/consultation/request/{request_id}/accept",
            headers=doctor_token["headers"]
        )
        
        # Check status again
        response = await test_client.get(
            f"/consultation/status/{doctor_id}",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "accepted"
        assert response.json()["has_consultation"] == True

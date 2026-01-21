"""
Tests for patient endpoints.
"""
import pytest
from httpx import AsyncClient
from datetime import datetime

class TestPatientEndpoints:
    """Test suite for patient endpoints."""
    
    @pytest.mark.asyncio
    async def test_get_patient_overview(self, test_client: AsyncClient, patient_token, test_db):
        """Test patient can retrieve their dashboard overview."""
        response = await test_client.get(
            "/patient/overview",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "stats" in data
        assert "schedule" in data
        assert "insight" in data
    
    @pytest.mark.asyncio
    async def test_log_water(self, test_client: AsyncClient, patient_token, test_db):
        """Test patient can log water intake."""
        response = await test_client.post(
            "/patient/log-water?amount_ml=250",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
    
    @pytest.mark.asyncio
    async def test_toggle_meal_completed(self, test_client: AsyncClient, patient_token, test_db):
        """Test patient can mark meal as completed."""
        response = await test_client.post(
            "/patient/toggle-item",
            headers=patient_token["headers"],
            params={
                "item_type": "meal",
                "name": "Breakfast",
                "status": "completed",
                "calories": 350.0
            }
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
    
    @pytest.mark.asyncio
    async def test_update_patient_profile(self, test_client: AsyncClient, patient_token):
        """Test patient can update their profile."""
        response = await test_client.put(
            "/patient/profile",
            headers=patient_token["headers"],
            json={
                "age": 31,
                "weight": 72.5,
                "height": 176.0,
                "phone": "+1234567890"
            }
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "ok"
    
    @pytest.mark.asyncio
    async def test_get_patient_profile(self, test_client: AsyncClient, patient_token):
        """Test patient can retrieve their profile."""
        response = await test_client.get(
            "/patient/profile",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "test.patient@example.com"
        assert data["role"] == "patient"
    
    @pytest.mark.asyncio
    async def test_search_doctors(self, test_client: AsyncClient, patient_token, test_db):
        """Test patient can search for doctors."""
        # Add some test doctors
        await test_db.users.insert_many([
            {
                "email": "cardio@test.com",
                "full_name": "Dr. Cardio",
                "role": "doctor",
                "specialization": "Cardiology",
                "hashed_password": "hash"
            },
            {
                "email": "neuro@test.com",
                "full_name": "Dr. Neuro",
                "role": "doctor",
                "specialization": "Neurology",
                "hashed_password": "hash"
            }
        ])
        
        response = await test_client.get(
            "/patient/doctors/search?query=cardio",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        doctors = response.json()
        assert len(doctors) >= 1

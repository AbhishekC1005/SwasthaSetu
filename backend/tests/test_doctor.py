"""
Tests for doctor endpoints.
"""
import pytest
from httpx import AsyncClient
from bson import ObjectId

class TestDoctorEndpoints:
    """Test suite for doctor endpoints."""
    
    @pytest.mark.asyncio
    async def test_add_patient_success(self, test_client: AsyncClient, doctor_token, test_db):
        """Test doctor can add a new patient."""
        response = await test_client.post(
            "/doctor/patients",
            headers=doctor_token["headers"],
            json={
                "email": "patient1@example.com",
                "password": "PatientPass123",
                "full_name": "Patient One",
                "role": "patient",
                "age": 35,
                "gender": "Male"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "patient1@example.com"
        assert data["doctor_id"] == str(doctor_token["user"]["_id"])
    
    @pytest.mark.asyncio
    async def test_add_patient_unauthorized(self, test_client: AsyncClient, patient_token):
        """Test patient cannot add another patient."""
        response = await test_client.post(
            "/doctor/patients",
            headers=patient_token["headers"],
            json={
                "email": "unauthorized@example.com",
                "password": "Pass123",
                "full_name": "Test",
                "role": "patient"
            }
        )
        
        assert response.status_code == 403
    
    @pytest.mark.asyncio
    async def test_get_patients_list(self, test_client: AsyncClient, doctor_token, test_db):
        """Test doctor can retrieve their patients list."""
        # Add some patients first
        doctor_id = str(doctor_token["user"]["_id"])
        await test_db.users.insert_many([
            {
                "email": "p1@test.com",
                "full_name": "Patient 1",
                "role": "patient",
                "doctor_id": doctor_id,
                "hashed_password": "hash"
            },
            {
                "email": "p2@test.com",
                "full_name": "Patient 2",
                "role": "patient",
                "doctor_id": doctor_id,
                "hashed_password": "hash"
            }
        ])
        
        response = await test_client.get(
            "/doctor/patients",
            headers=doctor_token["headers"]
        )
        
        assert response.status_code == 200
        patients = response.json()
        assert len(patients) == 2
    
    @pytest.mark.asyncio
    async def test_get_dashboard_stats(self, test_client: AsyncClient, doctor_token, test_db):
        """Test doctor dashboard statistics."""
        doctor_id = str(doctor_token["user"]["_id"])
        await test_db.users.insert_many([
            {
                "email": "male@test.com",
                "full_name": "Male Patient",
                "role": "patient",
                "gender": "Male",
                "doctor_id": doctor_id,
                "hashed_password": "hash"
            },
            {
                "email": "female@test.com",
                "full_name": "Female Patient",
                "role": "patient",
                "gender": "Female",
                "doctor_id": doctor_id,
                "hashed_password": "hash"
            }
        ])
        
        response = await test_client.get(
            "/doctor/stats",
            headers=doctor_token["headers"]
        )
        
        assert response.status_code == 200
        stats = response.json()
        assert stats["total_patients"] == 2
        assert stats["gender_distribution"]["male"] == 1
        assert stats["gender_distribution"]["female"] == 1
    
    @pytest.mark.asyncio
    async def test_update_doctor_profile(self, test_client: AsyncClient, doctor_token):
        """Test doctor can update their profile."""
        response = await test_client.put(
            "/doctor/profile",
            headers=doctor_token["headers"],
            json={
                "specialization": "Neurology",
                "experience_years": 15,
                "hospital_name": "City Hospital",
                "timings": "Mon-Fri: 9AM-5PM"
            }
        )
        
        assert response.status_code == 200
        assert response.json()["status"] == "ok"

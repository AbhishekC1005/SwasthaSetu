"""
Tests for authentication endpoints.
"""
import pytest
from httpx import AsyncClient

class TestAuthEndpoints:
    """Test suite for authentication endpoints."""
    
    @pytest.mark.asyncio
    async def test_register_doctor_success(self, test_client: AsyncClient, test_db):
        """Test successful doctor registration."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "newdoctor@example.com",
                "password": "SecurePass123",
                "full_name": "Dr. John Doe",
                "role": "doctor",
                "specialization": "General Medicine",
                "experience_years": 5
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "newdoctor@example.com"
        assert data["role"] == "doctor"
        assert "id" in data
        assert "hashed_password" not in data  # Password should not be returned
    
    @pytest.mark.asyncio
    async def test_register_patient_success(self, test_client: AsyncClient, test_db):
        """Test successful patient registration."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "newpatient@example.com",
                "password": "SecurePass123",
                "full_name": "Jane Smith",
                "role": "patient",
                "age": 28,
                "gender": "Female"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["email"] == "newpatient@example.com"
        assert data["role"] == "patient"
        assert data["age"] == 28
    
    @pytest.mark.asyncio
    async def test_register_duplicate_email(self, test_client: AsyncClient, test_db):
        """Test registration with already existing email."""
        # First registration
        await test_client.post(
            "/auth/register",
            json={
                "email": "duplicate@example.com",
                "password": "SecurePass123",
                "full_name": "First User",
                "role": "patient"
            }
        )
        
        # Second registration with same email
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "duplicate@example.com",
                "password": "DifferentPass123",
                "full_name": "Second User",
                "role": "doctor"
            }
        )
        
        assert response.status_code == 400
        assert "already registered" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_login_success(self, test_client: AsyncClient, doctor_token):
        """Test successful login."""
        response = await test_client.post(
            "/auth/token",
            data={
                "username": "test.doctor@example.com",
                "password": "testpass123"
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "access_token" in data
        assert data["token_type"] == "bearer"
    
    @pytest.mark.asyncio
    async def test_login_wrong_password(self, test_client: AsyncClient, doctor_token):
        """Test login with incorrect password."""
        response = await test_client.post(
            "/auth/token",
            data={
                "username": "test.doctor@example.com",
                "password": "wrongpassword"
            }
        )
        
        assert response.status_code == 401
        assert "Incorrect" in response.json()["detail"]
    
    @pytest.mark.asyncio
    async def test_login_nonexistent_user(self, test_client: AsyncClient, test_db):
        """Test login with non-existent email."""
        response = await test_client.post(
            "/auth/token",
            data={
                "username": "nonexistent@example.com",
                "password": "somepassword"
            }
        )
        
        assert response.status_code == 401
    
    @pytest.mark.asyncio
    async def test_register_invalid_email(self, test_client: AsyncClient, test_db):
        """Test registration with invalid email format."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "not-an-email",
                "password": "SecurePass123",
                "full_name": "Test User",
                "role": "patient"
            }
        )
        
        assert response.status_code == 422  # Validation error

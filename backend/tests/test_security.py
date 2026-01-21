"""
Tests for password validation and security features.
"""
import pytest
from httpx import AsyncClient


class TestPasswordValidation:
    """Test suite for password validation."""
    
    @pytest.mark.asyncio
    async def test_register_weak_password_too_short(self, test_client: AsyncClient, test_db):
        """Test registration fails with password too short."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "test@example.com",
                "password": "Short1",  # Only 6 chars
                "full_name": "Test User",
                "role": "patient"
            }
        )
        
        assert response.status_code == 400
        assert "at least 8 characters" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_register_weak_password_no_uppercase(self, test_client: AsyncClient, test_db):
        """Test registration fails without uppercase letter."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "test@example.com",
                "password": "lowercase123",
                "full_name": "Test User",
                "role": "patient"
            }
        )
        
        assert response.status_code == 400
        assert "uppercase" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_register_weak_password_no_lowercase(self, test_client: AsyncClient, test_db):
        """Test registration fails without lowercase letter."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "test@example.com",
                "password": "UPPERCASE123",
                "full_name": "Test User",
                "role": "patient"
            }
        )
        
        assert response.status_code == 400
        assert "lowercase" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_register_weak_password_no_number(self, test_client: AsyncClient, test_db):
        """Test registration fails without number."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "test@example.com",
                "password": "NoNumbers",
                "full_name": "Test User",
                "role": "patient"
            }
        )
        
        assert response.status_code == 400
        assert "number" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_register_strong_password_success(self, test_client: AsyncClient, test_db):
        """Test registration succeeds with strong password."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "strong@example.com",
                "password": "StrongPass123",
                "full_name": "Strong User",
                "role": "patient"
            }
        )
        
        assert response.status_code == 200
        assert response.json()["email"] == "strong@example.com"
    
    @pytest.mark.asyncio
    async def test_password_strength_check_weak(self, test_client: AsyncClient):
        """Test password strength checking endpoint - weak password."""
        response = await test_client.post(
            "/auth/check-password",
            json={"password": "weak"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["is_valid"] == False
        assert data["error"] is not None
        assert data["strength"]["score"] <= 1
    
    @pytest.mark.asyncio
    async def test_password_strength_check_strong(self, test_client: AsyncClient):
        """Test password strength checking endpoint - strong password."""
        response = await test_client.post(
            "/auth/check-password",
            json={"password": "VeryStrong123!"}
        )
        
        assert response.status_code == 200
        data = response.json()
        assert data["is_valid"] == True
        assert data["error"] is None
        assert data["strength"]["score"] >= 3


class TestInputSanitization:
    """Test suite for input sanitization."""
    
    @pytest.mark.asyncio
    async def test_register_sanitizes_name(self, test_client: AsyncClient, test_db):
        """Test that user names are sanitized (HTML escaped)."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "xss@example.com",
                "password": "SecurePass123",
                "full_name": "<script>alert('xss')</script>",
                "role": "patient"
            }
        )
        
        assert response.status_code == 200
        # Name should be HTML escaped
        assert "<script>" not in response.json()["full_name"]
        assert "&lt;script&gt;" in response.json()["full_name"]
    
    @pytest.mark.asyncio
    async def test_register_normalizes_email(self, test_client: AsyncClient, test_db):
        """Test that emails are normalized to lowercase."""
        response = await test_client.post(
            "/auth/register",
            json={
                "email": "UPPERCASE@EXAMPLE.COM",
                "password": "SecurePass123",
                "full_name": "Test User",
                "role": "patient"
            }
        )
        
        assert response.status_code == 200
        assert response.json()["email"] == "uppercase@example.com"

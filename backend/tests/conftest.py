"""
Pytest configuration and shared fixtures for testing.
"""
import pytest
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
from typing import AsyncGenerator
from app.core.config import settings
from app.core.database import get_database

# Test database name
TEST_DB_NAME = "swastha_setu_test"

@pytest.fixture(scope="session")
def event_loop():
    """Create an instance of the event loop for the entire test session."""
    loop = asyncio.get_event_loop_policy().new_event_loop()
    yield loop
    loop.close()

@pytest.fixture(scope="session")
async def test_db_client():
    """Create a test MongoDB client."""
    client = AsyncIOMotorClient(settings.MONGODB_URL)
    yield client
    client.close()

@pytest.fixture(scope="function")
async def test_db(test_db_client) -> AsyncGenerator:
    """
    Provide a clean test database for each test.
    Drops all collections after each test.
    """
    db = test_db_client[TEST_DB_NAME]
    
    # Yield the database for the test
    yield db
    
    # Cleanup: Drop all collections after the test
    collections = await db.list_collection_names()
    for collection in collections:
        await db[collection].drop()

@pytest.fixture
async def test_client(test_db):
    """
    Create a test HTTP client for API testing.
    """
    from httpx import AsyncClient, ASGITransport
    from app.main import app
    
    # Override database dependency to use test database
    async def override_get_database():
        return test_db
    
    app.dependency_overrides[get_database] = override_get_database
    
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        yield client
    
    app.dependency_overrides.clear()

@pytest.fixture
async def doctor_token(test_db, test_client):
    """
    Create a test doctor user and return authentication token.
    """
    from app.core.security import get_password_hash
    
    # Create test doctor
    doctor_data = {
        "email": "test.doctor@example.com",
        "full_name": "Test Doctor",
        "role": "doctor",
        "hashed_password": get_password_hash("testpass123"),
        "specialization": "Cardiology",
        "experience_years": 10
    }
    result = await test_db.users.insert_one(doctor_data)
    doctor_data["_id"] = result.inserted_id
    
    # Login to get token
    response = await test_client.post(
        "/auth/token",
        data={"username": "test.doctor@example.com", "password": "testpass123"}
    )
    token = response.json()["access_token"]
    
    return {
        "token": token,
        "headers": {"Authorization": f"Bearer {token}"},
        "user": doctor_data
    }

@pytest.fixture
async def patient_token(test_db, test_client):
    """
    Create a test patient user and return authentication token.
    """
    from app.core.security import get_password_hash
    
    # Create test patient
    patient_data = {
        "email": "test.patient@example.com",
        "full_name": "Test Patient",
        "role": "patient",
        "hashed_password": get_password_hash("testpass123"),
        "age": 30,
        "gender": "Male",
        "height": 175.0,
        "weight": 70.0
    }
    result = await test_db.users.insert_one(patient_data)
    patient_data["_id"] = result.inserted_id
    
    # Login to get token
    response = await test_client.post(
        "/auth/token",
        data={"username": "test.patient@example.com", "password": "testpass123"}
    )
    token = response.json()["access_token"]
    
    return {
        "token": token,
        "headers": {"Authorization": f"Bearer {token}"},
        "user": patient_data
    }

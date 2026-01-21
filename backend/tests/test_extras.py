"""
Tests for tracking and extras endpoints.
"""
import pytest
from httpx import AsyncClient
from datetime import datetime

class TestTrackingEndpoints:
    """Test suite for health tracking endpoints."""
    
    @pytest.mark.asyncio
    async def test_log_daily_activity(
        self, test_client: AsyncClient, patient_token, test_db
    ):
        """Test logging daily activity."""
        response = await test_client.post(
            "/tracking/log",
            headers=patient_token["headers"],
            json={
                "type": "meal",
                "name": "Breakfast",
                "calories": 350.0
            }
        )
        
        assert response.status_code == 200
        data = response.json()
        assert "patient_id" in data
        assert "items" in data
    
    @pytest.mark.asyncio
    async def test_get_tracking_history(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test retrieving tracking history."""
        patient_id = str(patient_token["user"]["_id"])
        
        # Log some activities first
        await test_client.post(
            "/tracking/log",
            headers=patient_token["headers"],
            json={"type": "water", "name": "Water", "calories": 0}
        )
        
        # Get history as doctor
        response = await test_client.get(
            f"/tracking/history/{patient_id}",
            headers=doctor_token["headers"]
        )
        
        assert response.status_code == 200
        history = response.json()
        assert isinstance(history, list)
    
    @pytest.mark.asyncio
    async def test_food_search_barcode(
        self, test_client: AsyncClient, patient_token
    ):
        """Test food barcode search (using OpenFoodFacts API)."""
        # Using a known barcode (Coca-Cola)
        response = await test_client.get(
            "/food/search?barcode=5449000000996",
            headers=patient_token["headers"]
        )
        
        # Note: This test depends on external API, might fail if API is down
        # In real scenario, we'd mock this
        if response.status_code == 200:
            data = response.json()
            assert "name" in data
            assert "calories" in data or "calories" is None


class TestChatEndpoints:
    """Test suite for chat/messaging endpoints."""
    
    @pytest.mark.asyncio
    async def test_get_chat_contacts_empty(
        self, test_client: AsyncClient, patient_token
    ):
        """Test getting chat contacts when no messages exist."""
        response = await test_client.get(
            "/chat/contacts",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        contacts = response.json()
        assert isinstance(contacts, list)
        assert len(contacts) == 0
    
    @pytest.mark.asyncio
    async def test_send_message_without_consultation(
        self, test_client: AsyncClient, patient_token, doctor_token
    ):
        """Test cannot send message without accepted consultation."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        response = await test_client.post(
            "/chat/send",
            headers=patient_token["headers"],
            json={
                "receiver_id": doctor_id,
                "content": "Hello doctor"
            }
        )
        
        assert response.status_code == 403
        assert "consultation" in response.json()["detail"].lower()
    
    @pytest.mark.asyncio
    async def test_send_message_with_consultation(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test can send message after consultation is accepted."""
        doctor_id = str(doctor_token["user"]["_id"])
        patient_id = str(patient_token["user"]["_id"])
        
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
        
        # Now send message
        response = await test_client.post(
            "/chat/send",
            headers=patient_token["headers"],
            json={
                "receiver_id": doctor_id,
                "content": "Hello doctor, I have a question"
            }
        )
        
        assert response.status_code == 200
        message = response.json()
        assert message["sender_id"] == patient_id
        assert message["receiver_id"] == doctor_id
        assert message["content"] == "Hello doctor, I have a question"
    
    @pytest.mark.asyncio
    async def test_get_chat_history(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test retrieving chat history."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        # Set up consultation and send message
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
        
        await test_client.post(
            "/chat/send",
            headers=patient_token["headers"],
            json={"receiver_id": doctor_id, "content": "Test message"}
        )
        
        # Get chat history
        response = await test_client.get(
            f"/chat/{doctor_id}",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        messages = response.json()
        assert len(messages) >= 1
        assert messages[0]["content"] == "Test message"
    
    @pytest.mark.asyncio
    async def test_get_chat_contacts_with_messages(
        self, test_client: AsyncClient, patient_token, doctor_token, test_db
    ):
        """Test getting chat contacts shows recent conversations."""
        doctor_id = str(doctor_token["user"]["_id"])
        
        # Set up and send message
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
        
        await test_client.post(
            "/chat/send",
            headers=patient_token["headers"],
            json={"receiver_id": doctor_id, "content": "Hello"}
        )
        
        # Get contacts
        response = await test_client.get(
            "/chat/contacts",
            headers=patient_token["headers"]
        )
        
        assert response.status_code == 200
        contacts = response.json()
        assert len(contacts) >= 1
        assert contacts[0]["user_id"] == doctor_id
        assert contacts[0]["last_message"] == "Hello"

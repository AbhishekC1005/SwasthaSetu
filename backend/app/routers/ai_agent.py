"""
AI Agent Router - Doctor's AI Assistant
Uses OpenAI GPT-4o-mini for intelligent medical assistant
"""
from fastapi import APIRouter, Depends, HTTPException
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.core.database import get_database
from app.models.user import UserResponse, UserRole
from app.core.deps import get_current_user
from app.core.config import settings
from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime
from bson import ObjectId
import json

router = APIRouter(prefix="/ai", tags=["ai"])


class AgentQuery(BaseModel):
    message: str
    session_id: Optional[str] = "default"


class AgentResponse(BaseModel):
    response: str
    action: Optional[str] = None
    action_data: Optional[dict] = None


async def get_patient_context(db, doctor_id: str) -> str:
    """Get summary of all patients for context"""
    patients = await db.users.find(
        {"doctor_id": doctor_id, "role": "patient"},
        {"_id": 1, "full_name": 1, "email": 1, "age": 1, "gender": 1,
         "medical_condition": 1, "medical_history": 1, "height": 1, "weight": 1}
    ).to_list(length=100)

    if not patients:
        return "No patients assigned to you yet."

    summaries = []
    for p in patients:
        pid = str(p["_id"])
        name = p.get("full_name", "Unknown")
        age = p.get("age", "N/A")
        gender = p.get("gender", "N/A")
        condition = p.get("medical_condition", "None")
        history = p.get("medical_history", "None")
        summaries.append(
            f"- Patient: {name} (ID: {pid}), Age: {age}, Gender: {gender}, "
            f"Condition: {condition}, History: {history}"
        )
    return "\n".join(summaries)


async def get_patient_detail_context(db, patient_id: str) -> str:
    """Get detailed info about a specific patient"""
    try:
        patient = await db.users.find_one({"_id": ObjectId(patient_id)})
    except Exception:
        return "Invalid patient ID format."

    if not patient:
        return "Patient not found."

    diet_plan = await db.diet_plans.find_one({"patient_id": patient_id})
    med_plan = await db.medicine_plans.find_one({"patient_id": patient_id})

    today = datetime.utcnow().strftime("%Y-%m-%d")
    daily_log = await db.daily_logs.find_one({"patient_id": patient_id, "date": today})

    info = f"""Patient: {patient.get('full_name', 'Unknown')}
Email: {patient.get('email', 'N/A')}
Age: {patient.get('age', 'N/A')}, Gender: {patient.get('gender', 'N/A')}
Height: {patient.get('height', 'N/A')} cm, Weight: {patient.get('weight', 'N/A')} kg
Medical Condition: {patient.get('medical_condition', 'None')}
Medical History: {patient.get('medical_history', 'None')}
"""
    if diet_plan:
        meals = diet_plan.get("meals", [])
        diet_str = "\nDiet Plan:\n"
        for m in meals:
            items = ", ".join([f"{i['name']} ({i.get('quantity', '')})" for i in m.get("items", [])])
            diet_str += f"  {m.get('time', 'Meal')}: {items}\n"
        info += diet_str

    if med_plan:
        meds = med_plan.get("medicines", [])
        med_str = "\nMedicine Plan:\n"
        for m in meds:
            med_str += f"  {m.get('name', 'Unknown')} - {m.get('dosage', '')} ({m.get('frequency', '')})\n"
        info += med_str

    if daily_log:
        info += f"\nToday's Log: Water: {daily_log.get('water_ml', 0)}ml, "
        items = daily_log.get("items", [])
        completed = [i for i in items if i.get("status") == "completed"]
        info += f"Completed items: {len(completed)}/{len(items)}"

    return info


@router.post("/chat", response_model=AgentResponse)
async def ai_agent_chat(
    query: AgentQuery,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """AI Agent for doctors - can answer questions about patients and dashboard data"""
    if current_user.role != UserRole.DOCTOR:
        raise HTTPException(status_code=403, detail="Only doctors can use the AI assistant")

    if not settings.OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="OpenAI API key not configured")

    from openai import OpenAI
    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    patient_summary = await get_patient_context(db, current_user.id)

    # Check if user is asking about a specific patient
    message_lower = query.message.lower()
    specific_patient_context = ""

    # Try to find patient name in the message
    patients = await db.users.find(
        {"doctor_id": current_user.id, "role": "patient"},
        {"_id": 1, "full_name": 1}
    ).to_list(length=100)

    matched_patient = None
    for p in patients:
        name = p.get("full_name", "").lower()
        if name and name in message_lower:
            matched_patient = p
            specific_patient_context = await get_patient_detail_context(db, str(p["_id"]))
            break

    # Build system message
    system_msg = f"""You are SwasthaSetu AI, an intelligent medical assistant for Dr. {current_user.full_name}.
You have access to the doctor's patient data and can help with:
- Answering questions about patients (conditions, medications, diet plans)
- Providing medical insights and recommendations
- Helping navigate to patient dashboards
- General medical knowledge

IMPORTANT MEDICAL TERMS:
- BMI (Body Mass Index): weight(kg) / height(m)^2
- Hb1Ac: Glycated hemoglobin test for diabetes monitoring
- CBC: Complete Blood Count
- BP: Blood Pressure (systolic/diastolic mmHg)
- SpO2: Blood oxygen saturation level
- ECG/EKG: Electrocardiogram
- Rx: Prescription
- Dx: Diagnosis
- Tx: Treatment
- PRN: As needed
- QD: Once daily, BID: Twice daily, TID: Three times daily

Current patients summary:
{patient_summary}
"""
    if specific_patient_context:
        system_msg += f"\n\nDetailed info for the patient being asked about:\n{specific_patient_context}"

    messages = [
        {"role": "system", "content": system_msg},
        {"role": "user", "content": query.message}
    ]

    # Store conversation history
    await db.ai_conversations.update_one(
        {"doctor_id": current_user.id, "session_id": query.session_id},
        {"$push": {"messages": {"role": "user", "content": query.message, "timestamp": datetime.utcnow()}}},
        upsert=True
    )

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.7,
            max_tokens=1000
        )

        ai_response = response.choices[0].message.content

        # Detect navigation intent
        action = None
        action_data = None
        if matched_patient:
            patient_id = str(matched_patient["_id"])
            if any(word in message_lower for word in ["open", "show", "go to", "navigate", "dashboard", "view", "profile"]):
                action = "navigate_patient"
                action_data = {"patient_id": patient_id, "patient_name": matched_patient.get("full_name", "")}

        # Store AI response
        await db.ai_conversations.update_one(
            {"doctor_id": current_user.id, "session_id": query.session_id},
            {"$push": {"messages": {"role": "assistant", "content": ai_response, "timestamp": datetime.utcnow()}}}
        )

        return AgentResponse(response=ai_response, action=action, action_data=action_data)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI processing failed: {str(e)}")


@router.post("/patient-chat", response_model=AgentResponse)
async def patient_ai_chat(
    query: AgentQuery,
    current_user: UserResponse = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """AI Chat for patients - medical knowledge and health guidance"""
    if not settings.OPENAI_API_KEY:
        raise HTTPException(status_code=500, detail="OpenAI API key not configured")

    from openai import OpenAI
    client = OpenAI(api_key=settings.OPENAI_API_KEY)

    # Get patient's own data for context
    patient_data = await db.users.find_one({"_id": ObjectId(current_user.id)})
    diet_plan = await db.diet_plans.find_one({"patient_id": current_user.id})
    med_plan = await db.medicine_plans.find_one({"patient_id": current_user.id})

    patient_context = f"""Patient: {current_user.full_name}
Age: {patient_data.get('age', 'N/A') if patient_data else 'N/A'}
Gender: {patient_data.get('gender', 'N/A') if patient_data else 'N/A'}
Condition: {patient_data.get('medical_condition', 'None') if patient_data else 'None'}
"""
    if diet_plan:
        patient_context += f"Has diet plan with {len(diet_plan.get('meals', []))} meals\n"
    if med_plan:
        patient_context += f"Has {len(med_plan.get('medicines', []))} prescribed medications\n"

    system_msg = f"""You are SwasthaSetu Health Assistant, a friendly and knowledgeable medical AI helping patients understand their health.

You can help with:
- Explaining medical terms in simple language
- Answering health-related questions
- Providing general wellness tips
- Explaining medications and their purposes
- Understanding lab reports and medical conditions

IMPORTANT: Always recommend consulting their doctor for specific medical decisions. You provide information, not diagnosis.

COMMON MEDICAL TERMS TO EXPLAIN:
- Hypertension: High blood pressure (above 140/90 mmHg)
- Hypoglycemia: Low blood sugar (below 70 mg/dL) 
- Tachycardia: Fast heart rate (above 100 BPM at rest)
- Bradycardia: Slow heart rate (below 60 BPM)
- Edema: Swelling caused by fluid retention
- Anemia: Low red blood cell count
- Dyspnea: Difficulty breathing
- Prognosis: Expected course/outcome of a condition

Patient context:
{patient_context}
"""

    messages = [
        {"role": "system", "content": system_msg},
        {"role": "user", "content": query.message}
    ]

    await db.ai_conversations.update_one(
        {"patient_id": current_user.id, "session_id": query.session_id},
        {"$push": {"messages": {"role": "user", "content": query.message, "timestamp": datetime.utcnow()}}},
        upsert=True
    )

    try:
        response = client.chat.completions.create(
            model="gpt-4o-mini",
            messages=messages,
            temperature=0.7,
            max_tokens=800
        )

        ai_response = response.choices[0].message.content

        await db.ai_conversations.update_one(
            {"patient_id": current_user.id, "session_id": query.session_id},
            {"$push": {"messages": {"role": "assistant", "content": ai_response, "timestamp": datetime.utcnow()}}}
        )

        return AgentResponse(response=ai_response)

    except Exception as e:
        raise HTTPException(status_code=500, detail=f"AI processing failed: {str(e)}")

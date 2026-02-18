
from contextlib import asynccontextmanager
import sys
import os
import time
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.util import get_remote_address
from slowapi.errors import RateLimitExceeded
import socketio

from app.core.config import settings
from app.core.database import db
from app.core.logger import logger
from app.core import cloudinary_config  # Initialize Cloudinary
from app.routers import auth, plans, doctor, tracking, extras, patient, consultation, password_check, appointments, upload, ai_agent, chat
from app.websocket import sio
from app.websocket import events  # Import to register event handlers

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Startup
    logger.info("🚀 Starting Swastha Setu API...")
    try:
        db.connect()
        logger.success("✓ Connected to MongoDB successfully")
    except Exception as e:
        logger.error(f"✗ Failed to connect to MongoDB: {e}")
        raise
    
    yield
    
    # Shutdown
    logger.info("👋 Shutting down Swastha Setu API...")
    db.disconnect()
    logger.success("✓ Disconnected from MongoDB")

# Initialize rate limiter
limiter = Limiter(key_func=get_remote_address, default_limits=["100/minute"])

app = FastAPI(
    title="Swastha Setu API",
    description="""
    ## Healthcare Management Platform API
    
    Swastha Setu (Health Bridge) connects doctors and patients for comprehensive healthcare management.
    
    ### Features
    * 🔐 **Authentication**: Secure JWT-based authentication
    * 👨‍⚕️ **Doctor Portal**: Patient management, care plans, consultations
    * 🏥 **Patient Portal**: Health tracking, appointments, doctor search
    * 💬 **Messaging**: Secure doctor-patient communication
    * 📊 **Tracking**: Daily health metrics and insights
    * 🍽️ **Nutrition**: Diet plans and food database integration
    """,
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_tags=[
        {"name": "auth", "description": "Authentication and user management"},
        {"name": "doctor", "description": "Doctor operations and patient management"},
        {"name": "patient", "description": "Patient dashboard and health tracking"},
        {"name": "consultation", "description": "Consultation requests and management"},
        {"name": "plans", "description": "Diet and medicine plans"},
        {"name": "tracking", "description": "Health metrics tracking"},
        {"name": "extras", "description": "Chat, recipes, and additional features"},
    ]
)

# Attach limiter to app state
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# Logging middleware - track all requests
@app.middleware("http")
async def logging_middleware(request: Request, call_next):
    start_time = time.time()
    
    # Log incoming request
    logger.info(
        f"➤ {request.method} {request.url.path} | "
        f"Origin: {request.headers.get('origin', 'N/A')} | "
        f"IP: {request.client.host if request.client else 'unknown'}"
    )
    
    try:
        response = await call_next(request)
        process_time = (time.time() - start_time) * 1000
        
        # Log response
        log_level = "success" if response.status_code < 400 else "warning" if response.status_code < 500 else "error"
        getattr(logger, log_level)(
            f"✓ {request.method} {request.url.path} | "
            f"Status: {response.status_code} | "
            f"Time: {process_time:.2f}ms"
        )
        
        # Add performance header
        response.headers["X-Process-Time"] = str(process_time)
        return response
        
    except Exception as e:
        process_time = (time.time() - start_time) * 1000
        logger.error(
            f"✗ {request.method} {request.url.path} | "
            f"Error: {str(e)} | "
            f"Time: {process_time:.2f}ms",
            exc_info=True
        )
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"detail": "Internal server error"}
        )

# CORS middleware
logger.info(f"🌐 Configuring CORS for origins: {settings.CORS_ORIGINS}")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(password_check.router, tags=["auth"])  # Password validation
app.include_router(plans.router, prefix="/plans", tags=["plans"])
app.include_router(doctor.router, prefix="/doctor", tags=["doctor"])
app.include_router(patient.router, prefix="/patient", tags=["patient"])
app.include_router(tracking.router, tags=["tracking"])
app.include_router(extras.router, tags=["extras"])
app.include_router(consultation.router, tags=["consultation"])
app.include_router(appointments.router, tags=["appointments"])
app.include_router(upload.router, tags=["upload"])
app.include_router(ai_agent.router, tags=["ai"])
app.include_router(chat.router, tags=["chat"])


@app.get("/", tags=["health"])
def read_root():
    """
    Health check endpoint.
    
    Returns API status and version information.
    """
    logger.debug("Health check endpoint called")
    return {
        "message": "Welcome to Swastha Setu API",
        "version": "1.0.0",
        "status": "healthy",
        "docs": "/docs",
        "redoc": "/redoc"
    }

@app.get("/health", tags=["health"])
def health_check():
    """
    Detailed health check with database connectivity.
    """
    return {
        "status": "healthy",
        "database": "connected" if db.db else "disconnected"
    }

if __name__ == "__main__":
    import uvicorn
    logger.info("🚀 Starting Uvicorn with Socket.IO...")
    # Create Socket.IO ASGI application
    socket_app = socketio.ASGIApp(sio, app)
    uvicorn.run(socket_app, host="0.0.0.0", port=8000, reload=False)  # reload=False for Socket.IO compatibility

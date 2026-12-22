from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.wardrobes import router as wardrobe_router
from app.api.clothes import router as clothing_router

app = FastAPI(
    title="MyWardrobe API",
    description="API for managing independent wardrobes and clothing.",
    version="1.0.0"
)

# Frontend connection
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routes
app.include_router(wardrobe_router)
app.include_router(clothing_router)


@app.get("/")
def root():
    return {
        "message": "Welcome to MyWardrobe API!"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy"
    }
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import client, DB_NAME
from auth import router as auth_router
from tasks import router as tasks_router
from ai import router as ai_router
from careerpilot import router as careerpilot_router

app = FastAPI(title="NexaAI API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(tasks_router)
app.include_router(ai_router)
app.include_router(careerpilot_router)

@app.get("/")
def root():
    return {"message": "Welcome to NexaAI API"}

@app.get("/health")
def health_check():
    return {"status": "ok"}

@app.get("/health/db")
async def db_health_check():
    try:
        await client.admin.command("ping")
        return {"status": "ok", "database": DB_NAME}
    except Exception as e:
        return {"status": "error", "detail": str(e)}
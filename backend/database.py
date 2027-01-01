import os
from dotenv import load_dotenv
from motor.motor_asyncio import AsyncIOMotorClient

load_dotenv()

MONGODB_URL = os.getenv("MONGODB_URL", "mongodb://localhost:27017")
DB_NAME = os.getenv("DB_NAME", "nexaai")

client = AsyncIOMotorClient(MONGODB_URL)
db = client[DB_NAME]

users_collection = db["users"]
tasks_collection = db["tasks"]
chats_collection = db["chats"]
pdfs_collection = db["pdfs"]
chunks_collection = db["pdf_chunks"]
career_profiles_collection = db["career_profiles"]
resume_reports_collection = db["resume_reports"]
mock_interviews_collection = db["mock_interviews"]
prep_logs_collection = db["careerpilot_prep_logs"]
roadmaps_collection = db["careerpilot_roadmaps"]
from datetime import datetime, timezone
from typing import Optional
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from database import tasks_collection
from auth import get_current_user

router = APIRouter(prefix="/tasks", tags=["Tasks"])


# --- Schemas ---
class TaskCreate(BaseModel):
    title: str
    description: Optional[str] = ""
    priority: Optional[str] = "medium"  # low, medium, high


class TaskUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    priority: Optional[str] = None
    completed: Optional[bool] = None


def serialize_task(task: dict) -> dict:
    return {
        "id": str(task["_id"]),
        "title": task["title"],
        "description": task.get("description", ""),
        "priority": task.get("priority", "medium"),
        "completed": task.get("completed", False),
        "created_at": task["created_at"].isoformat(),
    }


# --- Routes ---
@router.post("/", status_code=201)
async def create_task(task: TaskCreate, current_user: dict = Depends(get_current_user)):
    new_task = {
        "user_id": current_user["id"],
        "title": task.title,
        "description": task.description,
        "priority": task.priority,
        "completed": False,
        "created_at": datetime.now(timezone.utc),
    }
    result = await tasks_collection.insert_one(new_task)
    new_task["_id"] = result.inserted_id
    return serialize_task(new_task)


@router.get("/")
async def get_tasks(current_user: dict = Depends(get_current_user)):
    cursor = tasks_collection.find({"user_id": current_user["id"]}).sort("created_at", -1)
    tasks = await cursor.to_list(length=100)
    return [serialize_task(t) for t in tasks]


@router.put("/{task_id}")
async def update_task(task_id: str, task: TaskUpdate, current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID")

    update_data = {k: v for k, v in task.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    result = await tasks_collection.update_one(
        {"_id": ObjectId(task_id), "user_id": current_user["id"]},
        {"$set": update_data},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")

    updated = await tasks_collection.find_one({"_id": ObjectId(task_id)})
    return serialize_task(updated)


@router.delete("/{task_id}")
async def delete_task(task_id: str, current_user: dict = Depends(get_current_user)):
    if not ObjectId.is_valid(task_id):
        raise HTTPException(status_code=400, detail="Invalid task ID")

    result = await tasks_collection.delete_one(
        {"_id": ObjectId(task_id), "user_id": current_user["id"]}
    )
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Task not found")
    return {"message": "Task deleted successfully"}
import datetime
from typing import Literal, Optional, Any
from pydantic import BaseModel, Field

# Requirements input
class RequirementInput(BaseModel):
    description: str = Field(min_length=20)
    expected_users: int = Field(default=10_000, ge=1, le=100_000_000)
    availability: Literal["Standard", "High", "Mission critical"] = "High"
    monthly_budget: int = Field(default=500, ge=50, le=1_000_000)
    region: str = "us-east-1"
    compliance: list[str] = Field(default_factory=list)
    preferred_stack: str = "React + FastAPI"
    database_preference: Literal["RDS", "Aurora", "DynamoDB"] = "Aurora"

# Auth schemas
class UserRegister(BaseModel):
    name: str = Field(min_length=2, max_length=50)
    email: str = Field(pattern=r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")
    password: str = Field(min_length=6, max_length=100)

class UserLogin(BaseModel):
    email: str
    password: str

class UserResponse(BaseModel):
    id: str
    name: str
    email: str
    role: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

# Project schemas
class ProjectCreate(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=240)

class ProjectResponse(BaseModel):
    id: str
    name: str
    description: str
    status: str
    created_at: datetime.datetime
    updated_at: datetime.datetime
    design: Optional[Any] = None

    class Config:
        from_attributes = True

# Analysis schema
class AnalysisResult(BaseModel):
    summary: str
    readiness_score: int
    detected_features: list[str]
    priorities: list[str]
    constraints: list[str]
    questions: list[str]

# Refinement chat schemas
class ChatMessage(BaseModel):
    role: Literal["user", "assistant"]
    content: str

class ChatInput(BaseModel):
    message: str
    history: list[ChatMessage] = Field(default_factory=list)

class AuditLogResponse(BaseModel):
    id: str
    action: str
    project_name: str
    details: Optional[str] = None
    icon: str
    created_at: datetime.datetime

    class Config:
        from_attributes = True

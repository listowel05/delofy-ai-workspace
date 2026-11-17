from pydantic import BaseModel, EmailStr
from datetime import datetime
from typing import List, Optional

class UserCreate(BaseModel):
    email: EmailStr
    password: str
    first_name: str
    last_name: Optional[str] = None

class UserResponse(BaseModel):
    id: int
    email: str
    first_name: str
    last_name: Optional[str]
    profile_photo_url: Optional[str] = None
    design_system_rules: Optional[str] = None
    preferred_currency: str
    daily_requests_used: int
    deepseek_fallbacks_used: int
    is_pro: bool
    class Config: from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str

class ProjectCreate(BaseModel):
    name: str
    description: Optional[str] = None

class ProjectUpdate(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    is_pinned: Optional[bool] = None
    is_archived: Optional[bool] = None

class ProjectResponse(BaseModel):
    id: int
    user_id: int
    name: str
    description: Optional[str] = None
    is_pinned: bool
    is_archived: bool
    created_at: datetime
    updated_at: datetime
    class Config: from_attributes = True

class MessageBase(BaseModel):
    role: str
    content: str

class MessageResponse(MessageBase):
    id: int
    conversation_id: int
    created_at: datetime
    class Config: from_attributes = True

class ConversationBase(BaseModel):
    title: str

class ConversationCreate(ConversationBase):
    pass

class ConversationUpdate(BaseModel):
    title: Optional[str] = None
    project_id: Optional[int] = None
    is_pinned: Optional[bool] = None
    is_archived: Optional[bool] = None
    is_unread: Optional[bool] = None
    remove_project: Optional[bool] = False 

class ConversationResponse(ConversationBase):
    id: int
    user_id: int
    project_id: Optional[int] = None
    is_pinned: bool
    is_archived: bool
    is_unread: bool
    created_at: datetime
    messages: List[MessageResponse] = []
    class Config: from_attributes = True

class ChatRequest(BaseModel):
    prompt: str
    model_name: str
    is_temp_chat: bool = False
    conversation_id: Optional[int] = None
    project_id: Optional[int] = None
    image_base64: Optional[str] = None
    mime_type: Optional[str] = None
    bypass_soft_pause: Optional[bool] = False 
    skill_name: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
    requests_remaining: int
    is_fallback_used: bool = False
    conversation_id: int
    system_action: str | None = None

class UploadResponse(BaseModel):
    filename: str
    extracted_text: str
    base64_data: Optional[str] = None
    mime_type: Optional[str] = None

class ExportRequest(BaseModel):
    content: str
    filename: str
    format: str

class PaymentInitRequest(BaseModel):
    currency: str

class PaymentInitResponse(BaseModel):
    checkout_url: str
    gateway_used: str
    amount: float
    currency: str
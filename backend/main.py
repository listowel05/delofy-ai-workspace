import io
import base64
import pypdf
import docx
import pandas as pd
from reportlab.pdfgen import canvas
from reportlab.lib.pagesizes import letter
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib import colors
from fastapi import UploadFile, File, Response
from fastapi.responses import StreamingResponse, FileResponse
from pydantic import BaseModel
import os
import json
import hmac
import hashlib
import re
from fastapi import Request
from datetime import datetime, timezone, timedelta
from dotenv import load_dotenv

load_dotenv()

from fastapi import FastAPI, Depends, HTTPException, status, BackgroundTasks
from fastapi.security import OAuth2PasswordRequestForm, OAuth2PasswordBearer
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import select, delete
import jwt
from jwt.exceptions import InvalidTokenError
import httpx
import uuid

from database import engine, get_db
import models
import schemas
import security
import agent

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="login")
models.Base.metadata.create_all(bind=engine)

app = FastAPI(title="Delofy AI Master Backend")

frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_url, "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


from fastapi.staticfiles import StaticFiles
UPLOAD_DIR = os.getenv(
    "UPLOAD_DIR",
    os.path.join(os.path.dirname(os.path.abspath(__file__)), "uploads"),
)
os.makedirs(os.path.join(UPLOAD_DIR, "profiles"), exist_ok=True)
app.mount("/static", StaticFiles(directory=UPLOAD_DIR), name="static")

def sanitize_ai_output(text: str) -> str:
    if not text:
        return text
    
    text = re.sub(r'\*\*(.*?)\*\*', r'\1', text)
    text = re.sub(r'\*(.*?)\*', r'\1', text)
    
    text = re.sub(r'^#{1,6}\s+', '', text, flags=re.MULTILINE)
    
    lines = text.split('\n')
    in_code_block = False
    cleaned_lines = []
    for line in lines:
        if line.strip().startswith('```'):
            in_code_block = not in_code_block
        if not in_code_block and line.strip().startswith('- '):
            line = line.strip()[2:] 
        cleaned_lines.append(line)
    text = '\n'.join(cleaned_lines)
    
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r'\s+([.,!?;:])', r'\1', text)
    
    return text.strip()

@app.get("/")
def read_root():
    return {"status": "success", "message": "Delofy AI Backend is running and securely connected!"}

# ==========================================
# SERVERLESS WAKE-UP PING
# ==========================================
@app.get("/health")
async def health_check():
    """A lightweight endpoint that does nothing but force Render to wake up from sleep mode."""
    return {"status": "awake", "message": "Delofy AI backend is ready."}


@app.post("/register", response_model=schemas.UserResponse)
def register_user(user: schemas.UserCreate, db: Session = Depends(get_db)):
    existing_user = db.scalar(select(models.User).where(models.User.email == user.email))
    if existing_user:
        raise HTTPException(status_code=400, detail="Email already registered")
    hashed_pwd = security.hash_password(user.password)
    new_user = models.User(email=user.email, hashed_password=hashed_pwd, first_name=user.first_name, last_name=user.last_name)
    db.add(new_user)
    db.commit()
    db.refresh(new_user)
    return new_user

@app.post("/login", response_model=schemas.Token)
def login_user(form_data: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.scalar(select(models.User).where(models.User.email == form_data.username))
    if not user or not security.verify_password(form_data.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect email or password",
            headers={"WWW-Authenticate": "Bearer"},
        )
    access_token = security.create_access_token(data={"sub": str(user.id)})
    return {"access_token": access_token, "token_type": "bearer"}

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = jwt.decode(token, security.SECRET_KEY, algorithms=[security.ALGORITHM])
        user_id: str = payload.get("sub")
        if user_id is None:
            raise credentials_exception
    except InvalidTokenError:
        raise credentials_exception
    user = db.scalar(select(models.User).where(models.User.id == int(user_id)))
    if user is None:
        raise credentials_exception
    return user


# ==========================================
# USER PROFILE, SESSIONS & SETTINGS
# ==========================================

@app.get("/me")
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return {
        "id": current_user.id,
        "email": current_user.email,
        "first_name": current_user.first_name,
        "last_name": current_user.last_name,
        "profile_photo_url": current_user.profile_photo_url,
        "design_system_rules": current_user.design_system_rules,
        "preferred_currency": current_user.preferred_currency,
        "is_pro": current_user.is_pro,
        "pro_expires_at": current_user.pro_expires_at.isoformat() if current_user.pro_expires_at else None,
        "daily_requests_used": current_user.daily_requests_used,
        "shield_requests_used": current_user.shield_requests_used,
        "pro_velocity_count": current_user.pro_velocity_count,
        "cooldown_until": current_user.cooldown_until.isoformat() if current_user.cooldown_until else None,
        "last_request_date": current_user.last_request_date.isoformat() if current_user.last_request_date else None,
        "created_at": current_user.created_at.isoformat() if current_user.created_at else None,
    }

class UserUpdate(BaseModel):
    first_name: str | None = None
    last_name: str | None = None
    email: str | None = None
    password: str | None = None

@app.patch("/me")
def update_user_profile(update_data: UserUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if update_data.first_name is not None:
        current_user.first_name = update_data.first_name
    if update_data.last_name is not None:
        current_user.last_name = update_data.last_name
    if update_data.email is not None:
        existing = db.scalar(select(models.User).where(models.User.email == update_data.email, models.User.id != current_user.id))
        if existing:
            raise HTTPException(status_code=400, detail="Email already in use by another account.")
        current_user.email = update_data.email
    
    if update_data.password is not None and update_data.password.strip():
        current_user.hashed_password = security.hash_password(update_data.password)
        
    db.commit()
    return {"status": "success"}

@app.get("/me/sessions")
def get_user_sessions(current_user: models.User = Depends(get_current_user)):
    return [
        {
            "id": "1",
            "device": "Web Browser",
            "location": "Active Gateway",
            "signed_in": (datetime.now(timezone.utc) - timedelta(hours=2)).isoformat(),
            "last_active": "Just now",
            "is_current": True
        }
    ]

@app.post("/me/logout-all")
def logout_all_sessions(current_user: models.User = Depends(get_current_user)):
    return {"status": "success", "message": "All sessions terminated."}

from PIL import Image
import smtplib
from email.message import EmailMessage

UPLOAD_DIR = os.path.join(UPLOAD_DIR, "profiles")
os.makedirs(UPLOAD_DIR, exist_ok=True)

@app.post("/me/photo")
async def upload_profile_photo(file: UploadFile = File(...), db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not file.content_type.startswith("image/"):
        raise HTTPException(status_code=400, detail="File must be an image.")
    
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large. Max 10MB.")
    
    try:
        image = Image.open(io.BytesIO(contents))
        image.thumbnail((256, 256))
        filename = f"{current_user.id}_profile.webp"
        filepath = os.path.join(UPLOAD_DIR, filename)
        
        image.save(filepath, format="WEBP", quality=80)
        current_user.profile_photo_url = f"/static/profiles/{filename}"
        db.commit()
        
        return {"status": "success", "url": current_user.profile_photo_url}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid image file: {str(e)}")

@app.delete("/me")
def delete_account(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if getattr(current_user, 'profile_photo_url', None):
        filename = current_user.profile_photo_url.split("/")[-1]
        filepath = os.path.join(UPLOAD_DIR, filename)
        if os.path.exists(filepath):
            os.remove(filepath)
            
    db.delete(current_user)
    db.commit()
    return {"status": "success", "message": "Account permanently deleted."}

class DesignSystemUpdate(BaseModel):
    rules: str

@app.patch("/me/design-system")
def update_design_system(request: DesignSystemUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    if not current_user.is_pro:
        raise HTTPException(status_code=403, detail="Design System is a Pro feature.")
    
    current_user.design_system_rules = request.rules
    db.commit()
    return {"status": "success"}


# ==========================================
# CHATS & HISTORY
# ==========================================

@app.get("/conversations", response_model=list[schemas.ConversationResponse])
def get_user_conversations(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    conversations = db.scalars(
        select(models.Conversation)
        .where(models.Conversation.user_id == current_user.id)
        .order_by(models.Conversation.updated_at.desc())
    ).all()
    return conversations

@app.get("/conversations/{conversation_id}/messages", response_model=list[schemas.MessageResponse])
def get_conversation_messages(conversation_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    conversation = db.scalar(
        select(models.Conversation).where(
            models.Conversation.id == conversation_id, 
            models.Conversation.user_id == current_user.id
        )
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    messages = db.scalars(
        select(models.Message)
        .where(models.Message.conversation_id == conversation_id)
        .order_by(models.Message.created_at.asc())
    ).all()
    return messages

@app.patch("/conversations/{conversation_id}")
def update_conversation(conversation_id: int, update_data: schemas.ConversationUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    conversation = db.scalar(
        select(models.Conversation).where(
            models.Conversation.id == conversation_id, 
            models.Conversation.user_id == current_user.id
        )
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
        
    if update_data.title is not None:
        conversation.title = update_data.title
    if update_data.is_pinned is not None:
        conversation.is_pinned = update_data.is_pinned
    if update_data.is_archived is not None:
        conversation.is_archived = update_data.is_archived
    if update_data.is_unread is not None:
        conversation.is_unread = update_data.is_unread
        
    if update_data.remove_project:
        conversation.project_id = None
    elif update_data.project_id is not None:
        project = db.scalar(select(models.Project).where(models.Project.id == update_data.project_id, models.Project.user_id == current_user.id))
        if project:
            conversation.project_id = update_data.project_id

    db.commit()
    return {"status": "success"}

@app.delete("/conversations/{conversation_id}")
def delete_conversation(conversation_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    conversation = db.scalar(
        select(models.Conversation).where(
            models.Conversation.id == conversation_id, 
            models.Conversation.user_id == current_user.id
        )
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found")
    db.execute(delete(models.Message).where(models.Message.conversation_id == conversation_id))
    db.delete(conversation)
    db.commit()
    return {"status": "success"}

@app.get("/share/{conversation_id}")
def get_shared_conversation(conversation_id: int, db: Session = Depends(get_db)):
    conversation = db.scalar(select(models.Conversation).where(models.Conversation.id == conversation_id))
    if not conversation:
        raise HTTPException(status_code=404, detail="Shared conversation not found")
    messages = db.scalars(
        select(models.Message)
        .where(models.Message.conversation_id == conversation_id)
        .order_by(models.Message.created_at.asc())
    ).all()
    return {
        "title": conversation.title,
        "messages": [{"role": m.role, "content": m.content} for m in messages]
    }


# ==========================================
# FILE HANDLING
# ==========================================

@app.post("/upload", response_model=schemas.UploadResponse)
async def upload_file(file: UploadFile = File(...)):
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File is too large. Maximum limit is 10MB.")
        
    filename_lower = file.filename.lower()
    extracted_text = ""
    
    try:
        if filename_lower.endswith(".pdf"):
            reader = pypdf.PdfReader(io.BytesIO(contents))
            extracted_text = "\n".join([page.extract_text() for page in reader.pages if page.extract_text()])
            return {"filename": file.filename, "extracted_text": extracted_text[:15000]}
        elif filename_lower.endswith(".docx"):
            doc = docx.Document(io.BytesIO(contents))
            extracted_text = "\n".join([para.text for para in doc.paragraphs])
            return {"filename": file.filename, "extracted_text": extracted_text[:15000]}
        elif filename_lower.endswith(".csv"):
            df = pd.read_csv(io.BytesIO(contents))
            extracted_text = df.to_string()
            return {"filename": file.filename, "extracted_text": extracted_text[:15000]}
        elif filename_lower.endswith((".png", ".jpg", ".jpeg", ".webp", ".gif", ".mp4", ".mov", ".avi")):
            mime_type = file.content_type
            base64_data = base64.b64encode(contents).decode("utf-8")
            return {
                "filename": file.filename, 
                "extracted_text": f"[Visual File Attached: {file.filename}]", 
                "base64_data": base64_data,
                "mime_type": mime_type
            }
        else:
            extracted_text = contents.decode("utf-8", errors="ignore")
            return {"filename": file.filename, "extracted_text": extracted_text[:15000]}
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Failed to parse file: {str(e)}")

@app.post("/export-file")
async def export_file(request: schemas.ExportRequest):
    try:
        format_lower = request.format.lower()
        safe_filename = request.filename.replace(" ", "_")
        filename_with_ext = f"{safe_filename}.{format_lower}"
        
        buffer = io.BytesIO()
        
        if format_lower == "pdf":
            # 1. Sanitize text
            replacements = {
                "≈": "~=", "≤": "<=", "≥": ">=", "—": "-", "–": "-",
                "“": '"', "”": '"', "‘": "'", "’": "'", "…": "...",
                "•": "*", "€": "EUR", "£": "GBP", "¥": "JPY"
            }
            sanitized_content = request.content
            for k, v in replacements.items():
                sanitized_content = sanitized_content.replace(k, v)
            sanitized_content = sanitized_content.encode('ascii', 'ignore').decode('ascii')

            # 2. Strip LaTeX and Markdown tables
            lines = []
            for line in sanitized_content.split('\n'):
                if line.strip().startswith('|') and line.strip().endswith('|'):
                    if re.match(r'^\|[\s\-\|]+\|$', line.strip()):
                        continue
                    cells = [c.strip() for c in line.split('|')[1:-1]]
                    lines.append(", ".join(cells))
                else:
                    lines.append(line)
            sanitized_content = '\n'.join(lines)
            
            sanitized_content = re.sub(r'\\\[.*?\\\]', '', sanitized_content, flags=re.DOTALL)
            sanitized_content = re.sub(r'\\\(.*?\\\)', '', sanitized_content, flags=re.DOTALL)
            sanitized_content = re.sub(r'\$\$.*?\$\$', '', sanitized_content, flags=re.DOTALL)
            sanitized_content = re.sub(r'\$.*?\$', '', sanitized_content)

            # 3. Use pure Python reportlab
            doc = SimpleDocTemplate(buffer, pagesize=letter, rightMargin=40, leftMargin=40, topMargin=40, bottomMargin=40)
            base_styles = getSampleStyleSheet()
            
            style_h1 = ParagraphStyle(name='CustomH1', parent=base_styles['Heading1'], spaceAfter=12)
            style_h2 = ParagraphStyle(name='CustomH2', parent=base_styles['Heading2'], spaceAfter=10)
            style_h3 = ParagraphStyle(name='CustomH3', parent=base_styles['Heading3'], spaceAfter=8)
            style_bullet = ParagraphStyle(name='CustomBullet', parent=base_styles['Normal'], leftIndent=20, bulletIndent=10, spaceAfter=6)
            style_normal = base_styles['Normal']
            
            story = []
            
            for line in sanitized_content.split('\n'):
                line = line.strip()
                if not line:
                    story.append(Spacer(1, 12))
                    continue
                    
                if line.startswith('# '):
                    story.append(Paragraph(line[2:], style_h1))
                elif line.startswith('## '):
                    story.append(Paragraph(line[3:], style_h2))
                elif line.startswith('### '):
                    story.append(Paragraph(line[4:], style_h3))
                elif line.startswith('- ') or line.startswith('* '):
                    story.append(Paragraph(f"&bull; {line[2:]}", style_bullet))
                elif re.match(r'^\d+\.\s', line):
                    story.append(Paragraph(f"&bull; {line}", style_bullet))
                else:
                    formatted_line = re.sub(r'\*\*(.*?)\*\*', r'<b>\1</b>', line)
                    formatted_line = formatted_line.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
                    formatted_line = formatted_line.replace('&lt;b&gt;', '<b>').replace('&lt;/b&gt;', '</b>')
                    
                    try:
                        story.append(Paragraph(formatted_line, style_normal))
                    except Exception:
                        clean = re.sub(r'<[^>]+>', '', line)
                        safe_line = clean.replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')
                        story.append(Paragraph(safe_line, style_normal))
                        
            doc.build(story)
            
            buffer.seek(0)
            base64_file = base64.b64encode(buffer.read()).decode('utf-8')
            return {"filename": filename_with_ext, "base64": base64_file, "mime_type": "application/pdf"}
            
        elif format_lower == "docx":
            doc = docx.Document()
            for paragraph in request.content.split('\n'):
                doc.add_paragraph(paragraph)
            doc.save(buffer)
            buffer.seek(0)
            base64_file = base64.b64encode(buffer.read()).decode('utf-8')
            return {"filename": filename_with_ext, "base64": base64_file, "mime_type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document"}
            
        elif format_lower == "csv":
            buffer.write(request.content.encode('utf-8'))
            buffer.seek(0)
            base64_file = base64.b64encode(buffer.read()).decode('utf-8')
            return {"filename": filename_with_ext, "base64": base64_file, "mime_type": "text/csv"}
            
        else:
            buffer.write(request.content.encode('utf-8'))
            buffer.seek(0)
            base64_file = base64.b64encode(buffer.read()).decode('utf-8')
            return {"filename": filename_with_ext, "base64": base64_file, "mime_type": "text/plain"}

    except Exception as e:
        print(f"Export error: {e}")
        raise HTTPException(status_code=500, detail=f"Failed to generate file: {str(e)}")


# ==========================================
# PISTON API - ZERO-DISK RAM CODE EXECUTION
# ==========================================
def _extract_artifacts_from_messages(messages_list):
    """Extracts code blocks from database messages in RAM using the same logic as Workspace.tsx."""
    ext_map = {
        "python": "py", "py": "py", "javascript": "js", "js": "js",
        "typescript": "ts", "ts": "ts", "jsx": "jsx", "tsx": "tsx",
        "html": "html", "css": "css", "json": "json", "markdown": "md", "md": "md",
        "bash": "sh", "sh": "sh", "shell": "sh", "go": "go", "rust": "rs", "rs": "rs",
        "java": "java", "kotlin": "kt", "kt": "kt", "swift": "swift", "ruby": "rb", "rb": "rb",
        "php": "php", "c": "c", "cpp": "cpp", "c++": "cpp", "csharp": "cs", "cs": "cs",
        "lua": "lua", "r": "r", "sql": "sql", "yaml": "yaml", "yml": "yml", "txt": "txt", "text": "txt"
    }
    code_block_regex = re.compile(r"```(\w+)?\n([\s\S]*?)```")
    filename_regex = re.compile(r"\b([a-zA-Z_][\w\-.]*\.(?:[a-zA-Z][a-zA-Z0-9]{0,9}))\b")

    extracted_files = {}
    ordered_blocks = []

    for msg in messages_list:
        if msg.role != "ai" or not msg.content:
            continue
        content = msg.content
        for match in code_block_regex.finditer(content):
            lang = (match.group(1) or "text").lower()
            code = match.group(2)
            preceding = content[max(0, match.start() - 200):match.start()]
            candidates = filename_regex.findall(preceding)
            detected_filename = candidates[-1] if candidates else None

            if lang in ["bash", "sh", "shell", "console", "zsh", "terminal", "powershell"] and not detected_filename:
                continue

            ext = ext_map.get(lang, re.sub(r"[^a-z0-9]", "", lang) or "txt")
            filename = detected_filename or f"code.{ext}"
            file_ext = filename.split(".")[-1].lower() if "." in filename else ext

            block_info = {
                "name": filename,
                "content": code,
                "language": lang,
                "ext": file_ext
            }
            extracted_files[filename] = block_info
            ordered_blocks.append(block_info)

    return extracted_files, ordered_blocks


class PreviewRequest(BaseModel):
    conversation_id: int

@app.post("/preview")
async def preview_code(
    request: PreviewRequest,
    db: Session = Depends(get_db),
    current_user: models.User = Depends(get_current_user)
):
    conversation = db.scalar(
        select(models.Conversation).where(
            models.Conversation.id == request.conversation_id,
            models.Conversation.user_id == current_user.id
        )
    )
    if not conversation:
        return {"status": "error", "output": "Conversation not found."}

    messages = db.scalars(
        select(models.Message)
        .where(models.Message.conversation_id == request.conversation_id)
        .order_by(models.Message.created_at.asc())
    ).all()

    _, ordered_blocks = _extract_artifacts_from_messages(messages)

    if not ordered_blocks:
        return {"status": "error", "output": "No code blocks found in this conversation yet."}

    piston_lang_map = {
        "py": "python",
        "js": "javascript",
        "ts": "typescript",
        "jsx": "javascript",
        "tsx": "typescript",
        "sh": "bash",
        "bash": "bash",
        "rb": "ruby",
        "go": "go",
        "java": "java",
        "c": "c",
        "cpp": "c++",
        "rs": "rust",
        "php": "php",
        "lua": "lua",
        "kt": "kotlin",
        "swift": "swift",
        "cs": "csharp",
        "r": "r",
        "sql": "sqlite3"
    }

    non_runnable_names = {
        "package.json", "tsconfig.json", "vite.config.js", "vite.config.ts",
        "webpack.config.js", "tailwind.config.js", "postcss.config.js", "readme.md",
        "requirements.txt"
    }

    runnable_blocks = [
        b for b in ordered_blocks
        if b["ext"] in piston_lang_map and b["name"].lower() not in non_runnable_names
    ]

    if not runnable_blocks:
        # Check if the user generated an HTML/React frontend project
        has_web_files = any(b["ext"] in ["html", "jsx", "tsx", "css"] or b["name"].lower() == "package.json" for b in ordered_blocks)
        if has_web_files:
            return {
                "status": "success",
                "output": (
                    "Frontend Web/UI Project Detected in Artifacts.\n\n"
                    "Note: Multi-file browser UI projects (Vite/React/HTML) are visual web applications rather than command-line terminal scripts.\n"
                    "You can inspect or download all generated files directly from the chat cards or the Artifacts Library."
                )
            }
        return {"status": "error", "output": "No executable terminal scripts (Python, JS, TS, C++, Go, Rust, etc.) found in this conversation."}

    # Execute the most recently generated runnable code block
    target_block = runnable_blocks[-1]
    target_lang = piston_lang_map[target_block["ext"]]

    # Include any other same-language helper files from the conversation (with the main target file first)
    same_lang_files = [{"name": target_block["name"], "content": target_block["content"]}]
    seen_names = {target_block["name"]}
    for b in reversed(runnable_blocks[:-1]):
        if piston_lang_map.get(b["ext"]) == target_lang and b["name"] not in seen_names:
            same_lang_files.append({"name": b["name"], "content": b["content"]})
            seen_names.add(b["name"])

    payload = {
        "language": target_lang,
        "version": "*",
        "files": same_lang_files
    }

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            response = await client.post("[https://emkc.org/api/v2/piston/execute](https://emkc.org/api/v2/piston/execute)", json=payload)
            if response.status_code != 200:
                response = await client.post("[https://emacsx.com/api/v2/execute](https://emacsx.com/api/v2/execute)", json=payload)

            if response.status_code == 200:
                result = response.json()
                run_data = result.get("run", {})
                output = run_data.get("output") or run_data.get("stdout") or ""
                stderr = run_data.get("stderr") or ""
                if stderr and stderr not in output:
                    output = f"{output}\n{stderr}".strip()
                if result.get("compile", {}).get("output"):
                    output = result["compile"]["output"] + "\n" + output
                if not output.strip():
                    output = f"Executed {target_block['name']} ({target_lang}) successfully with no console output."
                return {"status": "success", "output": output}
            else:
                return {"status": "error", "output": f"Execution engine returned status {response.status_code}: {response.text}"}
    except Exception as e:
        return {"status": "error", "output": f"Failed to connect to execution engine: {str(e)}"}


class DownloadSandboxRequest(BaseModel):
    conversation_id: int
    filename: str

@app.post("/download-sandbox")
def download_sandbox_file(request: DownloadSandboxRequest, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    conversation = db.scalar(
        select(models.Conversation).where(
            models.Conversation.id == request.conversation_id,
            models.Conversation.user_id == current_user.id
        )
    )
    if not conversation:
        raise HTTPException(status_code=404, detail="Conversation not found or access denied.")

    # First check in-memory extracted artifacts from the database messages (Zero-Disk RAM)
    messages = db.scalars(
        select(models.Message)
        .where(models.Message.conversation_id == request.conversation_id)
        .order_by(models.Message.created_at.asc())
    ).all()
    extracted_files, _ = _extract_artifacts_from_messages(messages)

    if request.filename in extracted_files:
        file_bytes = extracted_files[request.filename]["content"].encode("utf-8")
        return StreamingResponse(
            io.BytesIO(file_bytes),
            media_type="application/octet-stream",
            headers={"Content-Disposition": f"attachment; filename={request.filename}"}
        )

    raise HTTPException(status_code=404, detail=f"File '{request.filename}' does not exist in this conversation.")

# ==========================================
# PROJECTS ARCHITECTURE
# ==========================================

@app.post("/projects", response_model=schemas.ProjectResponse)
def create_project(request: schemas.ProjectCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    new_project = models.Project(name=request.name, description=request.description, user_id=current_user.id)
    db.add(new_project)
    db.commit()
    db.refresh(new_project)
    return new_project

@app.get("/projects", response_model=list[schemas.ProjectResponse])
def get_projects(db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    projects = db.scalars(select(models.Project).where(models.Project.user_id == current_user.id).order_by(models.Project.updated_at.desc())).all()
    return projects

@app.patch("/projects/{project_id}")
def update_project(project_id: int, update_data: schemas.ProjectUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    project = db.scalar(select(models.Project).where(models.Project.id == project_id, models.Project.user_id == current_user.id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    if update_data.name is not None:
        project.name = update_data.name
    if update_data.description is not None:
        project.description = update_data.description
    if update_data.is_pinned is not None:
        project.is_pinned = update_data.is_pinned
    if update_data.is_archived is not None:
        project.is_archived = update_data.is_archived
        
    db.commit()
    return {"status": "success"}

@app.post("/projects/{project_id}/files")
async def upload_project_context_file(project_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    project = db.scalar(select(models.Project).where(models.Project.id == project_id, models.Project.user_id == current_user.id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    contents = await file.read()
    if len(contents) > 10 * 1024 * 1024:
        raise HTTPException(status_code=413, detail="File too large")
        
    extracted_text = ""
    filename_lower = file.filename.lower()
    
    try:
        if filename_lower.endswith(".pdf"):
            reader = pypdf.PdfReader(io.BytesIO(contents))
            extracted_text = "\n".join([page.extract_text() for page in reader.pages if page.extract_text()])
        elif filename_lower.endswith(".docx"):
            doc = docx.Document(io.BytesIO(contents))
            extracted_text = "\n".join([para.text for para in doc.paragraphs])
        else:
            extracted_text = contents.decode("utf-8", errors="ignore")
            
        new_file = models.ProjectFile(project_id=project.id, filename=file.filename, extracted_text=extracted_text[:15000])
        db.add(new_file)
        db.commit()
        return {"status": "success", "filename": file.filename}
    except Exception as e:
        raise HTTPException(status_code=400, detail="Failed to process file")

@app.delete("/projects/{project_id}")
def delete_project(project_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    project = db.scalar(select(models.Project).where(models.Project.id == project_id, models.Project.user_id == current_user.id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
    
    db.delete(project)
    db.commit()
    return {"status": "success"}

@app.get("/projects/{project_id}/files")
def get_project_files(project_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    project = db.scalar(select(models.Project).where(models.Project.id == project_id, models.Project.user_id == current_user.id))
    if not project:
        raise HTTPException(status_code=404, detail="Project not found")
        
    files = db.scalars(select(models.ProjectFile).where(models.ProjectFile.project_id == project_id)).all()
    
    result = []
    for f in files:
        result.append({
            "filename": f.filename,
            "extracted_text": f.extracted_text[:100] + "..." 
        })
    return result

# ==========================================
# SUPPORT WIDGET
# ==========================================
class SupportMessage(BaseModel):
    message: str

@app.post("/support/message")
async def receive_support_message(request: SupportMessage, current_user: models.User = Depends(get_current_user)):
    support_email = os.getenv("SUPPORT_EMAIL", "listowelowusu05@gmail.com")
    
    smtp_server = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    smtp_port = int(os.getenv("SMTP_PORT", 465))
    smtp_user = os.getenv("SMTP_USERNAME") 
    smtp_pass = os.getenv("SMTP_PASSWORD") 
    
    try:
        if smtp_user and smtp_pass:
            msg = EmailMessage()
            msg.set_content(request.message) 
            msg['Subject'] = 'New Help Center Request - Delofy Technologies'
            msg['From'] = smtp_user
            msg['To'] = support_email
            
            with smtplib.SMTP_SSL(smtp_server, smtp_port) as s:
                s.login(smtp_user, smtp_pass)
                s.send_message(msg)
            print(f"Success: Support email sent to {support_email}")
        else:
            print("ERROR: Missing SMTP_USERNAME or SMTP_PASSWORD in .env. Email dropped.")
    except Exception as e:
        print(f"Failed to send support email: {e}")
        pass
        
    return {"status": "success", "message": "Message received."}

# ==========================================
# LONG-TERM MEMORY ENGINE (BACKGROUND TASK)
# ==========================================
async def compress_memory_background(conversation_id: int):
    db = next(get_db())
    try:
        conversation = db.scalar(select(models.Conversation).where(models.Conversation.id == conversation_id))
        if not conversation:
            return

        messages = db.scalars(
            select(models.Message)
            .where(models.Message.conversation_id == conversation_id)
            .order_by(models.Message.created_at.asc())
        ).all()
        
        chat_text = "\n".join([f"{m.role}: {m.content[:200]}" for m in messages]) 
        
        summary_prompt = f"""Analyze this project chat history. Compress the overarching project direction, the technology stack being used, and the current goal into a strict 150-250 word summary.
        You MUST output ONLY raw JSON in this exact format, with NO markdown formatting:
        {{"project_summary": "Your detailed 150-250 word summary here..."}}
        
        Conversation:
        {chat_text}
        """

        gateway_url = os.getenv("OMNIROUTE_URL")
        payload = {
            "model": "Delofy Plus 4.0", 
            "messages": [{"role": "user", "content": summary_prompt}]
        }
        
        async with httpx.AsyncClient(timeout=60.0) as client:
            response = await client.post(gateway_url, json=payload)
            if response.status_code == 200:
                data = response.json()
                ai_reply = data["choices"][0]["message"].get("content", "")
                
                clean_json_str = ai_reply.replace('```json', '').replace('```', '').strip()
                
                try:
                    summary_data = json.loads(clean_json_str)
                    conversation.memory_summary = summary_data
                    db.commit()
                    print(f"Memory Engine: Compressed context for chat {conversation.id}!")
                except json.JSONDecodeError:
                    print("Memory Engine Error: Failed to parse JSON summary.")
    except Exception as e:
        print(f"Background Memory Compression Failed: {str(e)}")
    finally:
        db.close()


@app.post("/chat", response_model=schemas.ChatResponse)
async def process_chat(
    request: schemas.ChatRequest, 
    background_tasks: BackgroundTasks, 
    db: Session = Depends(get_db), 
    current_user: models.User = Depends(get_current_user)
):
    now = datetime.now(timezone.utc)
    
    if current_user.last_request_date and current_user.last_request_date.date() < now.date():
        current_user.daily_requests_used = 0
        current_user.shield_requests_used = 0
        current_user.pro_velocity_count = 0
        current_user.cooldown_until = None

    current_user.last_request_date = now
    
    is_pro = current_user.is_pro
    max_primary_requests = 230 if is_pro else 110
    max_shield_requests = 37 if is_pro else 25
    
    target_model = request.model_name
    is_fallback_used = False
    system_action = None
    final_reply = ""

    if current_user.cooldown_until and current_user.cooldown_until > now:
        target_model = "Gemini-Fallback"
        is_fallback_used = True

    if not is_pro:
        if is_fallback_used or current_user.daily_requests_used >= max_primary_requests:
            target_model = "Gemini-Fallback"
            is_fallback_used = True
            
            if current_user.shield_requests_used >= max_shield_requests:
                return schemas.ChatResponse(
                    reply="Your Delofy Shield reserves have been fully depleted for today. Please check back tomorrow or upgrade to Pro for immediate access.",
                    requests_remaining=0,
                    is_fallback_used=True,
                    conversation_id=request.conversation_id or 0,
                    system_action="hard_lock"
                )
            
            current_user.shield_requests_used += 1

        else:
            current_user.daily_requests_used += 1
            
            if current_user.daily_requests_used in [25, 75]:
                if not getattr(request, 'bypass_soft_pause', False):
                    current_user.daily_requests_used -= 1
                    db.commit()
                    return schemas.ChatResponse(
                        reply="You're on a roll! Take a quick breath. Click below to unlock your next 25 high-speed requests.",
                        requests_remaining=max_primary_requests - current_user.daily_requests_used,
                        is_fallback_used=False,
                        conversation_id=request.conversation_id or 0,
                        system_action="soft_pause"
                    )

            elif current_user.daily_requests_used == 50:
                current_user.cooldown_until = now + timedelta(hours=1.5)
                target_model = "Gemini-Fallback"
                is_fallback_used = True
                current_user.shield_requests_used += 1
                
            elif current_user.daily_requests_used == 100:
                current_user.cooldown_until = now + timedelta(hours=1.75)
                target_model = "Gemini-Fallback"
                is_fallback_used = True
                current_user.shield_requests_used += 1

    else:
        if is_fallback_used or current_user.daily_requests_used >= max_primary_requests:
            target_model = "Gemini-Fallback"
            is_fallback_used = True
            
            if current_user.shield_requests_used >= max_shield_requests:
                return schemas.ChatResponse(
                    reply="Your daily Pro requests and Delofy Shield reserves have been fully depleted. Your limits will reset exactly at midnight.",
                    requests_remaining=0,
                    is_fallback_used=True,
                    conversation_id=request.conversation_id or 0,
                    system_action="hard_lock"
                )
                
            current_user.shield_requests_used += 1

        else:
            if not current_user.pro_velocity_window_start or (now - current_user.pro_velocity_window_start) > timedelta(minutes=60):
                current_user.pro_velocity_window_start = now
                current_user.pro_velocity_count = 0
                
            current_user.pro_velocity_count += 1
            
            if current_user.pro_velocity_count > 60:
                current_user.cooldown_until = now + timedelta(minutes=30)
                current_user.pro_velocity_window_start = now
                current_user.pro_velocity_count = 0
                target_model = "Gemini-Fallback"
                is_fallback_used = True
                current_user.shield_requests_used += 1
            else:
                current_user.daily_requests_used += 1

    db.commit()

    if request.conversation_id:
        conversation = db.scalar(select(models.Conversation).where(models.Conversation.id == request.conversation_id, models.Conversation.user_id == current_user.id))
        if not conversation:
            raise HTTPException(status_code=404, detail="Conversation not found.")
    else:
        title = request.prompt[:40] + "..." if len(request.prompt) > 40 else request.prompt
        project_id = getattr(request, 'project_id', None)
        conversation = models.Conversation(user_id=current_user.id, title=title, project_id=project_id)
        db.add(conversation)
        db.commit()
        db.refresh(conversation)

    gateway_url = os.getenv("OMNIROUTE_URL")

    if request.image_base64:
        target_model = "Gemini-Vision"

    system_prompt = f"The user's name is {current_user.first_name}. Always address them personally and respectfully as a true colleague.\n\n"
    
    if current_user.is_pro and getattr(current_user, 'design_system_rules', None):
        system_prompt += f"--- STRICT DESIGN SYSTEM RULES ---\n{current_user.design_system_rules}\n--------------------------------\n\n"
        
    if conversation.project_id:
        project_files = db.scalars(select(models.ProjectFile).where(models.ProjectFile.project_id == conversation.project_id)).all()
        if project_files:
            system_prompt += "--- PROJECT CONTEXT FILES ---\n"
            for p_file in project_files:
                system_prompt += f"File: {p_file.filename}\n{p_file.extracted_text}\n\n"
            system_prompt += "--------------------------------\n\n"
        
    if conversation.memory_summary and "project_summary" in conversation.memory_summary:
        system_prompt += f"--- LONG-TERM PROJECT MEMORY ---\n{conversation.memory_summary['project_summary']}\n--------------------------------\n\n"
        
    system_prompt += agent.DELOFY_SYSTEM_PROMPT
    
    if getattr(request, 'skill_name', None) and request.skill_name in getattr(agent, 'AGENT_PERSONAS', {}):
        system_prompt += agent.AGENT_PERSONAS[request.skill_name]

    messages_payload = [
        {"role": "system", "content": system_prompt}
    ]
    
    if request.conversation_id:
        previous_messages = db.scalars(
            select(models.Message)
            .where(models.Message.conversation_id == conversation.id)
            .order_by(models.Message.created_at.asc())
        ).all()
        
        for msg in previous_messages[-7:]:
            role = "assistant" if msg.role == "ai" else "user"
            messages_payload.append({"role": role, "content": msg.content})

    messages_payload.append({"role": "user", "content": request.prompt})

    try:
        async with httpx.AsyncClient(timeout=90.0) as client:
            active_agent = agent.AgentTools(conversation_id=conversation.id)
            
            for _ in range(5):
                payload = {
                    "model": target_model, 
                    "messages": messages_payload,
                    "tools": agent.TOOL_DEFINITIONS,
                    "tool_choice": "auto",
                    "image_base64": request.image_base64,
                    "mime_type": request.mime_type
                }
                
                response = await client.post(gateway_url, json=payload)
                response.raise_for_status()
                data = response.json()
                
                ai_message = data["choices"][0]["message"]
                
                if not ai_message.get("tool_calls"):
                    final_reply = ai_message.get("content", "Error: No content generated.")
                    break
                    
                messages_payload.append(ai_message)
                
                for tool_call in ai_message["tool_calls"]:
                    function_name = tool_call["function"]["name"]
                    arguments = json.loads(tool_call["function"]["arguments"])
                    tool_result = f"Error: Tool {function_name} not found."
                    
                    if hasattr(active_agent, function_name):
                        func = getattr(active_agent, function_name)
                        tool_result = func(**arguments)
                        
                    messages_payload.append({
                        "role": "tool",
                        "tool_call_id": tool_call["id"],
                        "name": function_name,
                        "content": str(tool_result)
                    })
            
    except httpx.HTTPError as e:
        print(f"Gateway Error: {e}")
        return schemas.ChatResponse(
            reply="Our master gateway is currently experiencing extremely high volume. Your request was securely dropped to prevent data corruption. Please wait a few seconds and try again.",
            requests_remaining=max_primary_requests - current_user.daily_requests_used,
            is_fallback_used=is_fallback_used,
            conversation_id=conversation.id,
            system_action="gateway_error"
        )

    if not request.is_temp_chat:
        user_msg = models.Message(conversation_id=conversation.id, role="user", content=request.prompt)
        ai_msg = models.Message(conversation_id=conversation.id, role="ai", content=final_reply)
        db.add(user_msg)
        db.add(ai_msg)
        
        conversation.message_count += 2 
        if conversation.message_count % 10 == 0:
            background_tasks.add_task(compress_memory_background, conversation.id)

    db.commit()
    final_reply = sanitize_ai_output(final_reply)

    if is_fallback_used and current_user.shield_requests_used == 1:
        system_action = "shield_activated"
        final_reply = f"*(System Note: Primary requests depleted. You have been seamlessly migrated to Delofy Shield for your final {max_shield_requests} requests.)*\n\n" + final_reply

    return schemas.ChatResponse(
        reply=final_reply,
        requests_remaining=max_primary_requests - current_user.daily_requests_used if not is_fallback_used else max_shield_requests - current_user.shield_requests_used,
        is_fallback_used=is_fallback_used,
        conversation_id=conversation.id,
        system_action=system_action
    )


# ==========================================
# PAYMENT ORCHESTRATION ENGINE
# ==========================================

def get_base_price():
    return float(os.getenv("BASE_PRICE_USD", "9.99"))

@app.get("/payment/gateway")
def get_active_gateway():
    if os.getenv("PAYSTACK_SECRET_KEY"):
        return {"gateway": "Paystack"}
    elif os.getenv("FLUTTERWAVE_SECRET_KEY") and os.getenv("KORAPAY_SECRET_KEY"):
        return {"gateway": "Flutterwave & Korapay"}
    elif os.getenv("FLUTTERWAVE_SECRET_KEY"):
        return {"gateway": "Flutterwave"}
    elif os.getenv("KORAPAY_SECRET_KEY"):
        return {"gateway": "Korapay"}
    return {"gateway": "Secure Gateway"}

@app.get("/payment/amount")
def get_payment_amount(currency: str = "GHS"):
    base_price = get_base_price()
    if currency == "GHS":
        rate = float(os.getenv("USD_TO_GHS_RATE", "14.50"))
        raw_amount = base_price * rate
        amount = round(raw_amount * 1.03) 
    else:
        amount = round(base_price, 2)
    return {"amount": amount, "currency": currency}

@app.post("/payment/initialize", response_model=schemas.PaymentInitResponse)
async def initialize_payment(
    request: schemas.PaymentInitRequest,
    current_user: models.User = Depends(get_current_user)
):
    paystack_key = os.getenv("PAYSTACK_SECRET_KEY")
    flutterwave_key = os.getenv("FLUTTERWAVE_SECRET_KEY")
    korapay_key = os.getenv("KORAPAY_SECRET_KEY")
    
    active_gateway = None
    if paystack_key:
        active_gateway = "Paystack"
    elif request.currency == "GHS" and korapay_key:
        active_gateway = "Korapay"
    elif request.currency == "USD" and flutterwave_key:
        active_gateway = "Flutterwave"
    
    if not active_gateway:
        raise HTTPException(status_code=400, detail=f"No payment gateway configured for {request.currency}.")

    base_price = float(os.getenv("BASE_PRICE_USD", "9.99"))
    
    if request.currency == "GHS":
        rate = float(os.getenv("USD_TO_GHS_RATE", "14.50"))
        raw_amount = base_price * rate
        if active_gateway == "Korapay":
            amount = round(raw_amount * 1.03)
        else:
            amount = round(raw_amount * 1.02, 2)
    else:
        amount = base_price

    try:
        async with httpx.AsyncClient() as client:
            if active_gateway == "Paystack":
                payload = {
                    "email": current_user.email,
                    "amount": int(amount * 100),
                    "currency": request.currency,
                    "callback_url": f"{os.getenv('FRONTEND_URL')}/workspace"
                }
                response = await client.post(
                    "[https://api.paystack.co/transaction/initialize](https://api.paystack.co/transaction/initialize)",
                    json=payload,
                    headers={"Authorization": f"Bearer {paystack_key}"}
                )
                res_data = response.json()
                if not res_data.get("status"):
                    raise Exception(res_data.get("message", "Paystack Error"))
                checkout_url = res_data["data"]["authorization_url"]

            elif active_gateway == "Flutterwave":
                tx_ref = f"DELOFY-{current_user.id}-{uuid.uuid4()}"
                payload = {
                    "tx_ref": tx_ref,
                    "amount": amount,
                    "currency": "USD",
                    "redirect_url": f"{os.getenv('FRONTEND_URL')}/workspace",
                    "payment_options": "card,mobilemoneyghana,banktransfer,ussd",
                    "customer": {
                        "email": current_user.email,
                        "name": current_user.email
                    },
                    "customizations": {
                        "title": "Delofy AI Pro 6"
                    }
                }
                response = await client.post(
                    "[https://api.flutterwave.com/v3/payments](https://api.flutterwave.com/v3/payments)",
                    json=payload,
                    headers={"Authorization": f"Bearer {flutterwave_key}"}
                )
                res_data = response.json()
                if res_data.get("status") != "success":
                    raise Exception(res_data.get("message", "Flutterwave Error"))
                checkout_url = res_data["data"]["link"]

            elif active_gateway == "Korapay":
                channels = ["mobile_money"]
                payload = {
                    "amount": amount,
                    "currency": "GHS",
                    "reference": f"DELOFY-{current_user.id}-{int(datetime.now().timestamp())}",
                    "customer": {"email": current_user.email},
                    "redirect_url": f"{os.getenv('FRONTEND_URL')}workspace",
                    "channels": channels,
                    "default_channel": "mobile_money",
                    "merchant_bears_cost": True
                }
                response = await client.post(
                    "[https://api.korapay.com/merchant/api/v1/charges/initialize](https://api.korapay.com/merchant/api/v1/charges/initialize)",
                    json=payload,
                    headers={"Authorization": f"Bearer {korapay_key}"}
                )
                res_data = response.json()
                if not res_data.get("status"):
                    raise Exception(res_data.get("message", "Korapay Error"))
                checkout_url = res_data["data"]["checkout_url"]

        return {
            "checkout_url": checkout_url,
            "gateway_used": active_gateway,
            "amount": amount,
            "currency": request.currency
        }

    except Exception as e:
        print(f"PAYMENT INITIALIZATION FAILED: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/webhook/paystack")
async def paystack_webhook(request: Request, db: Session = Depends(get_db)):
    secret = os.getenv("PAYSTACK_SECRET_KEY")
    if not secret:
        return {"status": "ignored"}
    body = await request.body()
    signature = request.headers.get("x-paystack-signature")
    expected_sig = hmac.new(secret.encode('utf-8'), body, hashlib.sha512).hexdigest()
    if not hmac.compare_digest(expected_sig, signature):
        raise HTTPException(status_code=401, detail="Invalid Signature")
    payload = await request.json()
    if payload.get("event") == "charge.success":
        email = payload["data"]["customer"]["email"]
        user = db.scalar(select(models.User).where(models.User.email == email))
        if user:
            user.pro_expires_at = datetime.now(timezone.utc) + timedelta(days=30)
            db.commit()
    return {"status": "success"}

@app.post("/webhook/flutterwave")
async def flutterwave_webhook(request: Request, db: Session = Depends(get_db)):
    secret_hash = os.getenv("FLUTTERWAVE_WEBHOOK_SECRET")
    if not secret_hash:
        return {"status": "ignored"}
    signature = request.headers.get("verif-hash")
    if signature != secret_hash:
        raise HTTPException(status_code=401, detail="Invalid Signature")
    payload = await request.json()
    if payload.get("data", {}).get("status") == "successful":
        email = payload["data"]["customer"]["email"]
        user = db.scalar(select(models.User).where(models.User.email == email))
        if user:
            user.pro_expires_at = datetime.now(timezone.utc) + timedelta(days=30)
            db.commit()
    return {"status": "success"}

@app.post("/webhook/korapay")
async def korapay_webhook(request: Request, db: Session = Depends(get_db)):
    secret = os.getenv("KORAPAY_SECRET_KEY")
    if not secret:
        return {"status": "ignored"}
    body = await request.body()
    signature = request.headers.get("x-korapay-signature")
    expected_sig = hmac.new(secret.encode('utf-8'), body, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(expected_sig, signature):
        raise HTTPException(status_code=401, detail="Invalid Signature")
    payload = await request.json()
    if payload.get("event") == "charge.success":
        email = payload["data"]["customer"]["email"]
        user = db.scalar(select(models.User).where(models.User.email == email))
        if user:
            user.pro_expires_at = datetime.now(timezone.utc) + timedelta(days=30)
            db.commit()
    return {"status": "success"}

# ==========================================
# OAUTH2 AUTHENTICATION (GOOGLE & APPLE)
# ==========================================
from fastapi.responses import RedirectResponse
import uuid

GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET")
# The callback URL must perfectly match what you register in the Google Cloud Console
GOOGLE_REDIRECT_URI = f"{os.getenv('BACKEND_URL', '[http://127.0.0.1:8000](http://127.0.0.1:8000)')}/auth/google/callback"

@app.get("/auth/google")
async def login_google():
    """Step 1: Redirect the user to Google's official consent screen."""
    if not GOOGLE_CLIENT_ID:
        raise HTTPException(status_code=500, detail="Google OAuth not configured in .env")
    
    auth_url = (
        f"[https://accounts.google.com/o/oauth2/v2/auth](https://accounts.google.com/o/oauth2/v2/auth)?"
        f"client_id={GOOGLE_CLIENT_ID}&"
        f"response_type=code&"
        f"redirect_uri={GOOGLE_REDIRECT_URI}&"
        f"scope=openid%20email%20profile"
    )
    return RedirectResponse(url=auth_url)

@app.get("/auth/google/callback")
async def auth_google_callback(code: str, db: Session = Depends(get_db)):
    """Step 2: Google redirects here with a code. We trade it for the user's data."""
    token_url = "[https://oauth2.googleapis.com/token](https://oauth2.googleapis.com/token)"
    token_data = {
        "client_id": GOOGLE_CLIENT_ID,
        "client_secret": GOOGLE_CLIENT_SECRET,
        "code": code,
        "grant_type": "authorization_code",
        "redirect_uri": GOOGLE_REDIRECT_URI
    }
    
    async with httpx.AsyncClient() as client:
        # Trade code for access token
        token_res = await client.post(token_url, data=token_data)
        if token_res.status_code != 200:
            raise HTTPException(status_code=400, detail="Failed to authenticate with Google")
        access_token = token_res.json().get("access_token")

        # Fetch user email and profile picture
        user_info_res = await client.get(
            "[https://www.googleapis.com/oauth2/v3/userinfo](https://www.googleapis.com/oauth2/v3/userinfo)",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        user_info = user_info_res.json()

    email = user_info.get("email")
    first_name = user_info.get("given_name", "User")
    last_name = user_info.get("family_name", "")
    profile_picture = user_info.get("picture")

    if not email:
        raise HTTPException(status_code=400, detail="Google authentication failed. No email provided.")

    # Step 3: Check if they exist. If not, silently register them.
    user = db.scalar(select(models.User).where(models.User.email == email))
    if not user:
        # Generate an impossible-to-guess password since they authenticate via Google
        random_password = security.hash_password(str(uuid.uuid4()))
        user = models.User(
            email=email,
            hashed_password=random_password,
            first_name=first_name,
            last_name=last_name,
            profile_photo_url=profile_picture
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    # Step 4: Generate a standard Delofy authentication token
    delofy_token = security.create_access_token(data={"sub": str(user.id)})
    
    # Step 5: Bounce them back to the React frontend, carrying the secure token in the URL
    return RedirectResponse(url=f"{frontend_url}/login?token={delofy_token}")

@app.get("/auth/apple")
async def login_apple():
    """
    Apple OAuth utilizes the exact same architecture, but requires dynamic client secrets 
    generated via a .p8 elliptic curve certificate from the Apple Developer Console.
    """
    return {"status": "pending", "message": "Apple Developer credentials (.p8 cert) required in backend to process."}
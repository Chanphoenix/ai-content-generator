"""
main.py — FastAPI backend for AI Content Generation Web Application
Tech Stack: Python, FastAPI, SQLite (SQLAlchemy), JWT Auth
"""

from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional
import random

from database import get_db, init_db, User, ContentAsset
from auth import hash_password, verify_password, create_access_token, decode_token, oauth2_scheme

app = FastAPI(title="AI Content Generator API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Init DB on startup
@app.on_event("startup")
def startup():
    init_db()


# ─── Schemas ────────────────────────────────────────────────────────────────

class RegisterSchema(BaseModel):
    username: str
    email: str
    password: str

class GenerateSchema(BaseModel):
    title: str
    prompt: str
    content_type: str  # blog | social | email | code


# ─── Auth Routes ────────────────────────────────────────────────────────────

@app.post("/auth/register")
def register(data: RegisterSchema, db: Session = Depends(get_db)):
    if db.query(User).filter(User.email == data.email).first():
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(
        username=data.username,
        email=data.email,
        hashed_password=hash_password(data.password)
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"message": "Registered successfully", "user_id": user.id}


@app.post("/auth/login")
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    user = db.query(User).filter(User.username == form.username).first()
    if not user or not verify_password(form.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer"}


# ─── Dependency: get current user ───────────────────────────────────────────

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    user_id = decode_token(token)
    if not user_id:
        raise HTTPException(status_code=401, detail="Invalid token")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return user


# ─── Content Generation ─────────────────────────────────────────────────────

def mock_generate(prompt: str, content_type: str) -> str:
    """
    Simulates AI content generation.
    In production, replace with: openai.chat.completions.create(...)
    """
    templates = {
        "blog": f"""# {prompt}

## Introduction
In today's fast-paced world, {prompt.lower()} has become increasingly important.
This article explores the key aspects and insights around this topic.

## Key Points
- Understanding the fundamentals of {prompt.lower()}
- Practical applications in real-world scenarios
- Best practices and proven strategies

## Conclusion
By embracing {prompt.lower()}, businesses and individuals can unlock new opportunities
and drive meaningful results.
""",
        "social": f"🚀 Exciting insights on {prompt}! Here's what you need to know:\n✅ Key takeaway 1\n✅ Key takeaway 2\n✅ Key takeaway 3\n\n#trending #{prompt.replace(' ', '')} #growth",

        "email": f"""Subject: Important Update: {prompt}

Dear [Name],

I hope this message finds you well. I'm reaching out regarding {prompt}.

Here are the key highlights:
• Point 1 related to {prompt}
• Point 2 with actionable insights
• Point 3 with next steps

Please feel free to reach out if you have any questions.

Best regards,
[Your Name]
""",
        "code": f"""# {prompt}
# Auto-generated Python implementation

def solution():
    \"\"\"
    Implementation for: {prompt}
    \"\"\"
    # TODO: Replace with actual implementation
    result = []
    
    # Step 1: Initialize
    data = []
    
    # Step 2: Process
    for item in data:
        processed = item  # apply logic here
        result.append(processed)
    
    # Step 3: Return
    return result

if __name__ == "__main__":
    output = solution()
    print(f"Result: {{output}}")
"""
    }
    return templates.get(content_type, f"Generated content for: {prompt}")


@app.post("/content/generate")
def generate_content(
    data: GenerateSchema,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user)
):
    generated_text = mock_generate(data.prompt, data.content_type)
    asset = ContentAsset(
        user_id=user.id,
        title=data.title,
        prompt=data.prompt,
        generated=generated_text,
        content_type=data.content_type,
    )
    db.add(asset)
    db.commit()
    db.refresh(asset)
    return {"id": asset.id, "generated": generated_text, "content_type": data.content_type}


@app.get("/content/my-assets")
def get_my_assets(db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    assets = db.query(ContentAsset).filter(ContentAsset.user_id == user.id).all()
    return [
        {
            "id": a.id,
            "title": a.title,
            "content_type": a.content_type,
            "prompt": a.prompt,
            "generated": a.generated,
            "created_at": str(a.created_at),
        }
        for a in assets
    ]


@app.delete("/content/{asset_id}")
def delete_asset(asset_id: int, db: Session = Depends(get_db), user: User = Depends(get_current_user)):
    asset = db.query(ContentAsset).filter(ContentAsset.id == asset_id, ContentAsset.user_id == user.id).first()
    if not asset:
        raise HTTPException(status_code=404, detail="Asset not found")
    db.delete(asset)
    db.commit()
    return {"message": "Deleted successfully"}


@app.get("/")
def root():
    return {"message": "AI Content Generator API is running"}

from dotenv import load_dotenv
load_dotenv()

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, UploadFile, File, Header, Query
from fastapi.responses import StreamingResponse, HTMLResponse
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from bson import ObjectId
import os
import logging
import bcrypt
import jwt
import requests
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, EmailStr
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
from urllib.parse import urlencode

ROOT_DIR = Path(__file__).parent

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# JWT Config
JWT_ALGORITHM = "HS256"

def get_jwt_secret() -> str:
    return os.environ["JWT_SECRET"]

# Discord OAuth Config
DISCORD_CLIENT_ID = os.environ.get("DISCORD_CLIENT_ID")
DISCORD_CLIENT_SECRET = os.environ.get("DISCORD_CLIENT_SECRET")
DISCORD_REDIRECT_URI = os.environ.get("DISCORD_REDIRECT_URI")
DISCORD_API_URL = "https://discord.com/api/v10"

# ============ Object Storage Integration ============
STORAGE_URL = "https://integrations.emergentagent.com/objstore/api/v1/storage"
EMERGENT_KEY = os.environ.get("EMERGENT_LLM_KEY")
APP_NAME = "biolink-dashboard"
storage_key = None

def init_storage():
    """Initialize storage - call once at startup"""
    global storage_key
    if storage_key:
        return storage_key
    try:
        resp = requests.post(f"{STORAGE_URL}/init", json={"emergent_key": EMERGENT_KEY}, timeout=30)
        resp.raise_for_status()
        storage_key = resp.json()["storage_key"]
        return storage_key
    except Exception as e:
        logging.error(f"Storage init failed: {e}")
        return None

def put_object(path: str, data: bytes, content_type: str) -> dict:
    """Upload file to storage"""
    key = init_storage()
    if not key:
        raise HTTPException(status_code=500, detail="Storage not initialized")
    resp = requests.put(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key, "Content-Type": content_type},
        data=data, timeout=120
    )
    resp.raise_for_status()
    return resp.json()

def get_object(path: str) -> tuple:
    """Download file from storage"""
    key = init_storage()
    if not key:
        raise HTTPException(status_code=500, detail="Storage not initialized")
    resp = requests.get(
        f"{STORAGE_URL}/objects/{path}",
        headers={"X-Storage-Key": key}, timeout=60
    )
    resp.raise_for_status()
    return resp.content, resp.headers.get("Content-Type", "application/octet-stream")

# MIME types
MIME_TYPES = {
    "jpg": "image/jpeg", "jpeg": "image/jpeg", "png": "image/png",
    "gif": "image/gif", "webp": "image/webp", "pdf": "application/pdf",
}

# Password hashing
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))

# Token creation
def create_access_token(user_id: str, email: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "exp": datetime.now(timezone.utc) + timedelta(minutes=15),
        "type": "access"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {
        "sub": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "refresh"
    }
    return jwt.encode(payload, get_jwt_secret(), algorithm=JWT_ALGORITHM)

# Create the main app
app = FastAPI()

# Create routers
api_router = APIRouter(prefix="/api")
auth_router = APIRouter(prefix="/api/auth")

# Models
class UserRegister(BaseModel):
    email: EmailStr
    password: str
    username: str

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ProfileUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    avatar: Optional[str] = None

class LinkCreate(BaseModel):
    title: str
    url: str
    icon: Optional[str] = "link"
    enabled: bool = True
    order: int = 0

class LinkUpdate(BaseModel):
    title: Optional[str] = None
    url: Optional[str] = None
    icon: Optional[str] = None
    enabled: Optional[bool] = None
    order: Optional[int] = None

class LinkReorder(BaseModel):
    link_ids: List[str]

class SocialCreate(BaseModel):
    platform: str
    username: str
    url: str
    enabled: bool = True

class PageCreate(BaseModel):
    title: str
    slug: str
    content: str
    enabled: bool = True

class DiscordCallback(BaseModel):
    code: str
    redirect_uri: Optional[str] = None

# Auth helper
async def get_current_user(request: Request) -> dict:
    # Check for session_token (Discord OAuth) first
    session_token = request.cookies.get("session_token")
    if session_token:
        session = await db.user_sessions.find_one({"session_token": session_token})
        if session:
            expires_at = session.get("expires_at")
            if isinstance(expires_at, str):
                expires_at = datetime.fromisoformat(expires_at)
            if expires_at.tzinfo is None:
                expires_at = expires_at.replace(tzinfo=timezone.utc)
            if expires_at > datetime.now(timezone.utc):
                user = await db.users.find_one({"_id": ObjectId(session["user_id"])})
                if user:
                    user["_id"] = str(user["_id"])
                    user.pop("password_hash", None)
                    return user
    
    # Fall back to JWT access_token
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user["_id"] = str(user["_id"])
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def serialize_user(user: dict) -> dict:
    return {
        "id": str(user["_id"]) if "_id" in user else user.get("id", ""),
        "email": user.get("email", ""),
        "name": user.get("name", user.get("username", "")),
        "username": user["username"],
        "role": user.get("role", "user"),
        "avatar": user.get("avatar"),
        "bio": user.get("bio"),
        "uid": user.get("uid", 1),
        "total_views": user.get("total_views", 0),
        "total_clicks": user.get("total_clicks", 0),
        "discord_connected": user.get("discord_connected", False),
        "discord_id": user.get("discord_id"),
        "discord_username": user.get("discord_username"),
        "coins": user.get("coins", 0),
        "created_at": user.get("created_at", datetime.now(timezone.utc)).isoformat() if isinstance(user.get("created_at"), datetime) else str(user.get("created_at", ""))
    }

# ============ Discord OAuth Routes ============
@auth_router.get("/discord/url")
async def get_discord_oauth_url(redirect_uri: str = Query(None)):
    """Get Discord OAuth URL for login"""
    # Use dynamic redirect URI from frontend, fallback to env
    actual_redirect_uri = redirect_uri or DISCORD_REDIRECT_URI
    params = {
        "client_id": DISCORD_CLIENT_ID,
        "redirect_uri": actual_redirect_uri,
        "response_type": "code",
        "scope": "identify email"
    }
    url = f"https://discord.com/oauth2/authorize?{urlencode(params)}"
    return {"url": url, "redirect_uri": actual_redirect_uri}

@auth_router.post("/discord/callback")
async def discord_oauth_callback(data: DiscordCallback, response: Response):
    """Exchange Discord code for user session"""
    code = data.code
    # Use dynamic redirect URI from frontend, fallback to env
    redirect_uri = data.redirect_uri or DISCORD_REDIRECT_URI
    
    # Exchange code for token
    async with httpx.AsyncClient() as client:
        token_response = await client.post(
            f"{DISCORD_API_URL}/oauth2/token",
            data={
                "client_id": DISCORD_CLIENT_ID,
                "client_secret": DISCORD_CLIENT_SECRET,
                "grant_type": "authorization_code",
                "code": code,
                "redirect_uri": redirect_uri
            },
            headers={"Content-Type": "application/x-www-form-urlencoded"}
        )
        
        if token_response.status_code != 200:
            logging.error(f"Discord token error: {token_response.text}")
            raise HTTPException(status_code=401, detail="Failed to authenticate with Discord")
        
        token_data = token_response.json()
        access_token = token_data["access_token"]
        
        # Get user info
        user_response = await client.get(
            f"{DISCORD_API_URL}/users/@me",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        
        if user_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Failed to get Discord user info")
        
        discord_user = user_response.json()
    
    discord_id = discord_user["id"]
    discord_username = discord_user["username"]
    discord_email = discord_user.get("email", f"{discord_id}@discord.user")
    discord_avatar = f"https://cdn.discordapp.com/avatars/{discord_id}/{discord_user.get('avatar')}.png" if discord_user.get("avatar") else None
    
    # Find or create user
    existing = await db.users.find_one({"discord_id": discord_id})
    
    if existing:
        # Update user with latest Discord info
        await db.users.update_one(
            {"discord_id": discord_id},
            {"$set": {
                "discord_connected": True,
                "discord_username": discord_username,
                "avatar": discord_avatar or existing.get("avatar"),
            }}
        )
        user_id = str(existing["_id"])
    else:
        # Check if email exists
        existing_email = await db.users.find_one({"email": discord_email.lower()})
        if existing_email:
            # Link Discord to existing account
            await db.users.update_one(
                {"email": discord_email.lower()},
                {"$set": {
                    "discord_id": discord_id,
                    "discord_connected": True,
                    "discord_username": discord_username,
                    "avatar": discord_avatar or existing_email.get("avatar"),
                }}
            )
            user_id = str(existing_email["_id"])
        else:
            # Create new user
            counter = await db.counters.find_one_and_update(
                {"_id": "user_uid"},
                {"$inc": {"seq": 1}},
                upsert=True,
                return_document=True
            )
            uid = counter["seq"] if counter else 1
            
            # Generate unique username
            username = discord_username.lower().replace(" ", "").replace("#", "")
            base_username = username
            counter_num = 1
            while await db.users.find_one({"username": username}):
                username = f"{base_username}{counter_num}"
                counter_num += 1
            
            user_doc = {
                "email": discord_email.lower(),
                "password_hash": "",
                "name": discord_username,
                "username": username,
                "role": "user",
                "uid": uid,
                "total_views": 0,
                "total_clicks": 0,
                "discord_id": discord_id,
                "discord_connected": True,
                "discord_username": discord_username,
                "coins": 100,
                "avatar": discord_avatar,
                "created_at": datetime.now(timezone.utc)
            }
            result = await db.users.insert_one(user_doc)
            user_id = str(result.inserted_id)
    
    # Create session token
    session_token = f"discord_{uuid.uuid4().hex}"
    
    # Store session
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": datetime.now(timezone.utc) + timedelta(days=7),
        "created_at": datetime.now(timezone.utc)
    })
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        max_age=604800,
        path="/"
    )
    
    user = await db.users.find_one({"_id": ObjectId(user_id)})
    return serialize_user(user)

# Standard Auth routes
@auth_router.post("/register")
async def register(data: UserRegister, response: Response):
    email = data.email.lower()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    
    existing_username = await db.users.find_one({"username": data.username.lower()})
    if existing_username:
        raise HTTPException(status_code=400, detail="Username already taken")
    
    counter = await db.counters.find_one_and_update(
        {"_id": "user_uid"},
        {"$inc": {"seq": 1}},
        upsert=True,
        return_document=True
    )
    uid = counter["seq"] if counter else 1
    
    hashed = hash_password(data.password)
    user_doc = {
        "email": email,
        "password_hash": hashed,
        "name": data.username,  # Use username as name
        "username": data.username.lower(),
        "role": "user",
        "uid": uid,
        "total_views": 0,
        "total_clicks": 0,
        "discord_connected": False,
        "coins": 100,
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.users.insert_one(user_doc)
    user_doc["_id"] = result.inserted_id
    
    access_token = create_access_token(str(result.inserted_id), email)
    refresh_token = create_refresh_token(str(result.inserted_id))
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return serialize_user(user_doc)

@auth_router.post("/login")
async def login(data: UserLogin, request: Request, response: Response):
    email = data.email.lower()
    ip = request.client.host if request.client else "unknown"
    identifier = f"{ip}:{email}"
    
    attempt = await db.login_attempts.find_one({"identifier": identifier})
    if attempt and attempt.get("count", 0) >= 5:
        lockout_until = attempt.get("lockout_until")
        if lockout_until and datetime.now(timezone.utc) < lockout_until:
            raise HTTPException(status_code=429, detail="Too many login attempts. Try again later.")
        else:
            await db.login_attempts.delete_one({"identifier": identifier})
    
    user = await db.users.find_one({"email": email})
    if not user:
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"lockout_until": datetime.now(timezone.utc) + timedelta(minutes=15)}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    # Check if user has password (Discord-only users may not)
    if not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Please sign in with Discord")
    
    if not verify_password(data.password, user["password_hash"]):
        await db.login_attempts.update_one(
            {"identifier": identifier},
            {"$inc": {"count": 1}, "$set": {"lockout_until": datetime.now(timezone.utc) + timedelta(minutes=15)}},
            upsert=True
        )
        raise HTTPException(status_code=401, detail="Invalid credentials")
    
    await db.login_attempts.delete_one({"identifier": identifier})
    
    access_token = create_access_token(str(user["_id"]), email)
    refresh_token = create_refresh_token(str(user["_id"]))
    
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    
    return serialize_user(user)

@auth_router.post("/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get("session_token")
    if session_token:
        await db.user_sessions.delete_one({"session_token": session_token})
    
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    response.delete_cookie("session_token", path="/")
    return {"message": "Logged out"}

@auth_router.get("/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    return serialize_user(user)

@auth_router.post("/refresh")
async def refresh_token_endpoint(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, get_jwt_secret(), algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        
        access_token = create_access_token(str(user["_id"]), user["email"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=900, path="/")
        
        return {"message": "Token refreshed"}
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

# ============ Public Profile Route ============
@api_router.get("/u/{username}")
async def get_public_profile_data(username: str):
    """Get public profile data for a user"""
    user = await db.users.find_one({"username": username.lower()})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Increment views
    await db.users.update_one({"_id": user["_id"]}, {"$inc": {"total_views": 1}})
    
    # Get user's links
    links = await db.links.find({"user_id": str(user["_id"]), "enabled": True}).sort("order", 1).to_list(100)
    links_data = [{"id": str(l["_id"]), "title": l["title"], "url": l["url"], "icon": l.get("icon", "link")} for l in links]
    
    # Get user's socials
    socials = await db.socials.find({"user_id": str(user["_id"]), "enabled": True}).to_list(100)
    socials_data = [{"platform": s["platform"], "username": s["username"], "url": s["url"]} for s in socials]
    
    return {
        "username": user["username"],
        "name": user.get("name", user["username"]),
        "bio": user.get("bio"),
        "avatar": user.get("avatar"),
        "discord_username": user.get("discord_username"),
        "links": links_data,
        "socials": socials_data,
        "total_views": user.get("total_views", 0)
    }

# ============ File Upload Routes ============
@api_router.post("/upload/avatar")
async def upload_avatar(request: Request, file: UploadFile = File(...)):
    user = await get_current_user(request)
    
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else "bin"
    if ext not in ["jpg", "jpeg", "png", "gif", "webp"]:
        raise HTTPException(status_code=400, detail="Invalid file type. Allowed: jpg, jpeg, png, gif, webp")
    
    data = await file.read()
    if len(data) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 5MB")
    
    path = f"{APP_NAME}/avatars/{user['_id']}/{uuid.uuid4()}.{ext}"
    content_type = MIME_TYPES.get(ext, "application/octet-stream")
    
    try:
        result = put_object(path, data, content_type)
    except Exception as e:
        logging.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail="Upload failed")
    
    file_doc = {
        "user_id": user["_id"],
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result["size"],
        "type": "avatar",
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc)
    }
    await db.files.insert_one(file_doc)
    
    avatar_url = f"/api/files/{result['path']}"
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"avatar": avatar_url}})
    
    return {"url": avatar_url, "path": result["path"]}

@api_router.post("/upload/image")
async def upload_image(request: Request, file: UploadFile = File(...)):
    user = await get_current_user(request)
    
    ext = file.filename.split(".")[-1].lower() if "." in file.filename else "bin"
    if ext not in ["jpg", "jpeg", "png", "gif", "webp"]:
        raise HTTPException(status_code=400, detail="Invalid file type")
    
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 10MB")
    
    path = f"{APP_NAME}/images/{user['_id']}/{uuid.uuid4()}.{ext}"
    content_type = MIME_TYPES.get(ext, "application/octet-stream")
    
    try:
        result = put_object(path, data, content_type)
    except Exception as e:
        logging.error(f"Upload failed: {e}")
        raise HTTPException(status_code=500, detail="Upload failed")
    
    file_doc = {
        "user_id": user["_id"],
        "storage_path": result["path"],
        "original_filename": file.filename,
        "content_type": content_type,
        "size": result["size"],
        "type": "image",
        "is_deleted": False,
        "created_at": datetime.now(timezone.utc)
    }
    await db.files.insert_one(file_doc)
    
    return {"url": f"/api/files/{result['path']}", "path": result["path"]}

@api_router.get("/files/{path:path}")
async def get_file(path: str, request: Request):
    record = await db.files.find_one({"storage_path": path, "is_deleted": False})
    if not record:
        raise HTTPException(status_code=404, detail="File not found")
    
    try:
        data, content_type = get_object(path)
        return Response(content=data, media_type=record.get("content_type", content_type))
    except Exception as e:
        logging.error(f"File download failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to retrieve file")

@api_router.get("/gallery")
async def get_gallery(request: Request):
    user = await get_current_user(request)
    files = await db.files.find({
        "user_id": user["_id"],
        "type": "image",
        "is_deleted": False
    }).sort("created_at", -1).to_list(100)
    
    return [{
        "id": str(f["_id"]),
        "url": f"/api/files/{f['storage_path']}",
        "name": f["original_filename"],
        "size": f["size"],
        "created_at": f["created_at"].isoformat() if isinstance(f["created_at"], datetime) else f["created_at"]
    } for f in files]

@api_router.delete("/gallery/{file_id}")
async def delete_gallery_image(file_id: str, request: Request):
    user = await get_current_user(request)
    await db.files.update_one(
        {"_id": ObjectId(file_id), "user_id": user["_id"]},
        {"$set": {"is_deleted": True}}
    )
    return {"message": "Image deleted"}

# Profile routes
@api_router.put("/profile")
async def update_profile(data: ProfileUpdate, request: Request):
    user = await get_current_user(request)
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": update_data})
    updated_user = await db.users.find_one({"_id": ObjectId(user["_id"])})
    return serialize_user(updated_user)

@api_router.get("/profile/{username}")
async def get_profile_by_username(username: str):
    user = await db.users.find_one({"username": username.lower()})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    await db.users.update_one({"_id": user["_id"]}, {"$inc": {"total_views": 1}})
    
    links = await db.links.find({"user_id": str(user["_id"]), "enabled": True}, {"_id": 0}).sort("order", 1).to_list(100)
    socials = await db.socials.find({"user_id": str(user["_id"]), "enabled": True}, {"_id": 0}).to_list(100)
    
    return {
        "username": user["username"],
        "name": user.get("name", user["username"]),
        "bio": user.get("bio"),
        "avatar": user.get("avatar"),
        "links": links,
        "socials": socials
    }

# Links routes with reordering
@api_router.get("/links")
async def get_links(request: Request):
    user = await get_current_user(request)
    links = await db.links.find({"user_id": user["_id"]}).sort("order", 1).to_list(100)
    return [{"id": str(link["_id"]), **{k: v for k, v in link.items() if k != "_id"}} for link in links]

@api_router.post("/links")
async def create_link(data: LinkCreate, request: Request):
    user = await get_current_user(request)
    max_link = await db.links.find_one({"user_id": user["_id"]}, sort=[("order", -1)])
    next_order = (max_link["order"] + 1) if max_link else 0
    
    link_doc = {
        "user_id": user["_id"],
        "title": data.title,
        "url": data.url,
        "icon": data.icon,
        "enabled": data.enabled,
        "order": next_order,
        "clicks": 0,
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.links.insert_one(link_doc)
    return {"id": str(result.inserted_id), **{k: v for k, v in link_doc.items() if k != "_id"}}

@api_router.put("/links/{link_id}")
async def update_link(link_id: str, data: LinkUpdate, request: Request):
    user = await get_current_user(request)
    update_data = {k: v for k, v in data.model_dump().items() if v is not None}
    if update_data:
        await db.links.update_one(
            {"_id": ObjectId(link_id), "user_id": user["_id"]},
            {"$set": update_data}
        )
    link = await db.links.find_one({"_id": ObjectId(link_id)})
    return {"id": str(link["_id"]), **{k: v for k, v in link.items() if k != "_id"}}

@api_router.delete("/links/{link_id}")
async def delete_link(link_id: str, request: Request):
    user = await get_current_user(request)
    await db.links.delete_one({"_id": ObjectId(link_id), "user_id": user["_id"]})
    return {"message": "Link deleted"}

@api_router.post("/links/reorder")
async def reorder_links(data: LinkReorder, request: Request):
    user = await get_current_user(request)
    
    for index, link_id in enumerate(data.link_ids):
        await db.links.update_one(
            {"_id": ObjectId(link_id), "user_id": user["_id"]},
            {"$set": {"order": index}}
        )
    
    return {"message": "Links reordered"}

@api_router.post("/links/{link_id}/click")
async def track_link_click(link_id: str):
    await db.links.update_one({"_id": ObjectId(link_id)}, {"$inc": {"clicks": 1}})
    link = await db.links.find_one({"_id": ObjectId(link_id)})
    if link:
        await db.users.update_one({"_id": ObjectId(link["user_id"])}, {"$inc": {"total_clicks": 1}})
    return {"message": "Click tracked"}

# Socials routes
@api_router.get("/socials")
async def get_socials(request: Request):
    user = await get_current_user(request)
    socials = await db.socials.find({"user_id": user["_id"]}).to_list(100)
    return [{"id": str(s["_id"]), **{k: v for k, v in s.items() if k != "_id"}} for s in socials]

@api_router.post("/socials")
async def create_social(data: SocialCreate, request: Request):
    user = await get_current_user(request)
    social_doc = {
        "user_id": user["_id"],
        "platform": data.platform,
        "username": data.username,
        "url": data.url,
        "enabled": data.enabled,
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.socials.insert_one(social_doc)
    return {"id": str(result.inserted_id), **{k: v for k, v in social_doc.items() if k != "_id"}}

@api_router.delete("/socials/{social_id}")
async def delete_social(social_id: str, request: Request):
    user = await get_current_user(request)
    await db.socials.delete_one({"_id": ObjectId(social_id), "user_id": user["_id"]})
    return {"message": "Social deleted"}

# Pages routes
@api_router.get("/pages")
async def get_pages(request: Request):
    user = await get_current_user(request)
    pages = await db.pages.find({"user_id": user["_id"]}).to_list(100)
    return [{"id": str(p["_id"]), **{k: v for k, v in p.items() if k != "_id"}} for p in pages]

@api_router.post("/pages")
async def create_page(data: PageCreate, request: Request):
    user = await get_current_user(request)
    page_doc = {
        "user_id": user["_id"],
        "title": data.title,
        "slug": data.slug,
        "content": data.content,
        "enabled": data.enabled,
        "created_at": datetime.now(timezone.utc)
    }
    result = await db.pages.insert_one(page_doc)
    return {"id": str(result.inserted_id), **{k: v for k, v in page_doc.items() if k != "_id"}}

@api_router.delete("/pages/{page_id}")
async def delete_page(page_id: str, request: Request):
    user = await get_current_user(request)
    await db.pages.delete_one({"_id": ObjectId(page_id), "user_id": user["_id"]})
    return {"message": "Page deleted"}

# Templates routes
@api_router.get("/templates")
async def get_templates():
    templates = [
        {"id": "1", "name": "Minimal Dark", "preview_image": "https://images.unsplash.com/photo-1557683316-973673baf926?w=300", "colors": {"primary": "#1a1a2e", "accent": "#e94560"}, "is_premium": False},
        {"id": "2", "name": "Neon Glow", "preview_image": "https://images.unsplash.com/photo-1550745165-9bc0b252726f?w=300", "colors": {"primary": "#0f0f23", "accent": "#00ff88"}, "is_premium": False},
        {"id": "3", "name": "Ocean Blue", "preview_image": "https://images.unsplash.com/photo-1507400492013-162706c8c05e?w=300", "colors": {"primary": "#0a192f", "accent": "#64ffda"}, "is_premium": False},
        {"id": "4", "name": "Sunset Vibes", "preview_image": "https://images.unsplash.com/photo-1495616811223-4d98c6e9c869?w=300", "colors": {"primary": "#2d1b69", "accent": "#ff6b6b"}, "is_premium": True},
        {"id": "5", "name": "Cyber Punk", "preview_image": "https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=300", "colors": {"primary": "#1a0a2e", "accent": "#ff00ff"}, "is_premium": True},
        {"id": "6", "name": "Forest Green", "preview_image": "https://images.unsplash.com/photo-1441974231531-c6227db76b6e?w=300", "colors": {"primary": "#1b2f1b", "accent": "#4ade80"}, "is_premium": True},
    ]
    return templates

@api_router.post("/templates/{template_id}/apply")
async def apply_template(template_id: str, request: Request):
    user = await get_current_user(request)
    templates = {
        "1": {"theme": "minimal-dark", "colors": {"primary": "#1a1a2e", "accent": "#e94560"}},
        "2": {"theme": "neon-glow", "colors": {"primary": "#0f0f23", "accent": "#00ff88"}},
        "3": {"theme": "ocean-blue", "colors": {"primary": "#0a192f", "accent": "#64ffda"}},
    }
    template = templates.get(template_id)
    if not template:
        raise HTTPException(status_code=404, detail="Template not found or premium required")
    
    await db.users.update_one({"_id": ObjectId(user["_id"])}, {"$set": {"theme": template}})
    return {"message": "Template applied"}

# Badges routes
@api_router.get("/badges")
async def get_badges(request: Request):
    user = await get_current_user(request)
    user_badges = await db.user_badges.find({"user_id": user["_id"]}).to_list(100)
    unlocked_ids = {b["badge_id"] for b in user_badges}
    
    all_badges = [
        {"id": "1", "name": "Early Bird", "icon": "bird", "description": "Joined in the first 10,000 users"},
        {"id": "2", "name": "Social Butterfly", "icon": "butterfly", "description": "Added 5+ social links"},
        {"id": "3", "name": "Popular", "icon": "star", "description": "Reached 100 profile views"},
        {"id": "4", "name": "Link Master", "icon": "link", "description": "Created 10+ links"},
        {"id": "5", "name": "Verified", "icon": "check-circle", "description": "Verified your account"},
        {"id": "6", "name": "Premium", "icon": "crown", "description": "Subscribed to premium"},
    ]
    
    return [{"unlocked": b["id"] in unlocked_ids, **b} for b in all_badges]

# Inventory routes
@api_router.get("/inventory")
async def get_inventory(request: Request):
    user = await get_current_user(request)
    items = await db.inventory.find({"user_id": user["_id"]}).to_list(100)
    if not items:
        default_items = [
            {"id": "1", "name": "Default Avatar Frame", "type": "frame", "icon": "frame", "description": "A simple avatar frame", "equipped": True},
            {"id": "2", "name": "Starter Badge", "type": "badge", "icon": "badge", "description": "Your first badge", "equipped": False},
        ]
        return default_items
    return [{"id": str(i["_id"]), **{k: v for k, v in i.items() if k != "_id"}} for i in items]

# Analytics routes
@api_router.get("/analytics")
async def get_analytics(request: Request):
    user = await get_current_user(request)
    
    thirty_days_ago = datetime.now(timezone.utc) - timedelta(days=30)
    views = await db.analytics.find({
        "user_id": user["_id"],
        "type": "view",
        "created_at": {"$gte": thirty_days_ago}
    }).to_list(1000)
    
    view_counts = {}
    for v in views:
        date_str = v["created_at"].strftime("%Y-%m-%d") if isinstance(v["created_at"], datetime) else v["created_at"][:10]
        view_counts[date_str] = view_counts.get(date_str, 0) + 1
    
    chart_data = []
    for i in range(30):
        date = (datetime.now(timezone.utc) - timedelta(days=29-i)).strftime("%Y-%m-%d")
        chart_data.append({"date": date, "views": view_counts.get(date, 0)})
    
    links = await db.links.find({"user_id": user["_id"]}).to_list(100)
    link_stats = [{"title": l["title"], "clicks": l.get("clicks", 0)} for l in links]
    
    return {
        "total_views": user.get("total_views", 0),
        "total_clicks": user.get("total_clicks", 0),
        "views_chart": chart_data,
        "link_stats": sorted(link_stats, key=lambda x: x["clicks"], reverse=True)[:5],
        "top_countries": [
            {"country": "United States", "views": 45},
            {"country": "United Kingdom", "views": 23},
            {"country": "Germany", "views": 18},
            {"country": "France", "views": 12},
            {"country": "Canada", "views": 8},
        ],
        "top_referrers": [
            {"source": "Direct", "views": 67},
            {"source": "Twitter", "views": 23},
            {"source": "Discord", "views": 15},
            {"source": "Instagram", "views": 8},
        ]
    }

# Health check
@api_router.get("/")
async def root():
    return {"message": "BioLink Dashboard API"}

# Include routers
app.include_router(auth_router)
app.include_router(api_router)

# CORS - Allow all origins for OAuth flow
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Startup events
@app.on_event("startup")
async def startup_db_client():
    try:
        init_storage()
        logger.info("Storage initialized")
    except Exception as e:
        logger.error(f"Storage init failed: {e}")
    
    await db.users.create_index("email", unique=True)
    await db.users.create_index("username", unique=True)
    await db.users.create_index("discord_id", sparse=True)
    await db.login_attempts.create_index("identifier")
    await db.links.create_index([("user_id", 1), ("order", 1)])
    await db.user_sessions.create_index("session_token")
    await db.files.create_index([("user_id", 1), ("type", 1)])
    
    counter = await db.counters.find_one({"_id": "user_uid"})
    if not counter:
        await db.counters.insert_one({"_id": "user_uid", "seq": 1000})
    
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@example.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    existing = await db.users.find_one({"email": admin_email})
    
    if existing is None:
        counter = await db.counters.find_one_and_update(
            {"_id": "user_uid"},
            {"$inc": {"seq": 1}},
            return_document=True
        )
        hashed = hash_password(admin_password)
        await db.users.insert_one({
            "email": admin_email,
            "password_hash": hashed,
            "name": "Admin",
            "username": "admin",
            "role": "admin",
            "uid": counter["seq"],
            "total_views": 156,
            "total_clicks": 42,
            "discord_connected": False,
            "coins": 1000,
            "bio": "Dashboard Administrator",
            "created_at": datetime.now(timezone.utc)
        })
        logger.info(f"Admin user created: {admin_email}")
    elif existing.get("password_hash") and not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password)}}
        )
        logger.info("Admin password updated")
    
    Path("/app/memory").mkdir(exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write(f"# Test Credentials\n\n")
        f.write(f"## Admin Account\n")
        f.write(f"- Email: {admin_email}\n")
        f.write(f"- Password: {admin_password}\n")
        f.write(f"- Role: admin\n\n")
        f.write(f"## Auth Endpoints\n")
        f.write(f"- POST /api/auth/register\n")
        f.write(f"- POST /api/auth/login\n")
        f.write(f"- POST /api/auth/logout\n")
        f.write(f"- GET /api/auth/me\n")
        f.write(f"- POST /api/auth/refresh\n")
        f.write(f"- GET /api/auth/discord/url (Discord OAuth URL)\n")
        f.write(f"- POST /api/auth/discord/callback (Discord OAuth callback)\n\n")
        f.write(f"## Public Profile\n")
        f.write(f"- GET /api/u/{{username}}\n")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

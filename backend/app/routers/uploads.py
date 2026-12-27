import os
import uuid
from pathlib import Path
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile
from ..auth import require_roles
from ..models import User

router = APIRouter(prefix="/api/uploads", tags=["uploads"])

UPLOAD_DIR = Path(os.getenv("UPLOAD_DIR", "/app/uploads"))
ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp"}


@router.post("/menu-image")
def upload_menu_image(
    file: UploadFile = File(...),
    _: User = Depends(require_roles("admin")),
):
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_EXTS:
        raise HTTPException(status_code=400, detail="Only JPG, PNG, or WEBP allowed")

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"{uuid.uuid4().hex}{ext}"
    target = UPLOAD_DIR / filename

    content = file.file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")

    target.write_bytes(content)
    return {"url": f"/uploads/{filename}"}

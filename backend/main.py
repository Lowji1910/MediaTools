"""
Image Processing & Media Tools - FastAPI Backend
Main application entry point with all API endpoints
"""

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse
import uvicorn
import os
import tempfile
import base64
from io import BytesIO
from typing import Optional
import json

# Import services
from services.background_remover import remove_background
from services.image_enhancer import enhance_image
from services.image_filters import apply_filter, get_available_filters
from services.human_detector import detect_humans
from services.object_remover import remove_object
from services.watermark_remover import remove_watermark
from services.media_downloader import download_media, get_media_info
from services.video_processor import process_video_watermark

app = FastAPI(
    title="Image Processing & Media Tools API",
    description="AI-powered image processing and media download API",
    version="1.0.0"
)

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Temp directory for processed files
TEMP_DIR = tempfile.gettempdir()
UPLOAD_DIR = os.path.join(TEMP_DIR, "media_tools_uploads")
os.makedirs(UPLOAD_DIR, exist_ok=True)


@app.get("/")
async def root():
    return {"message": "Image Processing & Media Tools API", "status": "running"}


@app.get("/health")
async def health_check():
    return {"status": "healthy"}


# ==================== IMAGE PROCESSING ENDPOINTS ====================

@app.post("/api/remove-bg")
async def api_remove_background(file: UploadFile = File(...)):
    """Remove background from image using AI (rembg)"""
    try:
        contents = await file.read()
        result = remove_background(contents)
        return {
            "success": True,
            "image": base64.b64encode(result).decode("utf-8"),
            "format": "png"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/enhance")
async def api_enhance_image(
    file: UploadFile = File(...),
    operation: str = Form("sharpen"),
    intensity: float = Form(1.0)
):
    """Enhance image: sharpen, denoise, contrast, brightness"""
    try:
        contents = await file.read()
        result = enhance_image(contents, operation, intensity)
        return {
            "success": True,
            "image": base64.b64encode(result).decode("utf-8"),
            "format": "png"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/filters")
async def api_get_filters():
    """Get list of available image filters"""
    return {"success": True, "filters": get_available_filters()}


@app.post("/api/filter")
async def api_apply_filter(
    file: UploadFile = File(...),
    filter_name: str = Form(...),
    intensity: float = Form(1.0)
):
    """Apply a filter to image"""
    try:
        contents = await file.read()
        result = apply_filter(contents, filter_name, intensity)
        return {
            "success": True,
            "image": base64.b64encode(result).decode("utf-8"),
            "format": "png"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/detect-human")
async def api_detect_humans(file: UploadFile = File(...)):
    """Detect humans in image using YOLOv8 with enhanced pose detection"""
    try:
        from services.human_detector import detect_humans_enhanced
        contents = await file.read()
        result = detect_humans_enhanced(contents)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/remove-humans")
async def api_remove_humans(
    file: UploadFile = File(...),
    person_ids: str = Form(...)
):
    """Remove selected humans from image"""
    try:
        from services.human_detector import remove_selected_humans
        contents = await file.read()
        # Parse person IDs from JSON string
        ids = json.loads(person_ids)
        result = remove_selected_humans(contents, ids)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/remove-object")
async def api_remove_object(
    file: UploadFile = File(...),
    mask: str = Form(...)
):
    """Remove object from image using AI inpainting"""
    try:
        contents = await file.read()
        mask_data = base64.b64decode(mask)
        result = remove_object(contents, mask_data)
        return {
            "success": True,
            "image": base64.b64encode(result).decode("utf-8"),
            "format": "png"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/remove-watermark")
async def api_remove_watermark(file: UploadFile = File(...)):
    """Detect and remove watermark from image"""
    try:
        contents = await file.read()
        result = remove_watermark(contents)
        return {
            "success": True,
            "image": base64.b64encode(result).decode("utf-8"),
            "format": "png"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# ==================== MEDIA DOWNLOAD ENDPOINTS ====================

@app.post("/api/media/info")
async def api_get_media_info(url: str = Form(...)):
    """Get information about media from URL (video/audio)"""
    try:
        info = get_media_info(url)
        return {"success": True, "info": info}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/media/download")
async def api_download_media(
    url: str = Form(...),
    format_type: str = Form("video"),
    quality: str = Form("best"),
    remove_watermark: bool = Form(True)
):
    """Download media from URL (TikTok, YouTube, Instagram, etc.)"""
    try:
        result = download_media(url, format_type, quality, remove_watermark)
        
        if result["type"] == "file":
            return FileResponse(
                result["path"],
                filename=result["filename"],
                media_type=result["mime_type"]
            )
        else:
            return {
                "success": True,
                "data": base64.b64encode(result["data"]).decode("utf-8"),
                "filename": result["filename"],
                "mime_type": result["mime_type"]
            }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/video/remove-watermark")
async def api_video_remove_watermark(
    file: UploadFile = File(...),
    watermark_position: str = Form("auto")
):
    """Remove watermark from video using FFmpeg"""
    try:
        contents = await file.read()
        result = process_video_watermark(contents, watermark_position)
        return FileResponse(
            result["path"],
            filename=result["filename"],
            media_type="video/mp4"
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/video/boost-fps")
async def api_boost_fps(
    file: UploadFile = File(...),
    multiplier: int = Form(2)
):
    """Boost video FPS using AI frame interpolation"""
    try:
        print(f"[FPS Boost] Received file: {file.filename}, multiplier: {multiplier}")
        from services.fps_booster import boost_video_fps
        contents = await file.read()
        print(f"[FPS Boost] File size: {len(contents)} bytes")
        result = boost_video_fps(contents, multiplier)
        print(f"[FPS Boost] Processing complete: {result}")
        
        if result["type"] == "file":
            return FileResponse(
                result["path"],
                filename=result["filename"],
                media_type=result["mime_type"]
            )
        else:
            return result
    except Exception as e:
        import traceback
        print(f"[FPS Boost ERROR] {str(e)}")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/api/video/fps-options")
async def api_get_fps_options():
    """Get available FPS boost multiplier options"""
    from services.fps_booster import get_available_multipliers
    return {"success": True, "options": get_available_multipliers()}


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)

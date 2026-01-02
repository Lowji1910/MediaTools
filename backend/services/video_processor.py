"""
Video Processor Service
Uses FFmpeg for video processing and watermark removal
"""

import subprocess
import os
import tempfile
import uuid
from typing import Dict, Any, Optional, Tuple
import shutil


# Check if FFmpeg is available
def check_ffmpeg() -> bool:
    """Check if FFmpeg is installed"""
    try:
        subprocess.run(['ffmpeg', '-version'], capture_output=True, check=True)
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


FFMPEG_AVAILABLE = check_ffmpeg()

# Temp directory for processing
PROCESS_DIR = os.path.join(tempfile.gettempdir(), "video_processing")
os.makedirs(PROCESS_DIR, exist_ok=True)


def process_video_watermark(
    video_bytes: bytes,
    watermark_position: str = "auto"
) -> Dict[str, Any]:
    """
    Remove watermark from video
    
    Args:
        video_bytes: Input video as bytes
        watermark_position: 'auto', 'top-left', 'top-right', 'bottom-left', 'bottom-right', 'bottom-center'
        
    Returns:
        Dict with processed video path
    """
    if not FFMPEG_AVAILABLE:
        raise RuntimeError("FFmpeg is not installed. Please install FFmpeg first.")
    
    file_id = str(uuid.uuid4())[:8]
    input_path = os.path.join(PROCESS_DIR, f"{file_id}_input.mp4")
    output_path = os.path.join(PROCESS_DIR, f"{file_id}_output.mp4")
    
    # Write input bytes to file
    with open(input_path, 'wb') as f:
        f.write(video_bytes)
    
    try:
        # Get video dimensions
        width, height = get_video_dimensions(input_path)
        
        # Determine watermark region based on position
        if watermark_position == "auto":
            # Common watermark positions
            regions = get_common_watermark_regions(width, height)
        else:
            regions = [get_watermark_region(watermark_position, width, height)]
        
        # Apply delogo filter for each region
        remove_watermark_ffmpeg(input_path, output_path, regions)
        
        return {
            'path': output_path,
            'filename': f"processed_{file_id}.mp4",
            'mime_type': 'video/mp4'
        }
        
    except Exception as e:
        # Cleanup on error
        if os.path.exists(input_path):
            os.remove(input_path)
        raise Exception(f"Video processing failed: {str(e)}")
    finally:
        # Remove input file
        if os.path.exists(input_path):
            os.remove(input_path)


def get_video_dimensions(video_path: str) -> Tuple[int, int]:
    """Get video width and height using FFprobe"""
    cmd = [
        'ffprobe',
        '-v', 'error',
        '-select_streams', 'v:0',
        '-show_entries', 'stream=width,height',
        '-of', 'csv=s=x:p=0',
        video_path
    ]
    
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise Exception(f"FFprobe failed: {result.stderr}")
    
    dimensions = result.stdout.strip().split('x')
    return int(dimensions[0]), int(dimensions[1])


def get_common_watermark_regions(width: int, height: int) -> list:
    """Get common watermark regions for auto-detection"""
    # TikTok typically has watermark at bottom-right and sometimes top-left
    regions = [
        # Bottom-right corner (most common for TikTok)
        {
            'x': width - int(width * 0.25),
            'y': height - int(height * 0.15),
            'w': int(width * 0.25),
            'h': int(height * 0.12)
        },
        # Bottom-center (TikTok username)
        {
            'x': int(width * 0.3),
            'y': height - int(height * 0.08),
            'w': int(width * 0.4),
            'h': int(height * 0.06)
        }
    ]
    return regions


def get_watermark_region(position: str, width: int, height: int) -> Dict[str, int]:
    """Get watermark region based on position string"""
    # Watermark size as percentage of video
    w_percent = 0.25
    h_percent = 0.12
    
    w = int(width * w_percent)
    h = int(height * h_percent)
    
    positions = {
        'top-left': {'x': 0, 'y': 0, 'w': w, 'h': h},
        'top-right': {'x': width - w, 'y': 0, 'w': w, 'h': h},
        'bottom-left': {'x': 0, 'y': height - h, 'w': w, 'h': h},
        'bottom-right': {'x': width - w, 'y': height - h, 'w': w, 'h': h},
        'bottom-center': {'x': (width - w) // 2, 'y': height - h, 'w': w, 'h': h},
    }
    
    return positions.get(position, positions['bottom-right'])


def remove_watermark_ffmpeg(input_path: str, output_path: str, regions: list):
    """
    Remove watermark using FFmpeg delogo filter
    """
    if not regions:
        # Just copy the file if no regions specified
        shutil.copy(input_path, output_path)
        return
    
    # Build delogo filter chain
    filter_parts = []
    for i, region in enumerate(regions):
        delogo = f"delogo=x={region['x']}:y={region['y']}:w={region['w']}:h={region['h']}"
        filter_parts.append(delogo)
    
    filter_chain = ','.join(filter_parts)
    
    cmd = [
        'ffmpeg',
        '-i', input_path,
        '-vf', filter_chain,
        '-c:a', 'copy',
        '-y',
        output_path
    ]
    
    result = subprocess.run(cmd, capture_output=True, text=True)
    if result.returncode != 0:
        raise Exception(f"FFmpeg failed: {result.stderr}")


def blur_watermark(
    video_bytes: bytes,
    x: int, y: int, w: int, h: int,
    blur_strength: int = 10
) -> Dict[str, Any]:
    """
    Blur a specific region of video (watermark area)
    
    Args:
        video_bytes: Input video
        x, y: Top-left corner of region
        w, h: Size of region
        blur_strength: Blur amount (1-50)
        
    Returns:
        Dict with processed video path
    """
    if not FFMPEG_AVAILABLE:
        raise RuntimeError("FFmpeg is not installed")
    
    file_id = str(uuid.uuid4())[:8]
    input_path = os.path.join(PROCESS_DIR, f"{file_id}_input.mp4")
    output_path = os.path.join(PROCESS_DIR, f"{file_id}_blurred.mp4")
    
    with open(input_path, 'wb') as f:
        f.write(video_bytes)
    
    try:
        # Use boxblur filter on specific region
        blur_filter = (
            f"[0:v]split[original][blur];"
            f"[blur]crop={w}:{h}:{x}:{y},boxblur={blur_strength}[blurred];"
            f"[original][blurred]overlay={x}:{y}"
        )
        
        cmd = [
            'ffmpeg',
            '-i', input_path,
            '-filter_complex', blur_filter,
            '-c:a', 'copy',
            '-y',
            output_path
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0:
            raise Exception(f"FFmpeg failed: {result.stderr}")
        
        return {
            'path': output_path,
            'filename': f"blurred_{file_id}.mp4",
            'mime_type': 'video/mp4'
        }
    finally:
        if os.path.exists(input_path):
            os.remove(input_path)


def crop_watermark(
    video_bytes: bytes,
    crop_percent: float = 0.1,
    position: str = "bottom"
) -> Dict[str, Any]:
    """
    Crop out watermark by removing edge of video
    
    Args:
        video_bytes: Input video
        crop_percent: Percentage to crop (0.05 = 5%)
        position: 'top', 'bottom', 'left', 'right'
        
    Returns:
        Dict with cropped video path
    """
    if not FFMPEG_AVAILABLE:
        raise RuntimeError("FFmpeg is not installed")
    
    file_id = str(uuid.uuid4())[:8]
    input_path = os.path.join(PROCESS_DIR, f"{file_id}_input.mp4")
    output_path = os.path.join(PROCESS_DIR, f"{file_id}_cropped.mp4")
    
    with open(input_path, 'wb') as f:
        f.write(video_bytes)
    
    try:
        width, height = get_video_dimensions(input_path)
        
        # Calculate crop dimensions
        crop_amount = int(max(width, height) * crop_percent)
        
        if position == "top":
            crop_filter = f"crop={width}:{height - crop_amount}:0:{crop_amount}"
        elif position == "bottom":
            crop_filter = f"crop={width}:{height - crop_amount}:0:0"
        elif position == "left":
            crop_filter = f"crop={width - crop_amount}:{height}:{crop_amount}:0"
        elif position == "right":
            crop_filter = f"crop={width - crop_amount}:{height}:0:0"
        else:
            crop_filter = f"crop={width}:{height - crop_amount}:0:0"
        
        cmd = [
            'ffmpeg',
            '-i', input_path,
            '-vf', crop_filter,
            '-c:a', 'copy',
            '-y',
            output_path
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0:
            raise Exception(f"FFmpeg failed: {result.stderr}")
        
        return {
            'path': output_path,
            'filename': f"cropped_{file_id}.mp4",
            'mime_type': 'video/mp4'
        }
    finally:
        if os.path.exists(input_path):
            os.remove(input_path)


def extract_audio(video_bytes: bytes, format: str = "mp3") -> Dict[str, Any]:
    """
    Extract audio from video
    
    Args:
        video_bytes: Input video
        format: Output format (mp3, wav, aac)
        
    Returns:
        Dict with audio file path
    """
    if not FFMPEG_AVAILABLE:
        raise RuntimeError("FFmpeg is not installed")
    
    file_id = str(uuid.uuid4())[:8]
    input_path = os.path.join(PROCESS_DIR, f"{file_id}_input.mp4")
    output_path = os.path.join(PROCESS_DIR, f"{file_id}.{format}")
    
    with open(input_path, 'wb') as f:
        f.write(video_bytes)
    
    try:
        codec_map = {
            'mp3': 'libmp3lame',
            'wav': 'pcm_s16le',
            'aac': 'aac',
            'm4a': 'aac',
        }
        
        codec = codec_map.get(format, 'libmp3lame')
        
        cmd = [
            'ffmpeg',
            '-i', input_path,
            '-vn',  # No video
            '-acodec', codec,
            '-y',
            output_path
        ]
        
        result = subprocess.run(cmd, capture_output=True, text=True)
        if result.returncode != 0:
            raise Exception(f"FFmpeg failed: {result.stderr}")
        
        mime_types = {
            'mp3': 'audio/mpeg',
            'wav': 'audio/wav',
            'aac': 'audio/aac',
            'm4a': 'audio/mp4',
        }
        
        return {
            'path': output_path,
            'filename': f"audio_{file_id}.{format}",
            'mime_type': mime_types.get(format, 'audio/mpeg')
        }
    finally:
        if os.path.exists(input_path):
            os.remove(input_path)


def cleanup_processed_files(max_age_hours: int = 1):
    """Clean up old processed files"""
    import time
    
    current_time = time.time()
    max_age_seconds = max_age_hours * 3600
    
    for filename in os.listdir(PROCESS_DIR):
        filepath = os.path.join(PROCESS_DIR, filename)
        if os.path.isfile(filepath):
            file_age = current_time - os.path.getmtime(filepath)
            if file_age > max_age_seconds:
                try:
                    os.remove(filepath)
                except Exception:
                    pass

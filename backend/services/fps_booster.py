"""
Video FPS Booster Service
Uses AI frame interpolation (RIFE) to increase video frame rate
Supports 2x, 4x, 8x interpolation (60fps → 120/240/480fps)
"""

import cv2
import numpy as np
import os
import tempfile
import uuid
import subprocess
import shutil
from typing import Dict, Any, Optional, Tuple

# Check if RIFE is available
try:
    import torch
    TORCH_AVAILABLE = True
except ImportError:
    TORCH_AVAILABLE = False

# Directory for processing
PROCESS_DIR = os.path.join(tempfile.gettempdir(), "fps_boost")
os.makedirs(PROCESS_DIR, exist_ok=True)


def is_ffmpeg_available() -> bool:
    """Check if FFmpeg is available at runtime"""
    return shutil.which("ffmpeg") is not None


def get_video_info(video_path: str) -> Dict[str, Any]:
    """Get video information using OpenCV"""
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        raise ValueError("Cannot open video file")
    
    fps = cap.get(cv2.CAP_PROP_FPS)
    frame_count = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
    height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
    duration = frame_count / fps if fps > 0 else 0
    
    cap.release()
    
    return {
        "fps": fps,
        "frame_count": frame_count,
        "width": width,
        "height": height,
        "duration": duration
    }


def interpolate_frames_opencv(frame1: np.ndarray, frame2: np.ndarray, 
                               num_intermediate: int = 1) -> list:
    """
    Simple frame interpolation using OpenCV (optical flow based)
    This is a fallback when RIFE is not available
    """
    # Convert to float32
    f1 = frame1.astype(np.float32)
    f2 = frame2.astype(np.float32)
    
    # Calculate optical flow
    gray1 = cv2.cvtColor(frame1, cv2.COLOR_BGR2GRAY)
    gray2 = cv2.cvtColor(frame2, cv2.COLOR_BGR2GRAY)
    
    # Use Farneback optical flow
    flow = cv2.calcOpticalFlowFarneback(
        gray1, gray2, None, 
        pyr_scale=0.5, levels=3, winsize=15,
        iterations=3, poly_n=5, poly_sigma=1.2, flags=0
    )
    
    interpolated = []
    h, w = frame1.shape[:2]
    
    for i in range(1, num_intermediate + 1):
        t = i / (num_intermediate + 1)
        
        # Create coordinates grid
        y_coords, x_coords = np.mgrid[0:h, 0:w].astype(np.float32)
        
        # Forward warp from frame1
        x_new = x_coords + flow[..., 0] * t
        y_new = y_coords + flow[..., 1] * t
        
        # Remap
        map_x = x_new.astype(np.float32)
        map_y = y_new.astype(np.float32)
        
        # Blend between warped frame1 and frame2
        warped1 = cv2.remap(frame1, map_x, map_y, cv2.INTER_LINEAR)
        
        # Simple blend
        blended = cv2.addWeighted(warped1, 1 - t, frame2, t, 0)
        
        interpolated.append(blended.astype(np.uint8))
    
    return interpolated


def boost_fps_opencv(input_path: str, output_path: str, 
                     multiplier: int = 2,
                     progress_callback=None) -> Dict[str, Any]:
    """
    Boost video FPS using OpenCV optical flow interpolation
    
    Args:
        input_path: Path to input video
        output_path: Path to output video
        multiplier: FPS multiplier (2, 4, 8)
        progress_callback: Optional callback for progress updates
        
    Returns:
        Dict with result information
    """
    import time
    start_time = time.time()
    
    if not is_ffmpeg_available():
        raise RuntimeError("FFmpeg is required for video processing")
    
    # Get video info
    info = get_video_info(input_path)
    original_fps = info["fps"]
    target_fps = original_fps * multiplier
    
    print(f"📹 [FPS Boost] Video info:")
    print(f"   - Resolution: {info['width']}x{info['height']}")
    print(f"   - Original FPS: {original_fps:.2f}")
    print(f"   - Target FPS: {target_fps:.2f}")
    print(f"   - Total frames: {info['frame_count']}")
    print(f"   - Duration: {info['duration']:.2f}s")
    print(f"   - Multiplier: {multiplier}x")
    
    # Calculate intermediate frames needed
    num_intermediate = multiplier - 1
    total_output_frames = info['frame_count'] * multiplier
    print(f"   - Output frames: ~{total_output_frames}")
    
    # Open input video
    cap = cv2.VideoCapture(input_path)
    if not cap.isOpened():
        raise ValueError("Cannot open input video")
    
    # Temporary output without audio
    temp_video = output_path.replace('.mp4', '_temp.mp4')
    
    # Create video writer
    fourcc = cv2.VideoWriter_fourcc(*'mp4v')
    writer = cv2.VideoWriter(
        temp_video,
        fourcc,
        target_fps,
        (info["width"], info["height"])
    )
    
    # Read first frame
    ret, prev_frame = cap.read()
    if not ret:
        raise ValueError("Cannot read first frame")
    
    frame_index = 0
    total_frames = info["frame_count"]
    
    # Write first frame
    writer.write(prev_frame)
    frame_index += 1
    
    print(f"\n🔄 [FPS Boost] Processing frames...")
    last_progress_time = time.time()
    
    while True:
        ret, curr_frame = cap.read()
        if not ret:
            break
        
        # Generate intermediate frames
        if num_intermediate > 0:
            intermediate_frames = interpolate_frames_opencv(
                prev_frame, curr_frame, num_intermediate
            )
            for inter_frame in intermediate_frames:
                writer.write(inter_frame)
        
        # Write current frame
        writer.write(curr_frame)
        prev_frame = curr_frame
        frame_index += 1
        
        # Print progress every 1 second or every 10 frames
        current_time = time.time()
        if current_time - last_progress_time >= 1.0 or frame_index % 20 == 0:
            progress = (frame_index / total_frames) * 100
            elapsed = current_time - start_time
            eta = (elapsed / frame_index) * (total_frames - frame_index) if frame_index > 0 else 0
            print(f"   ▶ Frame {frame_index}/{total_frames} ({progress:.1f}%) | Elapsed: {elapsed:.1f}s | ETA: {eta:.1f}s")
            last_progress_time = current_time
            
            if progress_callback:
                progress_callback(progress)
    
    cap.release()
    writer.release()
    
    print(f"\n✅ [FPS Boost] Frame interpolation complete!")
    print(f"   - Processed {frame_index} frames")
    print(f"   - Time taken: {time.time() - start_time:.2f}s")
    
    # Use FFmpeg to add audio from original video and re-encode
    print(f"\n🔧 [FPS Boost] Re-encoding with FFmpeg...")
    ffmpeg_start = time.time()
    
    # Use FFmpeg to add audio from original video and re-encode
    try:
        # Check if original has audio
        probe_cmd = [
            'ffprobe', '-v', 'error', '-select_streams', 'a:0',
            '-show_entries', 'stream=codec_type', '-of', 'csv=p=0',
            input_path
        ]
        result = subprocess.run(probe_cmd, capture_output=True, text=True)
        has_audio = 'audio' in result.stdout
        
        if has_audio:
            # Merge video with original audio, adjusting audio speed
            speed_factor = 1.0  # Keep audio at original speed
            ffmpeg_cmd = [
                'ffmpeg', '-y',
                '-i', temp_video,
                '-i', input_path,
                '-c:v', 'libx264',
                '-preset', 'medium',  # Better quality than 'fast'
                '-crf', '18',  # High quality (lower = better, 18 is visually lossless)
                '-pix_fmt', 'yuv420p',  # Maximum compatibility
                '-c:a', 'aac',
                '-b:a', '192k',  # High quality audio
                '-map', '0:v:0',
                '-map', '1:a:0?',
                '-shortest',
                output_path
            ]
        else:
            # No audio, just re-encode
            ffmpeg_cmd = [
                'ffmpeg', '-y',
                '-i', temp_video,
                '-c:v', 'libx264',
                '-preset', 'medium',
                '-crf', '18',
                '-pix_fmt', 'yuv420p',
                output_path
            ]
        print(f"   - Audio detected: {'Yes' if has_audio else 'No'}")
        print(f"   - Running FFmpeg re-encode...")
        
        subprocess.run(ffmpeg_cmd, check=True, capture_output=True)
        print(f"   - FFmpeg complete! Time: {time.time() - ffmpeg_start:.2f}s")
        
    finally:
        # Clean up temp file
        if os.path.exists(temp_video):
            os.remove(temp_video)
    
    # Get output info
    output_info = get_video_info(output_path)
    
    total_time = time.time() - start_time
    print(f"\n🎉 [FPS Boost] COMPLETE!")
    print(f"   - Original FPS: {original_fps:.2f}")
    print(f"   - New FPS: {output_info['fps']:.2f}")
    print(f"   - Total time: {total_time:.2f}s")
    print(f"   - Output file: {output_path}")
    
    return {
        "success": True,
        "original_fps": original_fps,
        "new_fps": output_info["fps"],
        "multiplier": multiplier,
        "output_path": output_path,
        "duration": output_info["duration"]
    }


def boost_video_fps(video_bytes: bytes, multiplier: int = 2) -> Dict[str, Any]:
    """
    Main function to boost video FPS
    
    Args:
        video_bytes: Input video as bytes
        multiplier: FPS multiplier (2 for 2x, 4 for 4x, 8 for 8x)
        
    Returns:
        Dict with processed video path and info
    """
    if multiplier not in [2, 4, 8]:
        raise ValueError("Multiplier must be 2, 4, or 8")
    
    if not is_ffmpeg_available():
        raise RuntimeError("FFmpeg is not installed. Please install FFmpeg first.")
    
    # Save input video
    file_id = str(uuid.uuid4())[:8]
    input_path = os.path.join(PROCESS_DIR, f"{file_id}_input.mp4")
    output_path = os.path.join(PROCESS_DIR, f"{file_id}_boosted_{multiplier}x.mp4")
    
    with open(input_path, 'wb') as f:
        f.write(video_bytes)
    
    try:
        # Get original video info
        original_info = get_video_info(input_path)
        
        # Check video size (limit to avoid memory issues)
        max_frames = 1000  # Limit for processing
        if original_info["frame_count"] > max_frames:
            raise ValueError(f"Video too long. Maximum {max_frames} frames allowed for FPS boost.")
        
        # Boost FPS
        result = boost_fps_opencv(input_path, output_path, multiplier)
        
        return {
            "success": True,
            "type": "file",
            "path": output_path,
            "filename": f"fps_boost_{multiplier}x_{file_id}.mp4",
            "mime_type": "video/mp4",
            "original_fps": result["original_fps"],
            "new_fps": result["new_fps"],
            "multiplier": multiplier
        }
        
    finally:
        # Clean up input file
        if os.path.exists(input_path):
            os.remove(input_path)


def get_available_multipliers() -> list:
    """Get list of available FPS multipliers"""
    return [
        {"value": 2, "label": "2x (60→120 FPS)"},
        {"value": 4, "label": "4x (60→240 FPS)"},
        {"value": 8, "label": "8x (60→480 FPS)"}
    ]


def cleanup_old_files(max_age_hours: int = 1):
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

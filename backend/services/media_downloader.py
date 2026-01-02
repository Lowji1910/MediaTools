"""
Media Downloader Service
Uses yt-dlp for downloading videos/audio from various platforms
Supports TikTok, YouTube, Instagram, Facebook, Twitter, SoundCloud, etc.
"""

import yt_dlp
import os
import tempfile
import uuid
from typing import Dict, Any, Optional
import re


# Temp directory for downloads
DOWNLOAD_DIR = os.path.join(tempfile.gettempdir(), "media_downloads")
os.makedirs(DOWNLOAD_DIR, exist_ok=True)


def get_media_info(url: str) -> Dict[str, Any]:
    """
    Get information about media from URL without downloading
    
    Args:
        url: URL of the video/audio
        
    Returns:
        Dict with media information
    """
    ydl_opts = {
        'quiet': True,
        'no_warnings': True,
        'extract_flat': False,
    }
    
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        try:
            info = ydl.extract_info(url, download=False)
            
            # Get available formats
            formats = []
            if 'formats' in info:
                for f in info['formats']:
                    format_info = {
                        'format_id': f.get('format_id'),
                        'ext': f.get('ext'),
                        'resolution': f.get('resolution', 'audio only'),
                        'filesize': f.get('filesize'),
                        'vcodec': f.get('vcodec'),
                        'acodec': f.get('acodec'),
                    }
                    # Add quality label
                    if f.get('height'):
                        format_info['quality'] = f"{f.get('height')}p"
                    formats.append(format_info)
            
            return {
                'title': info.get('title'),
                'description': info.get('description', '')[:500],
                'duration': info.get('duration'),
                'uploader': info.get('uploader'),
                'thumbnail': info.get('thumbnail'),
                'view_count': info.get('view_count'),
                'like_count': info.get('like_count'),
                'upload_date': info.get('upload_date'),
                'platform': detect_platform(url),
                'formats': formats[:10],  # Limit to 10 formats
                'url': url
            }
        except Exception as e:
            raise Exception(f"Failed to get media info: {str(e)}")


def download_media(
    url: str,
    format_type: str = "video",
    quality: str = "best",
    remove_watermark: bool = True
) -> Dict[str, Any]:
    """
    Download media from URL
    
    Args:
        url: URL of the video/audio
        format_type: 'video', 'audio', or 'both'
        quality: 'best', '1080p', '720p', '480p', '360p', or 'worst'
        remove_watermark: Whether to download without watermark (TikTok)
        
    Returns:
        Dict with file path and metadata
    """
    platform = detect_platform(url)
    
    # Generate unique filename
    file_id = str(uuid.uuid4())[:8]
    
    # Configure yt-dlp options based on parameters
    ydl_opts = get_download_options(format_type, quality, platform, file_id, remove_watermark)
    
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        try:
            info = ydl.extract_info(url, download=True)
            
            # Get the downloaded file path
            if format_type == "audio":
                filename = f"{file_id}.mp3"
                mime_type = "audio/mpeg"
            else:
                filename = f"{file_id}.mp4"
                mime_type = "video/mp4"
            
            filepath = os.path.join(DOWNLOAD_DIR, filename)
            
            # Find the actual downloaded file
            for f in os.listdir(DOWNLOAD_DIR):
                if f.startswith(file_id):
                    filepath = os.path.join(DOWNLOAD_DIR, f)
                    if f.endswith('.mp3') or f.endswith('.m4a') or f.endswith('.wav'):
                        mime_type = "audio/mpeg"
                    break
            
            return {
                'type': 'file',
                'path': filepath,
                'filename': f"{sanitize_filename(info.get('title', 'download'))}.{filepath.split('.')[-1]}",
                'mime_type': mime_type,
                'title': info.get('title'),
                'duration': info.get('duration'),
                'platform': platform
            }
            
        except Exception as e:
            raise Exception(f"Download failed: {str(e)}")


def get_download_options(
    format_type: str,
    quality: str,
    platform: str,
    file_id: str,
    remove_watermark: bool
) -> Dict[str, Any]:
    """Get yt-dlp options based on parameters"""
    
    opts = {
        'quiet': True,
        'no_warnings': True,
        'outtmpl': os.path.join(DOWNLOAD_DIR, f'{file_id}.%(ext)s'),
        'overwrites': True,
        'nocheckcertificate': True,
        'ignoreerrors': False,
        'no_color': True,
        'retries': 3,
        'fragment_retries': 3,
    }
    
    # Format selection
    if format_type == "audio":
        opts['format'] = 'bestaudio/best'
        opts['postprocessors'] = [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': 'mp3',
            'preferredquality': '192',
        }]
    else:
        # Video format with proper merging
        if quality == "best":
            # Prefer mp4, merge with bestaudio if needed
            format_str = 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best[ext=mp4]/best'
        elif quality == "1080p":
            format_str = 'bestvideo[height<=1080][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=1080]+bestaudio/best[height<=1080]'
        elif quality == "720p":
            format_str = 'bestvideo[height<=720][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=720]+bestaudio/best[height<=720]'
        elif quality == "480p":
            format_str = 'bestvideo[height<=480][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=480]+bestaudio/best[height<=480]'
        elif quality == "360p":
            format_str = 'bestvideo[height<=360][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=360]+bestaudio/best[height<=360]'
        else:
            format_str = 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/bestvideo+bestaudio/best'
        
        opts['format'] = format_str
        # Force merge output to mp4 for compatibility
        opts['merge_output_format'] = 'mp4'
        # Add FFmpeg postprocessor to ensure proper encoding
        opts['postprocessors'] = [{
            'key': 'FFmpegVideoConvertor',
            'preferedformat': 'mp4',
        }]
    
    # Platform-specific options
    if platform == "tiktok" and remove_watermark:
        # TikTok: try watermark-free versions first
        opts['format'] = 'download_addr/play_addr/best[ext=mp4]/best'
        opts.pop('merge_output_format', None)
        opts.pop('postprocessors', None)
    
    return opts


def detect_platform(url: str) -> str:
    """Detect the platform from URL"""
    url_lower = url.lower()
    
    if 'tiktok.com' in url_lower or 'vm.tiktok.com' in url_lower:
        return 'tiktok'
    elif 'youtube.com' in url_lower or 'youtu.be' in url_lower:
        return 'youtube'
    elif 'instagram.com' in url_lower:
        return 'instagram'
    elif 'facebook.com' in url_lower or 'fb.watch' in url_lower:
        return 'facebook'
    elif 'twitter.com' in url_lower or 'x.com' in url_lower:
        return 'twitter'
    elif 'soundcloud.com' in url_lower:
        return 'soundcloud'
    elif 'spotify.com' in url_lower:
        return 'spotify'
    elif 'vimeo.com' in url_lower:
        return 'vimeo'
    else:
        return 'unknown'


def sanitize_filename(filename: str) -> str:
    """Remove invalid characters from filename"""
    # Remove invalid characters
    invalid_chars = '<>:"/\\|?*'
    for char in invalid_chars:
        filename = filename.replace(char, '')
    
    # Limit length
    if len(filename) > 100:
        filename = filename[:100]
    
    return filename.strip() or 'download'


def download_audio_only(url: str, format: str = "mp3") -> Dict[str, Any]:
    """
    Download audio only from video
    
    Args:
        url: Video URL
        format: Output format (mp3, wav, m4a)
        
    Returns:
        Dict with file path
    """
    file_id = str(uuid.uuid4())[:8]
    
    codec_map = {
        'mp3': ('mp3', '320'),
        'wav': ('wav', None),
        'm4a': ('m4a', '256'),
    }
    
    codec, quality = codec_map.get(format, ('mp3', '320'))
    
    ydl_opts = {
        'quiet': True,
        'format': 'bestaudio/best',
        'outtmpl': os.path.join(DOWNLOAD_DIR, f'{file_id}.%(ext)s'),
        'postprocessors': [{
            'key': 'FFmpegExtractAudio',
            'preferredcodec': codec,
        }],
    }
    
    if quality:
        ydl_opts['postprocessors'][0]['preferredquality'] = quality
    
    with yt_dlp.YoutubeDL(ydl_opts) as ydl:
        info = ydl.extract_info(url, download=True)
        
        filepath = os.path.join(DOWNLOAD_DIR, f"{file_id}.{codec}")
        
        return {
            'type': 'file',
            'path': filepath,
            'filename': f"{sanitize_filename(info.get('title', 'audio'))}.{codec}",
            'mime_type': f"audio/{codec}",
            'title': info.get('title'),
            'duration': info.get('duration')
        }


def cleanup_old_files(max_age_hours: int = 1):
    """Clean up old downloaded files"""
    import time
    
    current_time = time.time()
    max_age_seconds = max_age_hours * 3600
    
    for filename in os.listdir(DOWNLOAD_DIR):
        filepath = os.path.join(DOWNLOAD_DIR, filename)
        if os.path.isfile(filepath):
            file_age = current_time - os.path.getmtime(filepath)
            if file_age > max_age_seconds:
                try:
                    os.remove(filepath)
                except Exception:
                    pass

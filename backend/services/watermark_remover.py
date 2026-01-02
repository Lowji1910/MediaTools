"""
Watermark Remover Service
Detect and remove watermarks from images using OpenCV and inpainting
"""

import cv2
import numpy as np
from io import BytesIO
from typing import Tuple, Optional


def remove_watermark(image_bytes: bytes) -> bytes:
    """
    Automatically detect and remove watermark from image
    
    Args:
        image_bytes: Input image as bytes
        
    Returns:
        Image with watermark removed as PNG bytes
    """
    # Load image
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    # Detect watermark regions
    watermark_mask = detect_watermark(img)
    
    if watermark_mask is None or np.sum(watermark_mask) == 0:
        # No watermark detected, return original
        _, buffer = cv2.imencode('.png', img)
        return buffer.tobytes()
    
    # Remove watermark using inpainting
    result = inpaint_watermark(img, watermark_mask)
    
    _, buffer = cv2.imencode('.png', result)
    return buffer.tobytes()


def detect_watermark(img: np.ndarray) -> Optional[np.ndarray]:
    """
    Detect watermark regions in image
    Looks for semi-transparent text/logos typically in corners
    """
    h, w = img.shape[:2]
    
    # Convert to different color spaces for analysis
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    
    # Multiple detection methods combined
    mask = np.zeros((h, w), dtype=np.uint8)
    
    # Method 1: Detect low-saturation regions (often watermarks)
    saturation = hsv[:, :, 1]
    low_sat_mask = (saturation < 30).astype(np.uint8) * 255
    
    # Method 2: Edge detection for text
    edges = cv2.Canny(gray, 50, 150)
    
    # Method 3: Look in typical watermark locations (corners)
    corner_regions = [
        (0, 0, w // 4, h // 6),                    # Top-left
        (3 * w // 4, 0, w, h // 6),               # Top-right
        (0, 5 * h // 6, w // 4, h),               # Bottom-left
        (3 * w // 4, 5 * h // 6, w, h),           # Bottom-right
        (w // 3, h - h // 8, 2 * w // 3, h),      # Bottom-center
    ]
    
    for x1, y1, x2, y2 in corner_regions:
        region_edges = edges[y1:y2, x1:x2]
        region_low_sat = low_sat_mask[y1:y2, x1:x2]
        
        # Combine edges and low saturation
        combined = cv2.bitwise_and(region_edges, region_low_sat)
        
        # Dilate to connect components
        kernel = np.ones((5, 5), np.uint8)
        combined = cv2.dilate(combined, kernel, iterations=3)
        
        # Find contours
        contours, _ = cv2.findContours(combined, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        
        for contour in contours:
            area = cv2.contourArea(contour)
            # Filter by size (watermarks are typically a certain size)
            if 100 < area < (x2 - x1) * (y2 - y1) * 0.5:
                # This might be a watermark
                cv2.drawContours(mask[y1:y2, x1:x2], [contour], -1, 255, -1)
    
    # Dilate mask for better coverage
    kernel = np.ones((7, 7), np.uint8)
    mask = cv2.dilate(mask, kernel, iterations=2)
    
    return mask if np.sum(mask) > 0 else None


def inpaint_watermark(img: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """
    Remove watermark using advanced inpainting
    """
    # Use Navier-Stokes based inpainting for larger areas
    # and Telea for smaller areas
    
    # Determine mask size
    mask_area = np.sum(mask > 0)
    total_area = mask.shape[0] * mask.shape[1]
    
    if mask_area / total_area > 0.05:
        # Large watermark - use NS algorithm
        result = cv2.inpaint(img, mask, inpaintRadius=7, flags=cv2.INPAINT_NS)
    else:
        # Small watermark - use Telea
        result = cv2.inpaint(img, mask, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
    
    return result


def remove_watermark_manual(image_bytes: bytes, x: int, y: int, width: int, height: int) -> bytes:
    """
    Remove watermark from specified region
    
    Args:
        image_bytes: Input image
        x, y: Top-left corner of watermark region
        width, height: Size of watermark region
        
    Returns:
        Image with watermark removed
    """
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    # Create mask for specified region
    mask = np.zeros(img.shape[:2], dtype=np.uint8)
    mask[y:y+height, x:x+width] = 255
    
    # Feather the edges
    kernel = np.ones((5, 5), np.uint8)
    mask = cv2.dilate(mask, kernel, iterations=1)
    
    # Inpaint
    result = cv2.inpaint(img, mask, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
    
    _, buffer = cv2.imencode('.png', result)
    return buffer.tobytes()


def remove_text_watermark(image_bytes: bytes) -> bytes:
    """
    Specifically target and remove text watermarks
    Uses OCR-like detection to find text regions
    """
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    
    # Use morphological operations to detect text regions
    # Sobel edge detection
    sobel_x = cv2.Sobel(gray, cv2.CV_64F, 1, 0, ksize=3)
    sobel_y = cv2.Sobel(gray, cv2.CV_64F, 0, 1, ksize=3)
    sobel = np.sqrt(sobel_x**2 + sobel_y**2)
    sobel = (sobel / sobel.max() * 255).astype(np.uint8)
    
    # Threshold
    _, binary = cv2.threshold(sobel, 50, 255, cv2.THRESH_BINARY)
    
    # Morphological closing to connect text characters
    kernel_close = cv2.getStructuringElement(cv2.MORPH_RECT, (15, 3))
    closed = cv2.morphologyEx(binary, cv2.MORPH_CLOSE, kernel_close)
    
    # Find potential text regions
    contours, _ = cv2.findContours(closed, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    mask = np.zeros(img.shape[:2], dtype=np.uint8)
    h, w = img.shape[:2]
    
    for contour in contours:
        x, y, cw, ch = cv2.boundingRect(contour)
        aspect_ratio = cw / ch if ch > 0 else 0
        
        # Text watermarks typically have specific aspect ratios and positions
        if (aspect_ratio > 2 and aspect_ratio < 20 and
            (y < h * 0.15 or y > h * 0.85 or x < w * 0.15 or x > w * 0.85)):
            cv2.rectangle(mask, (x, y), (x + cw, y + ch), 255, -1)
    
    if np.sum(mask) > 0:
        # Dilate mask
        kernel = np.ones((5, 5), np.uint8)
        mask = cv2.dilate(mask, kernel, iterations=2)
        
        # Inpaint
        result = cv2.inpaint(img, mask, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
    else:
        result = img
    
    _, buffer = cv2.imencode('.png', result)
    return buffer.tobytes()

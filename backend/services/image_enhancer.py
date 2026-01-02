"""
Image Enhancer Service
Provides various image enhancement operations using OpenCV and PIL
"""

import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter
from io import BytesIO


def enhance_image(image_bytes: bytes, operation: str, intensity: float = 1.0) -> bytes:
    """
    Enhance image with various operations
    
    Args:
        image_bytes: Input image as bytes
        operation: Enhancement operation (sharpen, denoise, contrast, brightness, auto)
        intensity: Strength of enhancement (0.0 to 2.0)
        
    Returns:
        Enhanced image as PNG bytes
    """
    # Load image
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    if operation == "sharpen":
        img = sharpen_image(img, intensity)
    elif operation == "denoise":
        img = denoise_image(img, intensity)
    elif operation == "contrast":
        img = adjust_contrast(img, intensity)
    elif operation == "brightness":
        img = adjust_brightness(img, intensity)
    elif operation == "auto":
        img = auto_enhance(img)
    elif operation == "hdr":
        img = apply_hdr(img, intensity)
    elif operation == "clarity":
        img = enhance_clarity(img, intensity)
    else:
        raise ValueError(f"Unknown operation: {operation}")
    
    # Convert back to bytes
    _, buffer = cv2.imencode('.png', img)
    return buffer.tobytes()


def sharpen_image(img: np.ndarray, intensity: float) -> np.ndarray:
    """Apply unsharp masking for sharpening"""
    # Gaussian blur
    blurred = cv2.GaussianBlur(img, (0, 0), 3)
    
    # Unsharp mask
    sharpened = cv2.addWeighted(img, 1 + intensity, blurred, -intensity, 0)
    
    return sharpened


def denoise_image(img: np.ndarray, intensity: float) -> np.ndarray:
    """Remove noise using Non-local Means Denoising"""
    h = int(10 * intensity)
    if len(img.shape) == 3:
        return cv2.fastNlMeansDenoisingColored(img, None, h, h, 7, 21)
    return cv2.fastNlMeansDenoising(img, None, h, 7, 21)


def adjust_contrast(img: np.ndarray, intensity: float) -> np.ndarray:
    """Adjust image contrast"""
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    
    # Apply CLAHE (Contrast Limited Adaptive Histogram Equalization)
    clahe = cv2.createCLAHE(clipLimit=2.0 * intensity, tileGridSize=(8, 8))
    l = clahe.apply(l)
    
    lab = cv2.merge([l, a, b])
    return cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)


def adjust_brightness(img: np.ndarray, intensity: float) -> np.ndarray:
    """Adjust image brightness"""
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    h, s, v = cv2.split(hsv)
    
    # Adjust value channel
    value = int((intensity - 1) * 50)
    v = cv2.add(v, value)
    v = np.clip(v, 0, 255).astype(np.uint8)
    
    hsv = cv2.merge([h, s, v])
    return cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)


def auto_enhance(img: np.ndarray) -> np.ndarray:
    """Automatic image enhancement"""
    # Denoise
    img = cv2.fastNlMeansDenoisingColored(img, None, 5, 5, 7, 21)
    
    # Auto contrast
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l = clahe.apply(l)
    lab = cv2.merge([l, a, b])
    img = cv2.cvtColor(lab, cv2.COLOR_LAB2BGR)
    
    # Slight sharpening
    kernel = np.array([[-1, -1, -1], [-1, 9, -1], [-1, -1, -1]])
    img = cv2.filter2D(img, -1, kernel * 0.3 + np.eye(3) * 0.7)
    
    return img


def apply_hdr(img: np.ndarray, intensity: float) -> np.ndarray:
    """Apply HDR-like effect"""
    # Create HDR effect using detail enhancement
    hdr = cv2.detailEnhance(img, sigma_s=12, sigma_r=0.15 * intensity)
    
    # Blend with original
    result = cv2.addWeighted(img, 1 - intensity * 0.5, hdr, intensity * 0.5, 0)
    
    return result


def enhance_clarity(img: np.ndarray, intensity: float) -> np.ndarray:
    """Enhance local contrast (clarity)"""
    # Convert to LAB
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    
    # Apply bilateral filter for edge-aware smoothing
    base = cv2.bilateralFilter(l, 9, 75, 75)
    
    # Extract detail
    detail = cv2.subtract(l, base)
    
    # Enhance detail
    enhanced_detail = cv2.multiply(detail, intensity + 1)
    
    # Combine
    l_enhanced = cv2.add(base, enhanced_detail)
    l_enhanced = np.clip(l_enhanced, 0, 255).astype(np.uint8)
    
    lab_enhanced = cv2.merge([l_enhanced, a, b])
    return cv2.cvtColor(lab_enhanced, cv2.COLOR_LAB2BGR)

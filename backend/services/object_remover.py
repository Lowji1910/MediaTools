"""
Object Remover Service
Uses inpainting techniques for AI-powered object removal
"""

import cv2
import numpy as np
from io import BytesIO
from PIL import Image

# Try to import LaMa for advanced inpainting
try:
    from simple_lama_inpainting import SimpleLama
    LAMA_AVAILABLE = True
except ImportError:
    LAMA_AVAILABLE = False


# Global LaMa model instance (lazy loading)
_lama_model = None


def get_lama_model():
    """Lazy load LaMa model"""
    global _lama_model
    if _lama_model is None:
        if not LAMA_AVAILABLE:
            raise ImportError("simple-lama-inpainting not installed")
        _lama_model = SimpleLama()
    return _lama_model


def remove_object(image_bytes: bytes, mask_bytes: bytes) -> bytes:
    """
    Remove object from image using inpainting
    
    Args:
        image_bytes: Input image as bytes
        mask_bytes: Binary mask where white = area to remove
        
    Returns:
        Inpainted image as PNG bytes
    """
    # Load image and mask
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    mask_nparr = np.frombuffer(mask_bytes, np.uint8)
    mask = cv2.imdecode(mask_nparr, cv2.IMREAD_GRAYSCALE)
    
    # Ensure mask is same size as image
    if mask.shape[:2] != img.shape[:2]:
        mask = cv2.resize(mask, (img.shape[1], img.shape[0]))
    
    # Threshold mask to binary
    _, mask = cv2.threshold(mask, 127, 255, cv2.THRESH_BINARY)
    
    # Try LaMa first (better quality), fallback to OpenCV
    try:
        result = inpaint_lama(img, mask)
    except Exception:
        result = inpaint_opencv(img, mask)
    
    # Convert to bytes
    _, buffer = cv2.imencode('.png', result)
    return buffer.tobytes()


def inpaint_lama(img: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Use LaMa AI model for high-quality inpainting"""
    model = get_lama_model()
    
    # Convert to PIL images
    img_pil = Image.fromarray(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
    mask_pil = Image.fromarray(mask)
    
    # Inpaint
    result_pil = model(img_pil, mask_pil)
    
    # Convert back to OpenCV format
    result = cv2.cvtColor(np.array(result_pil), cv2.COLOR_RGB2BGR)
    return result


def inpaint_opencv(img: np.ndarray, mask: np.ndarray) -> np.ndarray:
    """Use OpenCV inpainting as fallback"""
    # Dilate mask slightly for better blending
    kernel = np.ones((3, 3), np.uint8)
    mask_dilated = cv2.dilate(mask, kernel, iterations=2)
    
    # Use Telea inpainting algorithm
    result = cv2.inpaint(img, mask_dilated, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
    
    return result


def remove_object_with_feather(image_bytes: bytes, mask_bytes: bytes, feather: int = 5) -> bytes:
    """
    Remove object with feathered edges for smoother blending
    
    Args:
        image_bytes: Input image as bytes
        mask_bytes: Binary mask
        feather: Feather radius for edge smoothing
        
    Returns:
        Inpainted image as PNG bytes
    """
    # Load images
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    mask_nparr = np.frombuffer(mask_bytes, np.uint8)
    mask = cv2.imdecode(mask_nparr, cv2.IMREAD_GRAYSCALE)
    
    # Resize mask if needed
    if mask.shape[:2] != img.shape[:2]:
        mask = cv2.resize(mask, (img.shape[1], img.shape[0]))
    
    _, mask = cv2.threshold(mask, 127, 255, cv2.THRESH_BINARY)
    
    # Create feathered mask
    mask_feathered = cv2.GaussianBlur(mask, (feather * 2 + 1, feather * 2 + 1), 0)
    
    # Inpaint with original mask
    try:
        inpainted = inpaint_lama(img, mask)
    except Exception:
        inpainted = inpaint_opencv(img, mask)
    
    # Blend using feathered mask
    mask_normalized = mask_feathered.astype(np.float32) / 255.0
    mask_3ch = np.stack([mask_normalized] * 3, axis=-1)
    
    result = (inpainted.astype(np.float32) * mask_3ch + 
              img.astype(np.float32) * (1 - mask_3ch))
    result = np.clip(result, 0, 255).astype(np.uint8)
    
    _, buffer = cv2.imencode('.png', result)
    return buffer.tobytes()

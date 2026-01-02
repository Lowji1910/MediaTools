"""
Image Filters Service
25+ Professional image filters using OpenCV and PIL
"""

import cv2
import numpy as np
from PIL import Image, ImageEnhance, ImageFilter, ImageOps
from io import BytesIO
from typing import Dict, List, Any
import random


# Filter definitions with metadata
FILTERS = {
    # Color Filters
    "grayscale": {"category": "color", "name": "Grayscale", "description": "Black and white"},
    "sepia": {"category": "color", "name": "Sepia", "description": "Warm vintage brown tone"},
    "invert": {"category": "color", "name": "Invert", "description": "Negative colors"},
    "vintage": {"category": "color", "name": "Vintage", "description": "Retro faded look"},
    "warm": {"category": "color", "name": "Warm", "description": "Warm orange tones"},
    "cool": {"category": "color", "name": "Cool", "description": "Cool blue tones"},
    "vibrant": {"category": "color", "name": "Vibrant", "description": "Enhanced saturation"},
    
    # Enhancement Filters
    "hdr": {"category": "enhancement", "name": "HDR", "description": "High dynamic range"},
    "clarity": {"category": "enhancement", "name": "Clarity", "description": "Enhanced details"},
    "sharpen": {"category": "enhancement", "name": "Sharpen", "description": "Crisp edges"},
    "denoise": {"category": "enhancement", "name": "Denoise", "description": "Noise reduction"},
    "auto_enhance": {"category": "enhancement", "name": "Auto Enhance", "description": "Automatic improvement"},
    
    # Cinematic Filters
    "film_grain": {"category": "cinematic", "name": "Film Grain", "description": "Analog film texture"},
    "cinematic": {"category": "cinematic", "name": "Cinematic", "description": "Movie-like colors"},
    "matte": {"category": "cinematic", "name": "Matte", "description": "Faded blacks"},
    "faded": {"category": "cinematic", "name": "Faded", "description": "Washed out look"},
    "cross_process": {"category": "cinematic", "name": "Cross Process", "description": "Color shifted"},
    
    # Beauty Filters
    "soft_glow": {"category": "beauty", "name": "Soft Glow", "description": "Dreamy soft light"},
    "skin_smooth": {"category": "beauty", "name": "Skin Smooth", "description": "Smooth skin texture"},
    "portrait": {"category": "beauty", "name": "Portrait", "description": "Portrait enhancement"},
    "glamour": {"category": "beauty", "name": "Glamour", "description": "High-end portrait"},
    
    # Artistic Filters
    "sketch": {"category": "artistic", "name": "Sketch", "description": "Pencil drawing"},
    "oil_paint": {"category": "artistic", "name": "Oil Paint", "description": "Oil painting effect"},
    "watercolor": {"category": "artistic", "name": "Watercolor", "description": "Watercolor painting"},
    "pop_art": {"category": "artistic", "name": "Pop Art", "description": "Bold colors"},
    "vignette": {"category": "artistic", "name": "Vignette", "description": "Dark edges"},
    
    # Effects
    "blur": {"category": "effects", "name": "Blur", "description": "Gaussian blur"},
    "motion_blur": {"category": "effects", "name": "Motion Blur", "description": "Directional blur"},
    "radial_blur": {"category": "effects", "name": "Radial Blur", "description": "Zoom blur"},
    "pixelate": {"category": "effects", "name": "Pixelate", "description": "Mosaic effect"},
    "posterize": {"category": "effects", "name": "Posterize", "description": "Reduced colors"},
}


def get_available_filters() -> List[Dict[str, Any]]:
    """Get list of all available filters with metadata"""
    filters_list = []
    for filter_id, data in FILTERS.items():
        filters_list.append({
            "id": filter_id,
            **data
        })
    return filters_list


def apply_filter(image_bytes: bytes, filter_name: str, intensity: float = 1.0) -> bytes:
    """
    Apply a filter to image
    
    Args:
        image_bytes: Input image as bytes
        filter_name: Name of the filter to apply
        intensity: Filter strength (0.0 to 2.0)
        
    Returns:
        Filtered image as PNG bytes
    """
    # Load image with OpenCV
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    
    # Apply filter based on name
    filter_func = FILTER_FUNCTIONS.get(filter_name)
    if filter_func is None:
        raise ValueError(f"Unknown filter: {filter_name}")
    
    result = filter_func(img, intensity)
    
    # Convert back to bytes
    _, buffer = cv2.imencode('.png', result)
    return buffer.tobytes()


# ==================== COLOR FILTERS ====================

def filter_grayscale(img: np.ndarray, intensity: float) -> np.ndarray:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    gray_bgr = cv2.cvtColor(gray, cv2.COLOR_GRAY2BGR)
    return cv2.addWeighted(img, 1 - intensity, gray_bgr, intensity, 0)


def filter_sepia(img: np.ndarray, intensity: float) -> np.ndarray:
    kernel = np.array([
        [0.272, 0.534, 0.131],
        [0.349, 0.686, 0.168],
        [0.393, 0.769, 0.189]
    ])
    sepia = cv2.transform(img, kernel)
    sepia = np.clip(sepia, 0, 255).astype(np.uint8)
    return cv2.addWeighted(img, 1 - intensity, sepia, intensity, 0)


def filter_invert(img: np.ndarray, intensity: float) -> np.ndarray:
    inverted = cv2.bitwise_not(img)
    return cv2.addWeighted(img, 1 - intensity, inverted, intensity, 0)


def filter_vintage(img: np.ndarray, intensity: float) -> np.ndarray:
    # Reduce contrast
    vintage = cv2.convertScaleAbs(img, alpha=0.9, beta=20)
    # Add sepia tone
    kernel = np.array([
        [0.272, 0.534, 0.131],
        [0.349, 0.686, 0.168],
        [0.393, 0.769, 0.189]
    ])
    vintage = cv2.transform(vintage, kernel)
    vintage = np.clip(vintage, 0, 255).astype(np.uint8)
    # Add vignette
    vintage = add_vignette(vintage, 0.3)
    return cv2.addWeighted(img, 1 - intensity, vintage, intensity, 0)


def filter_warm(img: np.ndarray, intensity: float) -> np.ndarray:
    # Increase red and yellow, decrease blue
    warm = img.copy().astype(np.float32)
    warm[:, :, 2] = np.clip(warm[:, :, 2] + 30 * intensity, 0, 255)  # Red
    warm[:, :, 1] = np.clip(warm[:, :, 1] + 15 * intensity, 0, 255)  # Green
    warm[:, :, 0] = np.clip(warm[:, :, 0] - 20 * intensity, 0, 255)  # Blue
    return warm.astype(np.uint8)


def filter_cool(img: np.ndarray, intensity: float) -> np.ndarray:
    # Increase blue, decrease red
    cool = img.copy().astype(np.float32)
    cool[:, :, 0] = np.clip(cool[:, :, 0] + 30 * intensity, 0, 255)  # Blue
    cool[:, :, 2] = np.clip(cool[:, :, 2] - 20 * intensity, 0, 255)  # Red
    return cool.astype(np.uint8)


def filter_vibrant(img: np.ndarray, intensity: float) -> np.ndarray:
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * (1 + 0.5 * intensity), 0, 255)
    return cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR)


# ==================== ENHANCEMENT FILTERS ====================

def filter_hdr(img: np.ndarray, intensity: float) -> np.ndarray:
    hdr = cv2.detailEnhance(img, sigma_s=12, sigma_r=0.15)
    return cv2.addWeighted(img, 1 - intensity * 0.7, hdr, intensity * 0.7, 0)


def filter_clarity(img: np.ndarray, intensity: float) -> np.ndarray:
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0 * intensity, tileGridSize=(8, 8))
    l = clahe.apply(l)
    enhanced = cv2.merge([l, a, b])
    return cv2.cvtColor(enhanced, cv2.COLOR_LAB2BGR)


def filter_sharpen(img: np.ndarray, intensity: float) -> np.ndarray:
    kernel = np.array([[-1, -1, -1], [-1, 9, -1], [-1, -1, -1]]) * intensity
    kernel[1, 1] = 9 * intensity
    sharpened = cv2.filter2D(img, -1, kernel / (1 + 8 * intensity))
    return cv2.addWeighted(img, 1 - intensity, sharpened, intensity, 0)


def filter_denoise(img: np.ndarray, intensity: float) -> np.ndarray:
    h = int(10 * intensity)
    return cv2.fastNlMeansDenoisingColored(img, None, h, h, 7, 21)


def filter_auto_enhance(img: np.ndarray, intensity: float) -> np.ndarray:
    # Auto levels
    lab = cv2.cvtColor(img, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    l = clahe.apply(l)
    enhanced = cv2.merge([l, a, b])
    enhanced = cv2.cvtColor(enhanced, cv2.COLOR_LAB2BGR)
    return cv2.addWeighted(img, 1 - intensity, enhanced, intensity, 0)


# ==================== CINEMATIC FILTERS ====================

def filter_film_grain(img: np.ndarray, intensity: float) -> np.ndarray:
    noise = np.random.normal(0, 25 * intensity, img.shape).astype(np.float32)
    noisy = np.clip(img.astype(np.float32) + noise, 0, 255).astype(np.uint8)
    return noisy


def filter_cinematic(img: np.ndarray, intensity: float) -> np.ndarray:
    # Teal and orange color grade
    cinematic = img.copy().astype(np.float32)
    # Shadows get teal
    shadow_mask = (cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) < 128).astype(np.float32)
    cinematic[:, :, 0] += 20 * intensity * shadow_mask  # Blue in shadows
    # Highlights get orange
    highlight_mask = (cv2.cvtColor(img, cv2.COLOR_BGR2GRAY) > 128).astype(np.float32)
    cinematic[:, :, 2] += 15 * intensity * highlight_mask  # Red in highlights
    cinematic[:, :, 1] += 10 * intensity * highlight_mask  # Green in highlights
    return np.clip(cinematic, 0, 255).astype(np.uint8)


def filter_matte(img: np.ndarray, intensity: float) -> np.ndarray:
    # Lift blacks (matte look)
    matte = img.astype(np.float32)
    black_lift = 20 * intensity
    matte = np.clip(matte + black_lift, 0, 255)
    # Reduce contrast
    matte = (matte - 128) * (1 - 0.2 * intensity) + 128
    return np.clip(matte, 0, 255).astype(np.uint8)


def filter_faded(img: np.ndarray, intensity: float) -> np.ndarray:
    # Reduce saturation and lift blacks
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV).astype(np.float32)
    hsv[:, :, 1] = hsv[:, :, 1] * (1 - 0.3 * intensity)  # Reduce saturation
    faded = cv2.cvtColor(hsv.astype(np.uint8), cv2.COLOR_HSV2BGR).astype(np.float32)
    faded = np.clip(faded + 15 * intensity, 0, 255)  # Lift blacks
    return faded.astype(np.uint8)


def filter_cross_process(img: np.ndarray, intensity: float) -> np.ndarray:
    # Cross-processing effect
    cross = img.copy().astype(np.float32)
    cross[:, :, 2] = np.clip(cross[:, :, 2] * 1.1 + 10, 0, 255)  # Boost red
    cross[:, :, 1] = np.clip(cross[:, :, 1] * 0.9, 0, 255)  # Reduce green
    cross[:, :, 0] = np.clip(cross[:, :, 0] * 1.1 + 10, 0, 255)  # Boost blue
    return cv2.addWeighted(img, 1 - intensity, cross.astype(np.uint8), intensity, 0)


# ==================== BEAUTY FILTERS ====================

def filter_soft_glow(img: np.ndarray, intensity: float) -> np.ndarray:
    blur = cv2.GaussianBlur(img, (0, 0), 10)
    glow = cv2.addWeighted(img, 1, blur, 0.5 * intensity, 0)
    return glow


def filter_skin_smooth(img: np.ndarray, intensity: float) -> np.ndarray:
    # Bilateral filter for skin smoothing
    smooth = cv2.bilateralFilter(img, 9, 75 * intensity, 75 * intensity)
    return cv2.addWeighted(img, 1 - intensity * 0.7, smooth, intensity * 0.7, 0)


def filter_portrait(img: np.ndarray, intensity: float) -> np.ndarray:
    # Combine skin smooth + soft light
    smooth = cv2.bilateralFilter(img, 9, 50 * intensity, 50)
    blur = cv2.GaussianBlur(smooth, (0, 0), 5)
    portrait = cv2.addWeighted(smooth, 1, blur, 0.3 * intensity, 0)
    return portrait


def filter_glamour(img: np.ndarray, intensity: float) -> np.ndarray:
    # High-end portrait look
    smooth = cv2.bilateralFilter(img, 9, 75, 75)
    # Add slight glow
    blur = cv2.GaussianBlur(smooth, (0, 0), 15)
    glamour = cv2.addWeighted(smooth, 1, blur, 0.4 * intensity, 0)
    # Increase contrast slightly
    lab = cv2.cvtColor(glamour, cv2.COLOR_BGR2LAB)
    l, a, b = cv2.split(lab)
    clahe = cv2.createCLAHE(clipLimit=1.5, tileGridSize=(8, 8))
    l = clahe.apply(l)
    glamour = cv2.cvtColor(cv2.merge([l, a, b]), cv2.COLOR_LAB2BGR)
    return cv2.addWeighted(img, 1 - intensity, glamour, intensity, 0)


# ==================== ARTISTIC FILTERS ====================

def filter_sketch(img: np.ndarray, intensity: float) -> np.ndarray:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    inverted = cv2.bitwise_not(gray)
    blur = cv2.GaussianBlur(inverted, (21, 21), 0)
    sketch = cv2.divide(gray, 255 - blur, scale=256)
    sketch_bgr = cv2.cvtColor(sketch, cv2.COLOR_GRAY2BGR)
    return cv2.addWeighted(img, 1 - intensity, sketch_bgr, intensity, 0)


def filter_oil_paint(img: np.ndarray, intensity: float) -> np.ndarray:
    size = int(3 + 4 * intensity)
    if size % 2 == 0:
        size += 1
    oil = cv2.xphoto.oilPainting(img, size, 1)
    return oil


def filter_watercolor(img: np.ndarray, intensity: float) -> np.ndarray:
    # Stylization for watercolor effect
    watercolor = cv2.stylization(img, sigma_s=60, sigma_r=0.4 * intensity)
    return watercolor


def filter_pop_art(img: np.ndarray, intensity: float) -> np.ndarray:
    # Posterize + boost saturation
    hsv = cv2.cvtColor(img, cv2.COLOR_BGR2HSV)
    hsv[:, :, 1] = np.clip(hsv[:, :, 1] * (1 + intensity), 0, 255).astype(np.uint8)
    pop = cv2.cvtColor(hsv, cv2.COLOR_HSV2BGR)
    # Posterize
    levels = int(6 - 3 * intensity)
    pop = (pop // (256 // levels)) * (256 // levels)
    return pop


def filter_vignette(img: np.ndarray, intensity: float) -> np.ndarray:
    return add_vignette(img, intensity)


def add_vignette(img: np.ndarray, intensity: float) -> np.ndarray:
    rows, cols = img.shape[:2]
    kernel_x = cv2.getGaussianKernel(cols, cols * 0.5)
    kernel_y = cv2.getGaussianKernel(rows, rows * 0.5)
    kernel = kernel_y * kernel_x.T
    mask = kernel / kernel.max()
    mask = mask ** (0.5 + intensity * 0.5)
    
    result = img.copy().astype(np.float32)
    for i in range(3):
        result[:, :, i] = result[:, :, i] * mask
    return np.clip(result, 0, 255).astype(np.uint8)


# ==================== EFFECTS ====================

def filter_blur(img: np.ndarray, intensity: float) -> np.ndarray:
    ksize = int(5 + 20 * intensity)
    if ksize % 2 == 0:
        ksize += 1
    return cv2.GaussianBlur(img, (ksize, ksize), 0)


def filter_motion_blur(img: np.ndarray, intensity: float) -> np.ndarray:
    size = int(5 + 25 * intensity)
    kernel = np.zeros((size, size))
    kernel[int((size - 1) / 2), :] = np.ones(size)
    kernel = kernel / size
    return cv2.filter2D(img, -1, kernel)


def filter_radial_blur(img: np.ndarray, intensity: float) -> np.ndarray:
    rows, cols = img.shape[:2]
    center_x, center_y = cols // 2, rows // 2
    
    # Create zoom blur effect
    result = img.copy().astype(np.float32)
    for i in range(1, int(5 + 10 * intensity)):
        scale = 1 + 0.01 * i * intensity
        M = cv2.getRotationMatrix2D((center_x, center_y), 0, scale)
        zoomed = cv2.warpAffine(img, M, (cols, rows))
        result = cv2.addWeighted(result, 0.9, zoomed.astype(np.float32), 0.1, 0)
    
    return np.clip(result, 0, 255).astype(np.uint8)


def filter_pixelate(img: np.ndarray, intensity: float) -> np.ndarray:
    h, w = img.shape[:2]
    pixel_size = int(5 + 20 * intensity)
    small = cv2.resize(img, (w // pixel_size, h // pixel_size), interpolation=cv2.INTER_LINEAR)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_NEAREST)


def filter_posterize(img: np.ndarray, intensity: float) -> np.ndarray:
    levels = max(2, int(8 - 6 * intensity))
    posterized = (img // (256 // levels)) * (256 // levels)
    return posterized


# Filter function mapping
FILTER_FUNCTIONS = {
    "grayscale": filter_grayscale,
    "sepia": filter_sepia,
    "invert": filter_invert,
    "vintage": filter_vintage,
    "warm": filter_warm,
    "cool": filter_cool,
    "vibrant": filter_vibrant,
    "hdr": filter_hdr,
    "clarity": filter_clarity,
    "sharpen": filter_sharpen,
    "denoise": filter_denoise,
    "auto_enhance": filter_auto_enhance,
    "film_grain": filter_film_grain,
    "cinematic": filter_cinematic,
    "matte": filter_matte,
    "faded": filter_faded,
    "cross_process": filter_cross_process,
    "soft_glow": filter_soft_glow,
    "skin_smooth": filter_skin_smooth,
    "portrait": filter_portrait,
    "glamour": filter_glamour,
    "sketch": filter_sketch,
    "oil_paint": filter_oil_paint,
    "watercolor": filter_watercolor,
    "pop_art": filter_pop_art,
    "vignette": filter_vignette,
    "blur": filter_blur,
    "motion_blur": filter_motion_blur,
    "radial_blur": filter_radial_blur,
    "pixelate": filter_pixelate,
    "posterize": filter_posterize,
}

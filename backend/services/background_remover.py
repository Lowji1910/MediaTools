"""
Background Remover Service
Uses rembg library for AI-powered background removal
"""

from rembg import remove
from PIL import Image
from io import BytesIO


def remove_background(image_bytes: bytes) -> bytes:
    """
    Remove background from image using rembg AI model
    
    Args:
        image_bytes: Input image as bytes
        
    Returns:
        PNG image bytes with transparent background
    """
    # Load image
    input_image = Image.open(BytesIO(image_bytes))
    
    # Remove background
    output_image = remove(input_image)
    
    # Convert to PNG bytes
    output_buffer = BytesIO()
    output_image.save(output_buffer, format="PNG")
    output_buffer.seek(0)
    
    return output_buffer.getvalue()

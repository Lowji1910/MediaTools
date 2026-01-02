"""
Human Detector Service - Enhanced
Uses YOLOv8 for AI-powered human detection with multi-pose support
Supports standing, sitting, lying, and various orientations
"""

import cv2
import numpy as np
import base64
from io import BytesIO
from typing import Dict, Any, List
try:
    from ultralytics import YOLO
    YOLO_AVAILABLE = True
except ImportError:
    YOLO_AVAILABLE = False


# Global model instance (lazy loading)
_model = None


def get_model():
    """Lazy load YOLOv8 model - using small model for better accuracy"""
    global _model
    if _model is None:
        if not YOLO_AVAILABLE:
            raise ImportError("ultralytics not installed. Run: pip install ultralytics")
        # Use YOLOv8s (small) for better detection across poses
        # It handles standing, sitting, lying down, various angles better than nano
        _model = YOLO('yolov8s.pt')
    return _model


def detect_humans_enhanced(image_bytes: bytes) -> Dict[str, Any]:
    """
    Detect humans in image with enhanced capabilities:
    - Multi-pose detection (standing, sitting, lying, etc.)
    - Cropped thumbnails of each detected person
    - Detailed bounding boxes
    
    Args:
        image_bytes: Input image as bytes
        
    Returns:
        Dict with annotated image, detections, and person thumbnails
    """
    # Load image
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    h, w = img.shape[:2]
    
    try:
        model = get_model()
        
        # Run detection with lower confidence for catching more poses
        # class 0 = person in COCO dataset
        results = model(
            img, 
            classes=[0],  # Only detect persons
            conf=0.25,    # Lower confidence to catch various poses
            iou=0.45,     # IoU threshold for NMS
            verbose=False
        )
        
        detections = []
        person_crops = []
        annotated_img = img.copy()
        
        for result in results:
            boxes = result.boxes
            for idx, box in enumerate(boxes):
                # Get bounding box coordinates
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().astype(int)
                confidence = float(box.conf[0].cpu().numpy())
                
                # Ensure bounds are within image
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(w, x2), min(h, y2)
                
                # Calculate pose estimation hint based on bounding box aspect ratio
                box_w = x2 - x1
                box_h = y2 - y1
                aspect_ratio = box_h / max(box_w, 1)
                
                # Estimate pose based on aspect ratio
                if aspect_ratio > 1.8:
                    pose_hint = "standing"
                elif aspect_ratio > 1.2:
                    pose_hint = "sitting"
                elif aspect_ratio > 0.6:
                    pose_hint = "crouching"
                else:
                    pose_hint = "lying"
                
                # Crop the detected person
                person_crop = img[y1:y2, x1:x2].copy()
                
                # Resize crop to thumbnail (max 150px)
                crop_h, crop_w = person_crop.shape[:2]
                scale = min(150 / crop_w, 150 / crop_h)
                new_w, new_h = int(crop_w * scale), int(crop_h * scale)
                if new_w > 0 and new_h > 0:
                    thumbnail = cv2.resize(person_crop, (new_w, new_h))
                    
                    # Convert to base64
                    _, buffer = cv2.imencode('.png', thumbnail)
                    crop_base64 = base64.b64encode(buffer).decode('utf-8')
                else:
                    crop_base64 = ""
                
                detection_data = {
                    "id": idx,
                    "bbox": [int(x1), int(y1), int(x2), int(y2)],
                    "confidence": round(confidence, 2),
                    "label": "person",
                    "pose_hint": pose_hint,
                    "width": int(box_w),
                    "height": int(box_h),
                    "thumbnail": crop_base64
                }
                detections.append(detection_data)
                
                # Draw colored rectangle based on pose
                colors = {
                    "standing": (0, 255, 0),    # Green
                    "sitting": (0, 255, 255),   # Yellow
                    "crouching": (255, 165, 0), # Orange
                    "lying": (255, 0, 255)      # Magenta
                }
                color = colors.get(pose_hint, (0, 255, 0))
                
                # Draw bounding box
                cv2.rectangle(annotated_img, (x1, y1), (x2, y2), color, 3)
                
                # Draw filled label background
                label = f"#{idx+1} {pose_hint} {confidence:.0%}"
                (label_w, label_h), _ = cv2.getTextSize(label, cv2.FONT_HERSHEY_SIMPLEX, 0.6, 2)
                cv2.rectangle(annotated_img, (x1, y1 - label_h - 10), (x1 + label_w + 10, y1), color, -1)
                cv2.putText(annotated_img, label, (x1 + 5, y1 - 5),
                           cv2.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 0), 2)
        
        # Convert annotated image to base64
        _, buffer = cv2.imencode('.png', annotated_img)
        annotated_base64 = base64.b64encode(buffer).decode('utf-8')
        
        return {
            "success": True,
            "image": annotated_base64,
            "format": "png",
            "detections": detections,
            "count": len(detections)
        }
    
    except Exception as e:
        # Fallback: return original image with error
        _, buffer = cv2.imencode('.png', img)
        return {
            "success": False,
            "image": base64.b64encode(buffer).decode('utf-8'),
            "format": "png",
            "detections": [],
            "count": 0,
            "error": str(e)
        }


def remove_selected_humans(image_bytes: bytes, person_ids: List[int]) -> Dict[str, Any]:
    """
    Remove selected humans from image using inpainting
    
    Args:
        image_bytes: Input image as bytes
        person_ids: List of person IDs to remove
        
    Returns:
        Dict with processed image
    """
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    h, w = img.shape[:2]
    
    try:
        model = get_model()
        results = model(img, classes=[0], conf=0.25, verbose=False)
        
        # Create combined mask for selected persons
        mask = np.zeros((h, w), dtype=np.uint8)
        
        for result in results:
            boxes = result.boxes
            for idx, box in enumerate(boxes):
                if idx in person_ids:
                    x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().astype(int)
                    x1, y1 = max(0, x1), max(0, y1)
                    x2, y2 = min(w, x2), min(h, y2)
                    
                    # Expand mask slightly for better inpainting
                    expand = 10
                    x1 = max(0, x1 - expand)
                    y1 = max(0, y1 - expand)
                    x2 = min(w, x2 + expand)
                    y2 = min(h, y2 + expand)
                    
                    mask[y1:y2, x1:x2] = 255
        
        # Apply inpainting to remove persons
        if np.any(mask):
            # Use Telea inpainting algorithm
            result_img = cv2.inpaint(img, mask, inpaintRadius=5, flags=cv2.INPAINT_TELEA)
        else:
            result_img = img
        
        # Convert to base64
        _, buffer = cv2.imencode('.png', result_img)
        
        return {
            "success": True,
            "image": base64.b64encode(buffer).decode('utf-8'),
            "format": "png",
            "removed_count": len(person_ids)
        }
    
    except Exception as e:
        _, buffer = cv2.imencode('.png', img)
        return {
            "success": False,
            "image": base64.b64encode(buffer).decode('utf-8'),
            "format": "png",
            "error": str(e)
        }


# Keep legacy function for backward compatibility
def detect_humans(image_bytes: bytes) -> Dict[str, Any]:
    """Legacy function - redirects to enhanced version"""
    result = detect_humans_enhanced(image_bytes)
    # Convert to legacy format
    return {
        "image": base64.b64decode(result["image"]) if result.get("image") else b"",
        "detections": result.get("detections", []),
        "count": result.get("count", 0)
    }


def get_human_masks(image_bytes: bytes) -> Dict[str, Any]:
    """
    Get binary masks for detected humans
    
    Args:
        image_bytes: Input image as bytes
        
    Returns:
        Dict with masks for each detected person
    """
    nparr = np.frombuffer(image_bytes, np.uint8)
    img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
    h, w = img.shape[:2]
    
    try:
        model = get_model()
        results = model(img, classes=[0], conf=0.25, verbose=False)
        
        masks = []
        combined_mask = np.zeros((h, w), dtype=np.uint8)
        
        for result in results:
            boxes = result.boxes
            for box in boxes:
                x1, y1, x2, y2 = box.xyxy[0].cpu().numpy().astype(int)
                x1, y1 = max(0, x1), max(0, y1)
                x2, y2 = min(w, x2), min(h, y2)
                
                # Create rectangular mask for each person
                mask = np.zeros((h, w), dtype=np.uint8)
                mask[y1:y2, x1:x2] = 255
                masks.append(mask)
                combined_mask = cv2.bitwise_or(combined_mask, mask)
        
        return {
            "masks": masks,
            "combined_mask": combined_mask,
            "count": len(masks)
        }
    
    except Exception as e:
        return {
            "masks": [],
            "combined_mask": np.zeros((h, w), dtype=np.uint8),
            "count": 0,
            "error": str(e)
        }

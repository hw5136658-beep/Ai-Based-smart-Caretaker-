"""
OpenCV-based Automatic Bed Detection & Resting/Sleeping vs Fall Classifier
Part of Table 7.1 Implementation (OpenCV, MediaPipe Pose, Bed Region Detection)
"""

import cv2
import numpy as np
import base64
import json
from typing import Dict, Any, Tuple, Optional

DEFAULT_BED_REGION = {
    "x": 0.15,       # 15% from left
    "y": 0.45,       # 45% from top
    "width": 0.70,   # 70% of width
    "height": 0.48,  # 48% of height
    "label": "Bed Region (Safe Resting Zone)",
    "auto_detected": False,
    "confidence": 0.85
}

def decode_base64_image(image_data: str) -> Optional[np.ndarray]:
    """Decode base64 image string (with or without data:image/... prefix) to OpenCV BGR image."""
    try:
        if "," in image_data:
            image_data = image_data.split(",")[1]
        img_bytes = base64.b64decode(image_data)
        nparr = np.frombuffer(img_bytes, np.uint8)
        img = cv2.imdecode(nparr, cv2.IMREAD_COLOR)
        return img
    except Exception as e:
        print(f"[BedDetector] Error decoding image: {e}")
        return None

def detect_bed_region(image: np.ndarray) -> Dict[str, Any]:
    """
    Automatic OpenCV-based Bed Detection.
    Uses edge analysis, contour grouping, and geometric aspect-ratio heuristics
    to locate the most probable bed/mattress surface in the room.
    Returns normalized coordinates (0.0 to 1.0) for resolution-independent frontend rendering.
    """
    h, w = image.shape[:2]
    gray = cv2.cvtColor(image, cv2.COLOR_BGR2GRAY)
    
    # 1. Bilateral filter to smooth texture while preserving bed frame boundaries
    smoothed = cv2.bilateralFilter(gray, 9, 75, 75)
    
    # 2. Canny Edge Detection
    edges = cv2.Canny(smoothed, 40, 120)
    
    # 3. Morphological closing to connect horizontal bed edges and mattress borders
    kernel_h = cv2.getStructuringElement(cv2.MORPH_RECT, (15, 3))
    dilated = cv2.dilate(edges, kernel_h, iterations=2)
    closed = cv2.morphologyEx(dilated, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_RECT, (9, 9)))
    
    # Focus search on lower 75% of frame (where bed typically sits relative to camera)
    roi_top = int(h * 0.25)
    mask_lower = np.zeros_like(closed)
    mask_lower[roi_top:h, :] = closed[roi_top:h, :]
    
    contours, _ = cv2.findContours(mask_lower, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    
    best_candidate = None
    highest_score = -1.0
    
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area < (w * h * 0.05): # Minimum 5% of room area
            continue
            
        bx, by, bw, bh = cv2.boundingRect(cnt)
        aspect_ratio = bw / float(bh) if bh > 0 else 0
        
        # Bed heuristics:
        # - Width typically 30% to 90% of frame
        # - Height typically 20% to 65% of frame
        # - Aspect ratio typically between 1.1 and 3.0 (horizontal elongated rectangle)
        # - Located in lower half or mid-room
        if 0.25 * w <= bw <= 0.95 * w and 0.15 * h <= bh <= 0.70 * h and 1.0 <= aspect_ratio <= 3.2:
            # Score candidate based on size and proximity to expected bed proportions
            norm_area = area / float(w * h)
            aspect_fit = 1.0 - abs(aspect_ratio - 1.8) / 1.8
            pos_score = (by + bh) / float(h) # Favors floor/room resting plane
            score = (norm_area * 0.4) + (aspect_fit * 0.3) + (pos_score * 0.3)
            
            if score > highest_score:
                highest_score = score
                best_candidate = (bx, by, bw, bh)
                
    if best_candidate:
        bx, by, bw, bh = best_candidate
        # Slight padding for natural bed bounds
        pad_x = int(bw * 0.04)
        pad_y = int(bh * 0.04)
        nx = max(0, bx - pad_x) / float(w)
        ny = max(0, by - pad_y) / float(h)
        nw = min(w - bx + pad_x, bw + pad_x * 2) / float(w)
        nh = min(h - by + pad_y, bh + pad_y * 2) / float(h)
        
        return {
            "x": round(nx, 3),
            "y": round(ny, 3),
            "width": round(nw, 3),
            "height": round(nh, 3),
            "label": "Auto-Detected Bed Region (OpenCV)",
            "auto_detected": True,
            "confidence": round(min(0.96, 0.65 + highest_score * 0.3), 2)
        }
    else:
        # Fallback to calibrated central room bed area
        return dict(DEFAULT_BED_REGION)

def check_person_in_bed(landmarks_or_point: Dict[str, float], bed_region: Dict[str, float]) -> bool:
    """
    Checks if person's centroid, hips, or torso reside inside the detected bed bounding box.
    Coordinates are normalized (0.0 to 1.0).
    """
    px = landmarks_or_point.get("x", 0.5)
    py = landmarks_or_point.get("y", 0.5)
    
    bx = bed_region.get("x", 0.15)
    by = bed_region.get("y", 0.45)
    bw = bed_region.get("width", 0.70)
    bh = bed_region.get("height", 0.48)
    
    return (bx <= px <= bx + bw) and (by <= py <= by + bh)

def classify_lying_posture(
    head_point: Dict[str, float],
    hip_point: Dict[str, float],
    bed_region: Dict[str, float]
) -> Dict[str, Any]:
    """
    Classifies a horizontal posture:
    - If lying down inside bed region -> "Sleeping / Resting" (Safe, NO alarm)
    - If lying down on the floor outside bed -> "Fall Detected" (Distress alert)
    """
    # Calculate midpoint between head and hip
    mid_x = (head_point.get("x", 0.5) + hip_point.get("x", 0.5)) / 2.0
    mid_y = (head_point.get("y", 0.5) + hip_point.get("y", 0.5)) / 2.0
    midpoint = {"x": mid_x, "y": mid_y}
    
    in_bed = check_person_in_bed(midpoint, bed_region) or check_person_in_bed(hip_point, bed_region)
    
    if in_bed:
        return {
            "status": "resting",
            "posture": "Sleeping / Resting in Bed",
            "is_emergency": False,
            "in_bed": True,
            "message": "Elder Ramesh is safely resting / sleeping on the bed."
        }
    else:
        return {
            "status": "fall",
            "posture": "Fall Detected on Floor",
            "is_emergency": True,
            "in_bed": False,
            "message": "Elder Ramesh has fallen on the floor outside the bed region!"
        }

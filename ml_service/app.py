from typing import Optional
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from trimodal_model import classify_text, classify_image, classify_issue

app = FastAPI(title="Civic Issue Tri-Modal Classification API")

# Enable CORS for ReactJS frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# -------------------------------
# Request Schemas (Backward-Compatible + Optional Metadata)
# -------------------------------
class TextRequest(BaseModel):
    text: str
    severity_score: Optional[int] = None
    has_gps_location: int = 1
    complainant_type: str = "Resident"
    repeat_complainant: int = 0
    prior_complaints_count: int = 0

class ImageRequest(BaseModel):
    image_url: str
    severity_score: Optional[int] = 2
    has_gps_location: int = 1
    complainant_type: str = "Resident"
    repeat_complainant: int = 0
    prior_complaints_count: int = 0

class IssueRequest(BaseModel):
    text: Optional[str] = None
    image_url: Optional[str] = None
    severity_score: Optional[int] = None
    has_gps_location: int = 1
    complainant_type: str = "Resident"
    repeat_complainant: int = 0
    prior_complaints_count: int = 0

# -------------------------------
# Routes (Exact Same Endpoints as Before)
# -------------------------------
@app.get("/")
def read_root():
    return {"message": "Tri-Modal Civic Issue API is running!"}

@app.post("/predict-text")
def predict_text_endpoint(request: TextRequest):
    severity, sev_conf, category, cat_conf = classify_text(
        text=request.text,
        severity_score=request.severity_score,
        has_gps_location=request.has_gps_location,
        complainant_type=request.complainant_type,
        repeat_complainant=request.repeat_complainant,
        prior_complaints_count=request.prior_complaints_count
    )
    return {
        "text": request.text,
        "severity": severity,
        "severity_confidence": sev_conf,
        "category": category,
        "category_confidence": cat_conf
    }

@app.post("/predict-image")
def predict_image_endpoint(request: ImageRequest):
    category, conf = classify_image(
        image_url=request.image_url,
        severity_score=request.severity_score,
        has_gps_location=request.has_gps_location,
        complainant_type=request.complainant_type,
        repeat_complainant=request.repeat_complainant,
        prior_complaints_count=request.prior_complaints_count
    )
    return {
        "image_url": request.image_url,
        "image_category": category,
        "confidence": conf
    }

@app.post("/predict-issue")
def predict_issue_endpoint(request: IssueRequest):
    if (not request.text or not request.text.strip()) and not request.image_url:
        return {"error": "Provide at least text or image_url"}

    result = classify_issue(
        text=request.text,
        image_url=request.image_url,
        severity_score=request.severity_score,
        has_gps_location=request.has_gps_location,
        complainant_type=request.complainant_type,
        repeat_complainant=request.repeat_complainant,
        prior_complaints_count=request.prior_complaints_count
    )
    return {"result": result}

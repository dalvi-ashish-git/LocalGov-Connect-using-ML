import os
import re
import base64
import pickle
from io import BytesIO
from typing import Optional

import requests
import numpy as np
import pandas as pd
from PIL import Image

import torch
import torch.nn as nn
from torchvision import transforms, models
from huggingface_hub import snapshot_download
from transformers import AutoTokenizer, AutoModel, DistilBertConfig

# ---------------------------------------------------------
# 1. Paths, Auto-Sync from Hugging Face, & Device Setup
# ---------------------------------------------------------
HF_MODEL_REPO = "dalviashish/civic-issue-trimodal-classifier"

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
MODEL_DIR = os.path.join(BASE_DIR, "saved_model")
WEIGHTS_PATH = os.path.join(MODEL_DIR, "civic_trimodal_best.pt")
ARTIFACTS_PATH = os.path.join(MODEL_DIR, "preprocessing_artifacts.pkl")
TOKENIZER_DIR = os.path.join(MODEL_DIR, "tokenizer")

# Automatically download the model bundle on first run after git clone/pull
if not (os.path.exists(WEIGHTS_PATH) and os.path.exists(ARTIFACTS_PATH) and os.path.exists(TOKENIZER_DIR)):
    print(f"[TriModalModel] Local model bundle not found. Downloading from Hugging Face ({HF_MODEL_REPO})...")
    os.makedirs(MODEL_DIR, exist_ok=True)
    snapshot_download(
        repo_id=HF_MODEL_REPO,
        repo_type="model",
        local_dir=MODEL_DIR,
    )
    print("[TriModalModel] Model bundle downloaded successfully!")

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ---------------------------------------------------------
# 2. Load Preprocessing Artifacts & Local Tokenizer
# ---------------------------------------------------------
with open(ARTIFACTS_PATH, "rb") as f:
    artifacts = pickle.load(f)

id_to_label = artifacts["id_to_label"]
label_to_id = artifacts["label_to_id"]
scaler = artifacts["scaler"]
ohe = artifacts["ohe"]
NUM_COLS = artifacts["num_cols"]
BIN_COLS = artifacts["bin_cols"]
CAT_COLS = artifacts["cat_cols"]
TABULAR_DIM = artifacts["tabular_dim"]
NUM_CLASSES = len(id_to_label)

tokenizer = AutoTokenizer.from_pretrained(TOKENIZER_DIR, local_files_only=True)

eval_img_transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

# ---------------------------------------------------------
# 3. Unified Tri-Modal Model Architecture (Zero Extra Downloads)
# ---------------------------------------------------------
class CivicTriModalClassifier(nn.Module):
    def __init__(self, num_classes: int, tabular_dim: int, tokenizer_dir: str):
        super().__init__()
        # Vision Backbone (weights=None avoids downloading 20 MB from PyTorch Hub)
        effnet = models.efficientnet_b0(weights=None)
        vis_in_dim = effnet.classifier[1].in_features
        effnet.classifier = nn.Identity()
        self.vision_encoder = effnet
        self.vision_proj = nn.Sequential(
            nn.Linear(vis_in_dim, 256),
            nn.LayerNorm(256),
            nn.GELU(),
            nn.Dropout(0.25)
        )

        # Text Backbone (DistilBertConfig builds the exact skeleton offline with 0 downloads)
        txt_config = DistilBertConfig()
        self.text_encoder = AutoModel.from_config(txt_config)
        txt_in_dim = self.text_encoder.config.hidden_size
        self.text_proj = nn.Sequential(
            nn.Linear(txt_in_dim, 256),
            nn.LayerNorm(256),
            nn.GELU(),
            nn.Dropout(0.25)
        )

        # Tabular Metadata Branch
        self.tabular_net = nn.Sequential(
            nn.Linear(tabular_dim, 64),
            nn.LayerNorm(64),
            nn.GELU(),
            nn.Dropout(0.2)
        )

        # Unified Fusion Classifier Head
        self.fusion_head = nn.Sequential(
            nn.Linear(256 + 256 + 64, 192),
            nn.LayerNorm(192),
            nn.GELU(),
            nn.Dropout(0.3),
            nn.Linear(192, num_classes)
        )

    def forward(self, image, input_ids, attention_mask, tabular):
        img_is_present = (image.abs().sum(dim=(1, 2, 3), keepdim=False) > 0).float().unsqueeze(1)
        vis_feat = self.vision_proj(self.vision_encoder(image)) * img_is_present

        txt_out = self.text_encoder(input_ids=input_ids, attention_mask=attention_mask)
        cls_emb = txt_out.last_hidden_state[:, 0, :]
        txt_feat = self.text_proj(cls_emb)

        tab_feat = self.tabular_net(tabular)
        fused = torch.cat([vis_feat, txt_feat, tab_feat], dim=1)
        return self.fusion_head(fused)

# Instantiate & load trained weights once on server startup
model = CivicTriModalClassifier(
    num_classes=NUM_CLASSES,
    tabular_dim=TABULAR_DIM,
    tokenizer_dir=TOKENIZER_DIR
).to(device)

state_dict = torch.load(WEIGHTS_PATH, map_location=device, weights_only=True)
model.load_state_dict(state_dict)
model.eval()
print(f"[TriModalModel] Loaded {NUM_CLASSES}-class model offline on {device}.")

# ---------------------------------------------------------
# 4. Image Loader, Severity Helper, & Tabular Feature Builder
# ---------------------------------------------------------
PROJECT_ROOT = os.path.dirname(BASE_DIR)

def _load_image_tensor(image_url: Optional[str]) -> tuple[torch.Tensor, int]:
    """
    Loads an image from an HTTP(S) URL or a local file path (e.g., backend/uploads/...).
    Returns (image_tensor, has_photo_flag).
    """
    if not image_url or not str(image_url).strip():
        return torch.zeros((1, 3, 224, 224), dtype=torch.float32, device=device), 0

    src = str(image_url).strip()
    try:
        if src.startswith("data:image"):
            header, encoded_b64 = src.split(",", 1)
            img = Image.open(BytesIO(base64.b64decode(encoded_b64))).convert("RGB")
        elif src.startswith(("http://", "https://")):
            resp = requests.get(src, timeout=10)
            resp.raise_for_status()
            img = Image.open(BytesIO(resp.content)).convert("RGB")
        else:
            # Check direct path, relative to ml_space/, or relative to project root (e.g., backend/uploads/...)
            candidates = [
                src,
                os.path.join(BASE_DIR, src.lstrip("/\\")),
                os.path.join(PROJECT_ROOT, src.lstrip("/\\")),
                os.path.join(PROJECT_ROOT, "backend", src.lstrip("/\\")),
            ]
            resolved = next((p for p in candidates if os.path.exists(p)), None)
            if resolved is None:
                raise FileNotFoundError(f"Image not found at: {src}")
            img = Image.open(resolved).convert("RGB")

        tensor = eval_img_transform(img).unsqueeze(0).to(device)
        return tensor, 1
    except Exception as e:
        print(f"[TriModalModel] Warning: Could not load image '{src}' ({e}). Falling back to text-only.")
        return torch.zeros((1, 3, 224, 224), dtype=torch.float32, device=device), 0


def _estimate_severity(text: Optional[str], category: str, override_score: Optional[int] = None) -> tuple[str, int, float]:
    """
    Estimates severity label & score when not explicitly supplied by the client.
    """
    score_to_label = {1: "Low", 2: "Medium", 3: "High", 4: "Critical"}
    if override_score in score_to_label:
        return score_to_label[override_score], int(override_score), 0.95

    # Base severity priors by civic issue category
    category_base = {
        "Damaged Electric Wires and Poles": 3,
        "Fallen or Dangerous Tree": 3,
        "Damaged Concrete Structure": 3,
        "Pothole and Road Damage": 2,
        "Broken Road Sign": 2,
        "Solid Waste and Garbage": 2,
        "Illegal Parking": 2,
        "Vandalism and Graffiti": 1,
    }
    score = category_base.get(category, 2)
    conf = 0.78

    if text:
        t = text.lower()
        critical_terms = ["spark", "fire", "electrocution", "live wire", "collapsed", "accident", "fatal", "emergency", "critical", "life threatening"]
        high_terms = ["urgent", "asap", "danger", "dangerous", "huge", "deep", "blocked", "blocking", "severe", "badly", "!!"]
        low_terms = ["minor", "small", "faded", "slight", "old graffiti"]

        if any(w in t for w in critical_terms):
            score = 4
            conf = 0.91
        elif any(w in t for w in high_terms):
            score = max(score, 3)
            conf = 0.85
        elif any(w in t for w in low_terms):
            score = min(score, 1)
            conf = 0.80

    return score_to_label[score], score, round(conf, 4)


def _build_tabular_tensor(
    severity_score: int,
    has_photo_evidence: int,
    has_gps_location: int = 1,
    complainant_type: str = "Resident",
    repeat_complainant: int = 0,
    prior_complaints_count: int = 0,
) -> torch.Tensor:
    row_df = pd.DataFrame([{
        "severity_score": int(severity_score),
        "prior_complaints_count": int(prior_complaints_count),
        "has_gps_location": int(has_gps_location),
        "repeat_complainant": int(repeat_complainant),
        "complainant_type": str(complainant_type),
        "has_photo_evidence": int(has_photo_evidence),
    }])

    num_scaled = scaler.transform(row_df[NUM_COLS])
    bin_vals = row_df[BIN_COLS].values.astype(np.float32)
    cat_ohe = ohe.transform(row_df[CAT_COLS]).astype(np.float32)
    photo_flag = row_df[["has_photo_evidence"]].values.astype(np.float32)

    tab_vec = np.hstack([num_scaled, bin_vals, cat_ohe, photo_flag]).astype(np.float32)
    return torch.tensor(tab_vec, dtype=torch.float32, device=device)


def _run_forward(
    text: Optional[str],
    image_url: Optional[str],
    severity_score: Optional[int],
    has_gps_location: int,
    complainant_type: str,
    repeat_complainant: int,
    prior_complaints_count: int,
) -> dict:
    clean_text = str(text).strip() if text else ""
    img_tensor, has_photo = _load_image_tensor(image_url)

    if has_photo == 1 and clean_text:
        mode_used = "full_multimodal"
    elif has_photo == 1:
        mode_used = "image_only"
    else:
        mode_used = "text_only"

    init_sev_score = severity_score if severity_score in (1, 2, 3, 4) else 2
    tab_tensor = _build_tabular_tensor(
        severity_score=init_sev_score,
        has_photo_evidence=has_photo,
        has_gps_location=has_gps_location,
        complainant_type=complainant_type,
        repeat_complainant=repeat_complainant,
        prior_complaints_count=prior_complaints_count,
    )

    encoded = tokenizer(
        clean_text,
        padding="max_length",
        truncation=True,
        max_length=96,
        return_tensors="pt"
    )
    input_ids = encoded["input_ids"].to(device)
    attention_mask = encoded["attention_mask"].to(device)

    with torch.inference_mode():
        logits = model(img_tensor, input_ids, attention_mask, tab_tensor)
        probs = torch.softmax(logits, dim=1).squeeze(0).cpu().numpy()

    pred_id = int(np.argmax(probs))
    pred_category = id_to_label[pred_id]
    cat_conf = round(float(probs[pred_id]), 4)

    sev_label, sev_score, sev_conf = _estimate_severity(clean_text, pred_category, severity_score)
    all_probs = {id_to_label[i]: round(float(probs[i]), 4) for i in range(NUM_CLASSES)}

    return {
        "category": pred_category,
        "final_category": pred_category,
        "category_confidence": cat_conf,
        "severity": sev_label,
        "final_severity": sev_label,
        "severity_score": sev_score,
        "severity_confidence": sev_conf,
        "mode_used": mode_used,
        "needs_manual_review": cat_conf < 0.65,
        "all_probabilities": all_probs
    }

# ---------------------------------------------------------
# 5. Public Inference Functions Imported by app.py
# ---------------------------------------------------------
def classify_text(
    text: str,
    severity_score: Optional[int] = None,
    has_gps_location: int = 1,
    complainant_type: str = "Resident",
    repeat_complainant: int = 0,
    prior_complaints_count: int = 0,
):
    res = _run_forward(
        text=text,
        image_url=None,
        severity_score=severity_score,
        has_gps_location=has_gps_location,
        complainant_type=complainant_type,
        repeat_complainant=repeat_complainant,
        prior_complaints_count=prior_complaints_count,
    )
    return res["severity"], res["severity_confidence"], res["category"], res["category_confidence"]


def classify_image(
    image_url: str,
    severity_score: Optional[int] = 2,
    has_gps_location: int = 1,
    complainant_type: str = "Resident",
    repeat_complainant: int = 0,
    prior_complaints_count: int = 0,
):
    res = _run_forward(
        text=None,
        image_url=image_url,
        severity_score=severity_score,
        has_gps_location=has_gps_location,
        complainant_type=complainant_type,
        repeat_complainant=repeat_complainant,
        prior_complaints_count=prior_complaints_count,
    )
    return res["category"], res["category_confidence"]


def classify_issue(
    text: Optional[str] = None,
    image_url: Optional[str] = None,
    severity_score: Optional[int] = None,
    has_gps_location: int = 1,
    complainant_type: str = "Resident",
    repeat_complainant: int = 0,
    prior_complaints_count: int = 0,
):
    return _run_forward(
        text=text,
        image_url=image_url,
        severity_score=severity_score,
        has_gps_location=has_gps_location,
        complainant_type=complainant_type,
        repeat_complainant=repeat_complainant,
        prior_complaints_count=prior_complaints_count,
    )

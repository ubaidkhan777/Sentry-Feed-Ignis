from fastapi import FastAPI
from pydantic import BaseModel
from typing import Optional

from moderation.toxicity import get_classifier
from moderation.duplicate import get_detector
from moderation.tagging import extract_tags

app = FastAPI(title="Ignis ML Moderation Service", version="1.0.0")


class ModerateRequest(BaseModel):
    text: str
    hive_id: Optional[str] = "default"
    post_id: Optional[str] = None


class ToxicityResult(BaseModel):
    label: str
    score: float
    backend: str


class DuplicateResult(BaseModel):
    is_duplicate: bool
    duplicate_of: Optional[str]
    similarity: float


class ModerateResponse(BaseModel):
    toxicity: ToxicityResult
    duplicate: DuplicateResult
    tags: list[str]


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/moderate", response_model=ModerateResponse)
def moderate(req: ModerateRequest):
    """
    Full moderation pipeline, called synchronously by the platform service
    at post/comment creation time (proposal 6.2).
    """
    classifier = get_classifier()
    detector = get_detector()

    toxicity = classifier.predict(req.text)
    duplicate = detector.check(req.hive_id or "default", req.text, req.post_id)
    tags = extract_tags(req.text)

    return {
        "toxicity": toxicity,
        "duplicate": duplicate,
        "tags": tags,
    }


class TagRequest(BaseModel):
    text: str


@app.post("/tag")
def tag(req: TagRequest):
    return {"tags": extract_tags(req.text)}


class ToxicityRequest(BaseModel):
    text: str


@app.post("/toxicity")
def toxicity_only(req: ToxicityRequest):
    return get_classifier().predict(req.text)

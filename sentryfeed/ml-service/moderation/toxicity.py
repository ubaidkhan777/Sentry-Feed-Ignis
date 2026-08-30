"""
Toxicity classification.

Production note (see proposal 6.1 / 7 "Proposed Technology Stack"):
the intended model here is a pretrained/fine-tuned transformer such as
Detoxify or a HuggingFace toxic-comment classifier, which needs to pull
weights from the HuggingFace Hub at runtime.

This sandbox has no general internet access (only pypi/npm mirrors), so
weight downloads aren't possible here. To keep the service fully
functional and swappable, this module:

  1. Tries to import & use `detoxify` if it's installed and weights are
     reachable (this is exactly what you'd run in your real dev/deploy
     environment, where internet access is unrestricted).
  2. Falls back to a lightweight TF-IDF + Logistic Regression classifier
     trained on a small bundled seed dataset, behind the *same* interface.

Swap step for your actual FYP submission: install `detoxify` and remove
the fallback branch (or keep it as a fast/offline mode).
"""

from __future__ import annotations
import re
from functools import lru_cache

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

# Small bundled seed set so the fallback classifier has something to learn
# from out of the box. Replace/extend with a real labelled dataset
# (e.g. Jigsaw Toxic Comment Classification) for the actual evaluation
# reported in your final report (proposal 6.3 / 9).
SEED_TOXIC = [
    "you are an idiot and everyone hates you",
    "shut up you worthless piece of garbage",
    "i will find you and hurt you",
    "kill yourself nobody wants you here",
    "you're so stupid it's actually embarrassing",
    "get lost you disgusting loser",
    "everyone thinks you're a pathetic waste of space",
    "i hope something bad happens to you",
    "you are trash and don't deserve to be here",
    "stop talking, moron, nobody cares what you think",
]
SEED_CLEAN = [
    "thanks for sharing this, really helpful writeup",
    "i disagree with your point but appreciate the explanation",
    "does anyone have a good resource for learning react hooks",
    "great post, looking forward to the follow up",
    "can someone help me debug this null pointer exception",
    "congrats on the launch, the ui looks really clean",
    "what time does the event start tomorrow",
    "i think the second approach is more scalable long term",
    "here is a summary of today's meeting notes",
    "the weather has been lovely this week",
]

_TOX_PATTERN = re.compile(
    r"\b(kill yourself|kys|idiot|moron|stupid|worthless|trash|garbage|pathetic|hate you|hurt you|loser)\b",
    re.IGNORECASE,
)


class ToxicityClassifier:
    def __init__(self):
        self.backend = "fallback-tfidf-logreg"
        self._model = None
        self._vectorizer = None
        self._init_detoxify_or_fallback()

    def _init_detoxify_or_fallback(self):
        try:
            from detoxify import Detoxify  # type: ignore

            self._detoxify = Detoxify("original")
            self.backend = "detoxify"
        except Exception:
            self._detoxify = None
            self._train_fallback()

    def _train_fallback(self):
        texts = SEED_TOXIC + SEED_CLEAN
        labels = [1] * len(SEED_TOXIC) + [0] * len(SEED_CLEAN)
        self._vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)
        X = self._vectorizer.fit_transform(texts)
        self._model = LogisticRegression(max_iter=1000)
        self._model.fit(X, labels)

    def predict(self, text: str) -> dict:
        if self._detoxify is not None:
            scores = self._detoxify.predict(text)
            score = float(max(scores.get("toxicity", 0.0), scores.get("severe_toxicity", 0.0)))
        else:
            X = self._vectorizer.transform([text])
            proba = self._model.predict_proba(X)[0][1]
            # Blend the learned model with a keyword heuristic so obvious
            # cases are caught even with the tiny seed set.
            keyword_hit = 1.0 if _TOX_PATTERN.search(text) else 0.0
            score = float(max(proba, 0.85 * keyword_hit))

        label = "toxic" if score >= 0.5 else "clean"
        return {"label": label, "score": round(score, 4), "backend": self.backend}


@lru_cache(maxsize=1)
def get_classifier() -> ToxicityClassifier:
    return ToxicityClassifier()

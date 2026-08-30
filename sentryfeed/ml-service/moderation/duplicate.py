"""
Embedding-based duplicate / near-duplicate detection (proposal 3.3, 5).

Production note: the proposal specifies Sentence-BERT-style sentence
embeddings (`sentence-transformers`), which — like Detoxify — need model
weights pulled from the HuggingFace Hub. In this network-restricted
sandbox we use scikit-learn's TF-IDF + cosine similarity as a drop-in
stand-in behind the same interface (`embed`, `find_duplicate`); swapping
in `sentence-transformers.SentenceTransformer(...).encode(...)` for
`embed()` is the only change needed for the real deployment.

We keep an in-memory rolling corpus per hive of recently seen posts.
In production this should be a persistent vector index (e.g. pgvector,
FAISS) so duplicate checks work across the platform's full history.
"""

from __future__ import annotations
from collections import defaultdict
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

DUPLICATE_SIMILARITY_THRESHOLD = 0.85
MAX_CORPUS_PER_HIVE = 500


class DuplicateDetector:
    def __init__(self):
        # hive_id -> list[(post_id, text)]
        self._corpus: dict[str, list[tuple[str, str]]] = defaultdict(list)
        self._vectorizer = TfidfVectorizer(ngram_range=(1, 2), min_df=1)

    def check(self, hive_id: str, text: str, post_id: str | None = None) -> dict:
        history = self._corpus[hive_id]

        result = {"is_duplicate": False, "duplicate_of": None, "similarity": 0.0}

        if history:
            texts = [t for _, t in history] + [text]
            try:
                matrix = self._vectorizer.fit_transform(texts)
                sims = cosine_similarity(matrix[-1], matrix[:-1])[0]
                best_idx = sims.argmax()
                best_score = float(sims[best_idx])
                if best_score >= DUPLICATE_SIMILARITY_THRESHOLD:
                    result = {
                        "is_duplicate": True,
                        "duplicate_of": history[best_idx][0],
                        "similarity": round(best_score, 4),
                    }
            except ValueError:
                pass  # empty vocabulary edge case, treat as not duplicate

        # Record this item for future comparisons regardless of outcome.
        history.append((post_id or f"anon-{len(history)}", text))
        if len(history) > MAX_CORPUS_PER_HIVE:
            history.pop(0)

        return result


_detector = DuplicateDetector()


def get_detector() -> DuplicateDetector:
    return _detector

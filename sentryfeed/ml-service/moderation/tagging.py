"""
Automatic topic tagging (proposal 3.4).

Production note: the proposal calls for LLM-based tagging (e.g. a Claude
or GPT call that returns 3-5 topic tags). That requires an external API
key and network access this sandbox doesn't have, so this module extracts
keyword-based tags via TF-IDF term ranking against the post itself as a
functional stand-in behind the same interface (`extract_tags`).

Swap step for your real deployment: replace `extract_tags` with a call to
your LLM provider's API (Anthropic Messages API, per
`anthropic_api_in_artifacts` if you want to prototype it in an Artifact
first), prompting for tags and parsing the structured response.
"""

from __future__ import annotations
import re
from sklearn.feature_extraction.text import TfidfVectorizer

_STOPWORDS = {
    "the", "a", "an", "and", "or", "but", "is", "are", "was", "were", "be",
    "been", "to", "of", "in", "on", "for", "with", "this", "that", "it",
    "as", "at", "by", "from", "i", "you", "he", "she", "we", "they",
    "not", "no", "do", "does", "did", "have", "has", "had", "will", "would",
    "can", "could", "should", "so", "if", "just", "about", "than", "then",
}

_WORD_RE = re.compile(r"[a-zA-Z][a-zA-Z0-9'-]{2,}")


def extract_tags(text: str, max_tags: int = 5) -> list[str]:
    words = [w.lower() for w in _WORD_RE.findall(text) if w.lower() not in _STOPWORDS]
    if not words:
        return []

    doc = " ".join(words)
    try:
        vectorizer = TfidfVectorizer(ngram_range=(1, 2), max_features=50)
        matrix = vectorizer.fit_transform([doc])
        scores = matrix.toarray()[0]
        terms = vectorizer.get_feature_names_out()
        ranked = sorted(zip(terms, scores), key=lambda t: t[1], reverse=True)
        tags = [t for t, s in ranked if s > 0][:max_tags]
        return tags
    except ValueError:
        return []

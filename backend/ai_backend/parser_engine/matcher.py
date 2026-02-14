from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity
import re

_model = SentenceTransformer("all-MiniLM-L6-v2")

# Technical stopwords to ignore
_STOPWORDS = {
    "and", "or", "the", "a", "an", "with", "for", "to",
    "of", "in", "on", "at", "is", "are", "be", "used",
    "role", "skills", "experience", "design", "analysis"
}


def _split_into_chunks(text: str):
    paragraphs = text.split("\n")
    return [p.strip() for p in paragraphs if len(p.strip()) > 40]


def _extract_keywords(text: str):
    words = re.findall(r'\b[a-zA-Z]{3,}\b', text.lower())
    filtered = [w for w in words if w not in _STOPWORDS]
    return set(filtered)


def _technical_keyword_score(resume_text: str, jd_text: str):
    resume_keywords = _extract_keywords(resume_text)
    jd_keywords = _extract_keywords(jd_text)

    if not jd_keywords:
        return 0.0

    matched = resume_keywords.intersection(jd_keywords)

    # Weight rare technical words more
    score = 0
    for word in matched:
        if len(word) > 6:
            score += 2   # boost longer technical words
        else:
            score += 1

    return score / (len(jd_keywords) + 1)


def calculate_match_score(resume_text: str, jd_text: str) -> float:

    if not resume_text or not jd_text:
        return 0.0

    # -------- Semantic Score --------
    resume_chunks = _split_into_chunks(resume_text)

    if resume_chunks:
        jd_embedding = _model.encode(jd_text)
        chunk_embeddings = _model.encode(resume_chunks)
        similarities = cosine_similarity(chunk_embeddings, [jd_embedding])
        semantic_score = similarities.max()
    else:
        semantic_score = 0.0

    # -------- Technical Keyword Score --------
    keyword_score = _technical_keyword_score(resume_text, jd_text)

    # -------- Hybrid Weighted Score --------
    final_score = (0.6 * semantic_score) + (0.4 * keyword_score)

    return float(final_score)

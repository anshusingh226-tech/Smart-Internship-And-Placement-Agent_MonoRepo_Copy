from sentence_transformers import SentenceTransformer
from sklearn.metrics.pairwise import cosine_similarity

# Load model once (important for performance)
_model = SentenceTransformer("all-MiniLM-L6-v2")


def calculate_match_score(resume_text: str, jd_text: str) -> float:
    """
    Calculates semantic similarity between resume text and job description text.
    Returns a float score between 0 and 1.
    """

    # Safety checks
    if not resume_text or not jd_text:
        return 0.0

    # Generate embeddings
    resume_embedding = _model.encode(resume_text)
    jd_embedding = _model.encode(jd_text)

    # Cosine similarity
    score = cosine_similarity(
        [resume_embedding],
        [jd_embedding]
    )[0][0]

    return float(score)

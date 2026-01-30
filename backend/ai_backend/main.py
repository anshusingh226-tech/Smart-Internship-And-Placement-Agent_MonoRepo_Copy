from fastapi import FastAPI
from parser_engine.parser import parse_document
from parser_engine.matcher import calculate_match_score

app = FastAPI()

@app.post("/match")
def match_resume_and_jd(data: dict):
    resume_path = data["resume_path"]
    jd_path = data["jd_path"]

    parsed_resume = parse_document(resume_path)
    parsed_jd = parse_document(jd_path)

    score = calculate_match_score(
        parsed_resume["raw_text"],
        parsed_jd["raw_text"]
    )

    return {"match_score": score}

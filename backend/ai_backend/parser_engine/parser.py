# parser_engine/parser.py

import fitz  # PyMuPDF
import re


def extract_text_from_pdf(pdf_path: str) -> str:
    """
    Extracts text from a PDF file.
    pdf_path will come FROM THE BACKEND (not hardcoded).
    Example: "uploads/resumes/user1.pdf"
    """
    try:
        doc = fitz.open(pdf_path)
        text = ""

        for page in doc:
            text += page.get_text()

        doc.close()
        return text.strip()

    except Exception as e:
        print(f"Error reading PDF: {e}")
        return ""


def clean_text(text: str) -> str:
    """
    Basic cleaning:
    - Lowercase
    - Remove extra spaces
    """
    text = text.lower()
    text = re.sub(r"\s+", " ", text)
    return text.strip()


def parse_document(pdf_path: str) -> dict:
    """
    MAIN FUNCTION the backend will call.

    Input:
        pdf_path → file path sent by backend

    Output:
        Dictionary containing cleaned raw text
    """
    raw_text = extract_text_from_pdf(pdf_path)
    cleaned_text = clean_text(raw_text)

    return {
        "raw_text": cleaned_text
    }

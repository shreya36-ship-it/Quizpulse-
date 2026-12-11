import io
from pypdf import PdfReader


MAX_PDF_SIZE_BYTES = 10 * 1024 * 1024  # 10 MB


def extract_text_from_pdf(file_bytes: bytes) -> str:
    if len(file_bytes) > MAX_PDF_SIZE_BYTES:
        raise ValueError("PDF file exceeds the 10 MB maximum size limit.")

    try:
        reader = PdfReader(io.BytesIO(file_bytes))
    except Exception as exc:
        raise ValueError(f"Unable to read PDF file. Ensure it is a valid, unencrypted PDF. ({exc})")

    if len(reader.pages) == 0:
        raise ValueError("The uploaded PDF contains zero pages.")

    extracted_pages = []
    for page in reader.pages[:40]:
        text = page.extract_text() or ""
        cleaned = " ".join(text.split())
        if cleaned:
            extracted_pages.append(cleaned)

    full_text = "\n\n".join(extracted_pages).strip()
    if len(full_text) < 80:
        raise ValueError(
            "No selectable text could be extracted from this PDF. "
            "It appears to be a scanned or image-only PDF, which requires OCR preprocessing before quiz generation."
        )

    return full_text

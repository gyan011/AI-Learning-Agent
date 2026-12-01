from pathlib import Path

from docx import Document as DocxDocument
from langchain_community.document_loaders import (
    PyPDFLoader,
    TextLoader,
)
from langchain_core.documents import Document


SUPPORTED_EXTENSIONS = {
    ".pdf",
    ".txt",
    ".docx",
}


def _load_docx(path: Path) -> list[Document]:
    doc = DocxDocument(str(path))
    parts: list[str] = [p.text for p in doc.paragraphs if p.text and p.text.strip()]
    for table in doc.tables:
        for row in table.rows:
            row_text = "\t".join(cell.text.strip() for cell in row.cells if cell.text.strip())
            if row_text:
                parts.append(row_text)
    content = "\n".join(parts).strip()
    if not content:
        return []
    return [Document(page_content=content, metadata={"source": str(path)})]


def load_document(file_path: str):
    """
    Load a PDF, TXT, or DOCX file.

    Args:
        file_path: Path to the document.

    Returns:
        A list of LangChain Document objects.
    """

    path = Path(file_path)

    if not path.exists():
        raise FileNotFoundError(
            f"File not found: {file_path}"
        )

    extension = path.suffix.lower()

    if extension not in SUPPORTED_EXTENSIONS:
        raise ValueError(
            f"Unsupported file type: {extension}. "
            f"Supported types: {SUPPORTED_EXTENSIONS}"
        )

    if extension == ".pdf":
        loader = PyPDFLoader(str(path))
        return loader.load()

    if extension == ".txt":
        loader = TextLoader(
            str(path),
            encoding="utf-8",
        )
        return loader.load()

    if extension == ".docx":
        return _load_docx(path)

    raise ValueError(
        f"Unsupported file type: {extension}"
    )


from qdrant_client import models

from config.settings import EMBEDDING_DIMENSION, EMBEDDING_MODEL


def get_embedding_model() -> str:
    """Return the configured Qdrant Cloud inference embedding model name."""
    model = (EMBEDDING_MODEL or "").strip()
    if not model:
        raise RuntimeError("EMBEDDING_MODEL is not configured.")
    return model


def get_embedding_dimension() -> int:
    """Return the vector dimension expected for the configured embedding model."""
    if EMBEDDING_DIMENSION <= 0:
        raise RuntimeError("EMBEDDING_DIMENSION must be a positive integer.")
    return EMBEDDING_DIMENSION


def build_document_inference_input(text: str) -> models.Document:
    """Build a Qdrant Cloud inference document payload for passage indexing."""
    if not text or not text.strip():
        raise ValueError("Document text cannot be empty.")

    return models.Document(
        text=text,
        model=get_embedding_model(),
    )


def build_query_inference_input(query: str) -> models.Document:
    """Build a Qdrant Cloud inference document payload for similarity search."""
    if not query or not query.strip():
        raise ValueError("Query cannot be empty.")

    return models.Document(
        text=query.strip(),
        model=get_embedding_model(),
    )

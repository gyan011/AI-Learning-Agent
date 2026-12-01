import logging

import httpx
from langchain_core.documents import Document
from qdrant_client import models
from qdrant_client.http.exceptions import ResponseHandlingException, UnexpectedResponse

from config.settings import QDRANT_COLLECTION_NAME, RETRIEVAL_K
from ingestion.embeddings import build_query_inference_input
from retrieval.vector_store import VectorStoreError, ensure_collection

logger = logging.getLogger("ai_learning_agent.retriever")


def retrieve_documents(
    query: str,
    user_id: int,
    k: int | None = None,
) -> list[Document]:
    """
    Retrieve relevant LangChain Document chunks for a specific user
    using Qdrant Cloud hosted inference.
    """
    if not query or not query.strip():
        raise ValueError("Query cannot be empty.")

    if user_id <= 0:
        raise ValueError("Invalid user ID.")

    limit = k if k is not None else RETRIEVAL_K
    if limit <= 0:
        raise ValueError("Retrieval limit must be greater than zero.")

    client = ensure_collection()
    query_input = build_query_inference_input(query)

    try:
        response = client.query_points(
            collection_name=QDRANT_COLLECTION_NAME,
            query=query_input,
            query_filter=models.Filter(
                must=[
                    models.FieldCondition(
                        key="metadata.user_id",
                        match=models.MatchValue(value=str(user_id)),
                    )
                ]
            ),
            limit=limit,
            with_payload=True,
            with_vectors=False,
        )
    except (UnexpectedResponse, ResponseHandlingException, httpx.HTTPError, OSError) as exc:
        logger.error(
            "Qdrant retrieval failed on '%s': %s",
            QDRANT_COLLECTION_NAME,
            type(exc).__name__,
        )
        raise VectorStoreError(
            "Failed to retrieve relevant study material from vector database."
        ) from exc

    documents: list[Document] = []
    for point in response.points:
        payload = point.payload or {}
        metadata = dict(payload.get("metadata") or {})
        metadata["_id"] = point.id
        metadata["_collection_name"] = QDRANT_COLLECTION_NAME

        documents.append(
            Document(
                page_content=payload.get("page_content", ""),
                metadata=metadata,
            )
        )

    return documents

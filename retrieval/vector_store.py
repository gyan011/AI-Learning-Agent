from functools import lru_cache
import logging
import uuid

import httpx
from qdrant_client import QdrantClient, models
from qdrant_client.http.exceptions import ResponseHandlingException, UnexpectedResponse
from qdrant_client.models import Distance, PayloadSchemaType, VectorParams

from config.settings import (
    QDRANT_API_KEY,
    QDRANT_BATCH_SIZE,
    QDRANT_COLLECTION_NAME,
    QDRANT_TIMEOUT,
    QDRANT_URL,
)
from ingestion.embeddings import (
    build_document_inference_input,
    get_embedding_dimension,
    get_embedding_model,
)

logger = logging.getLogger("ai_learning_agent.vector_store")

LEGACY_MINILM_COLLECTION = "ai_learning_documents"
_INITIALIZED_COLLECTIONS: set[str] = set()


def clear_collection_cache() -> None:
    """Reset the in-memory collection initialization cache (useful for tests)."""
    _INITIALIZED_COLLECTIONS.clear()


class VectorStoreError(RuntimeError):
    """Safe domain exception raised for Qdrant vector store or inference failures."""


def _validate_collection_target(collection_name: str) -> str:
    name = (collection_name or "").strip()
    if not name:
        raise RuntimeError("QDRANT_COLLECTION_NAME is not configured.")

    model = get_embedding_model().lower()
    if name == LEGACY_MINILM_COLLECTION and "e5" in model:
        raise VectorStoreError(
            "Refusing to mix E5 embeddings into the legacy MiniLM collection. "
            "Configure a dedicated E5 collection such as 'ai_learning_agent_e5'."
        )
    return name


@lru_cache(maxsize=1)
def get_qdrant_client() -> QdrantClient:
    """Return a cached QdrantClient configured for Qdrant Cloud hosted inference."""
    if not QDRANT_URL:
        raise RuntimeError("QDRANT_URL is not configured.")

    if not QDRANT_API_KEY:
        raise RuntimeError("QDRANT_API_KEY is not configured.")

    return QdrantClient(
        url=QDRANT_URL,
        api_key=QDRANT_API_KEY,
        cloud_inference=True,
        timeout=QDRANT_TIMEOUT,
    )


def _validate_existing_collection(client: QdrantClient, collection_name: str) -> None:
    expected_size = get_embedding_dimension()
    info = client.get_collection(collection_name=collection_name)
    vectors_config = info.config.params.vectors

    if not isinstance(vectors_config, VectorParams):
        raise VectorStoreError(
            f"Collection '{collection_name}' has incompatible vector configuration."
        )

    if vectors_config.size != expected_size:
        raise VectorStoreError(
            f"Collection '{collection_name}' expects {vectors_config.size} dimensions, "
            f"but configured model uses {expected_size}."
        )

    if vectors_config.distance != Distance.COSINE:
        raise VectorStoreError(
            f"Collection '{collection_name}' uses {vectors_config.distance}, "
            "expected Cosine distance."
        )


def ensure_collection(client: QdrantClient | None = None) -> QdrantClient:
    """Ensure the E5 Qdrant collection and required payload indexes exist."""
    collection_name = _validate_collection_target(QDRANT_COLLECTION_NAME)
    qdrant_client = client or get_qdrant_client()

    if client is None and collection_name in _INITIALIZED_COLLECTIONS:
        return qdrant_client

    try:
        if not qdrant_client.collection_exists(collection_name):
            qdrant_client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(
                    size=get_embedding_dimension(),
                    distance=Distance.COSINE,
                ),
            )
            logger.info(
                "Created Qdrant collection '%s' (dim=%s, distance=Cosine).",
                collection_name,
                get_embedding_dimension(),
            )
        else:
            _validate_existing_collection(qdrant_client, collection_name)

        for field_name in ("metadata.user_id", "metadata.document_uuid"):
            qdrant_client.create_payload_index(
                collection_name=collection_name,
                field_name=field_name,
                field_schema=PayloadSchemaType.KEYWORD,
            )

        if client is None:
            _INITIALIZED_COLLECTIONS.add(collection_name)

        return qdrant_client

    except VectorStoreError:
        raise
    except (UnexpectedResponse, ResponseHandlingException, httpx.HTTPError, OSError) as exc:
        logger.error(
            "Failed to verify or initialize Qdrant collection '%s': %s",
            collection_name,
            type(exc).__name__,
        )
        raise VectorStoreError(
            "Vector database service is unavailable. Please try again later."
        ) from exc


def _rollback_inserted_points(
    client: QdrantClient,
    collection_name: str,
    point_ids: list[str],
) -> None:
    if not point_ids:
        return
    try:
        client.delete(
            collection_name=collection_name,
            points_selector=models.PointIdsList(points=point_ids),
            wait=True,
        )
    except Exception as exc:
        logger.error(
            "Failed to roll back %s points in '%s': %s",
            len(point_ids),
            collection_name,
            type(exc).__name__,
        )


def create_vector_store(chunks, user_id: int) -> list[str]:
    """Embed and upsert document chunks into Qdrant Cloud using hosted inference."""
    if not chunks:
        raise ValueError("No document chunks provided.")

    if user_id <= 0:
        raise ValueError("Invalid user ID.")

    valid_chunks = [
        chunk
        for chunk in chunks
        if getattr(chunk, "page_content", None) and chunk.page_content.strip()
    ]
    if not valid_chunks:
        raise ValueError("No non-empty document chunks provided.")

    collection_name = _validate_collection_target(QDRANT_COLLECTION_NAME)
    client = ensure_collection()

    batch_size = max(1, QDRANT_BATCH_SIZE)
    inserted_ids: list[str] = []

    try:
        for start in range(0, len(valid_chunks), batch_size):
            batch = valid_chunks[start : start + batch_size]
            points: list[models.PointStruct] = []
            batch_ids: list[str] = []

            for chunk in batch:
                chunk.metadata["user_id"] = str(user_id)
                point_id = str(uuid.uuid4())
                batch_ids.append(point_id)
                points.append(
                    models.PointStruct(
                        id=point_id,
                        vector=build_document_inference_input(chunk.page_content),
                        payload={
                            "page_content": chunk.page_content,
                            "metadata": dict(chunk.metadata),
                        },
                    )
                )

            logger.info(
                "Upserting Qdrant batch %s-%s of %s into '%s'.",
                start + 1,
                start + len(batch),
                len(valid_chunks),
                collection_name,
            )

            client.upsert(
                collection_name=collection_name,
                points=points,
                wait=True,
            )
            inserted_ids.extend(batch_ids)

        return inserted_ids

    except VectorStoreError:
        _rollback_inserted_points(client, collection_name, inserted_ids)
        raise
    except (UnexpectedResponse, ResponseHandlingException, httpx.HTTPError, OSError) as exc:
        _rollback_inserted_points(client, collection_name, inserted_ids)
        logger.error(
            "Qdrant cloud inference/upsert failed on '%s': %s",
            collection_name,
            type(exc).__name__,
        )
        raise VectorStoreError(
            "Failed to index document embeddings via Qdrant Cloud inference."
        ) from exc


def delete_document_vectors(user_id: int, document_uuid: str) -> None:
    """Delete all vectors belonging to a specific user's document."""
    if user_id <= 0:
        raise ValueError("Invalid user ID.")

    clean_uuid = (document_uuid or "").strip()
    if not clean_uuid:
        raise ValueError("Document UUID cannot be empty.")

    collection_name = _validate_collection_target(QDRANT_COLLECTION_NAME)
    client = get_qdrant_client()

    try:
        if not client.collection_exists(collection_name):
            return

        ensure_collection(client=client)

        client.delete(
            collection_name=collection_name,
            points_selector=models.FilterSelector(
                filter=models.Filter(
                    must=[
                        models.FieldCondition(
                            key="metadata.user_id",
                            match=models.MatchValue(value=str(user_id)),
                        ),
                        models.FieldCondition(
                            key="metadata.document_uuid",
                            match=models.MatchValue(value=clean_uuid),
                        ),
                    ]
                )
            ),
            wait=True,
        )
        logger.info(
            "Deleted document vectors for user_id=%s document_uuid=%s from '%s'.",
            user_id,
            clean_uuid,
            collection_name,
        )

    except VectorStoreError:
        raise
    except (UnexpectedResponse, ResponseHandlingException, httpx.HTTPError, OSError) as exc:
        logger.error(
            "Failed to delete vectors from '%s': %s",
            collection_name,
            type(exc).__name__,
        )
        raise VectorStoreError(
            "Failed to delete document vectors from vector database."
        ) from exc

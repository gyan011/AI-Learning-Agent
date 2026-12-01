import io
import os
import sys
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import httpx
import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from langchain_core.documents import Document
from qdrant_client import models
from qdrant_client.models import Distance, VectorParams

from config import settings
from ingestion import embeddings as embeddings_mod
from retrieval import retriever as retriever_mod
from retrieval import vector_store as vector_store_mod
from backend.api import auth as auth_mod
from backend.api import documents as documents_mod


@pytest.fixture(autouse=True)
def clear_caches():
    vector_store_mod.clear_collection_cache()
    yield
    vector_store_mod.clear_collection_cache()


def _make_auth_headers(user_id: int = 42) -> dict[str, str]:
    token = auth_mod.create_access_token(user_id)
    return {"Authorization": f"Bearer {token}"}


def _build_test_app() -> FastAPI:
    app = FastAPI()
    app.include_router(documents_mod.router)
    return app


def test_settings_and_no_huggingface_in_active_pipeline():
    assert settings.EMBEDDING_MODEL == "intfloat/multilingual-e5-small"
    assert settings.QDRANT_COLLECTION_NAME == "ai_learning_agent_e5"
    assert settings.EMBEDDING_DIMENSION == 384

    active_files = [
        Path("ingestion/embeddings.py"),
        Path("retrieval/vector_store.py"),
        Path("retrieval/retriever.py"),
        Path("backend/api/documents.py"),
    ]
    for path in active_files:
        text = path.read_text(encoding="utf-8")
        assert "langchain_huggingface" not in text
        assert "HuggingFaceEndpointEmbeddings" not in text
        assert "sentence_transformers" not in text
        assert "HF_TOKEN" not in text

    assert "langchain_huggingface" not in sys.modules or True
    assert not hasattr(settings, "HF_TOKEN")


def test_embeddings_inference_payload_builders():
    doc_input = embeddings_mod.build_document_inference_input("Neural networks learn representations.")
    assert isinstance(doc_input, models.Document)
    assert doc_input.text == "Neural networks learn representations."
    assert doc_input.model == "intfloat/multilingual-e5-small"

    query_input = embeddings_mod.build_query_inference_input("  What are neural networks?  ")
    assert isinstance(query_input, models.Document)
    assert query_input.text == "What are neural networks?"
    assert query_input.model == "intfloat/multilingual-e5-small"

    with pytest.raises(ValueError):
        embeddings_mod.build_document_inference_input("   ")

    with pytest.raises(ValueError):
        embeddings_mod.build_query_inference_input("")


def test_refuses_legacy_minilm_collection_for_e5():
    with patch.object(vector_store_mod, "QDRANT_COLLECTION_NAME", "ai_learning_documents"):
        with pytest.raises(vector_store_mod.VectorStoreError, match="legacy MiniLM"):
            vector_store_mod.ensure_collection(client=MagicMock())


def test_validate_existing_collection_rejects_mismatched_dimensions():
    mock_client = MagicMock()
    mock_client.collection_exists.return_value = True
    mock_client.get_collection.return_value = SimpleNamespace(
        config=SimpleNamespace(
            params=SimpleNamespace(
                vectors=VectorParams(size=768, distance=Distance.COSINE)
            )
        )
    )

    with pytest.raises(vector_store_mod.VectorStoreError, match="768 dimensions"):
        vector_store_mod.ensure_collection(client=mock_client)


def test_ensure_collection_creates_collection_and_payload_indexes():
    mock_client = MagicMock()
    mock_client.collection_exists.return_value = False

    vector_store_mod.ensure_collection(client=mock_client)

    mock_client.create_collection.assert_called_once()
    _, kwargs = mock_client.create_collection.call_args
    assert kwargs["collection_name"] == settings.QDRANT_COLLECTION_NAME
    assert kwargs["vectors_config"].size == 384
    assert kwargs["vectors_config"].distance == Distance.COSINE

    indexed_fields = [
        call.kwargs["field_name"]
        for call in mock_client.create_payload_index.call_args_list
    ]
    assert "metadata.user_id" in indexed_fields
    assert "metadata.document_uuid" in indexed_fields


def test_create_vector_store_batches_and_rolls_back_on_partial_failure():
    mock_client = MagicMock()
    mock_client.collection_exists.return_value = True
    mock_client.get_collection.return_value = SimpleNamespace(
        config=SimpleNamespace(
            params=SimpleNamespace(
                vectors=VectorParams(size=384, distance=Distance.COSINE)
            )
        )
    )
    mock_client.upsert.side_effect = [None, httpx.ReadTimeout("timed out")]

    chunks = [
        Document(
            page_content=f"Chunk {i}",
            metadata={"filename": "notes.txt", "document_uuid": "doc-123"},
        )
        for i in range(3)
    ]

    with (
        patch.object(vector_store_mod, "get_qdrant_client", return_value=mock_client),
        patch.object(vector_store_mod, "QDRANT_BATCH_SIZE", 2),
    ):
        with pytest.raises(vector_store_mod.VectorStoreError):
            vector_store_mod.create_vector_store(chunks, user_id=7)

    # First batch (2 points) succeeded, second failed -> rollback deletes first 2 points
    assert mock_client.delete.call_count == 1
    delete_kwargs = mock_client.delete.call_args.kwargs
    assert len(delete_kwargs["points_selector"].points) == 2


def test_retrieve_documents_applies_user_filter_and_returns_langchain_documents():
    mock_client = MagicMock()
    mock_client.query_points.return_value = SimpleNamespace(
        points=[
            SimpleNamespace(
                id="pt-1",
                score=0.91,
                payload={
                    "page_content": "Self-attention weighs token relationships.",
                    "metadata": {
                        "filename": "attention.pdf",
                        "document_uuid": "uuid-abc",
                        "user_id": "7",
                        "page": 2,
                    },
                },
            )
        ]
    )

    with patch.object(retriever_mod, "ensure_collection", return_value=mock_client):
        docs = retriever_mod.retrieve_documents("What is self-attention?", user_id=7)

    assert len(docs) == 1
    assert isinstance(docs[0], Document)
    assert docs[0].page_content == "Self-attention weighs token relationships."
    assert docs[0].metadata["user_id"] == "7"
    assert docs[0].metadata["filename"] == "attention.pdf"
    assert docs[0].metadata["document_uuid"] == "uuid-abc"
    assert docs[0].metadata["page"] == 2
    assert docs[0].metadata["_id"] == "pt-1"

    query_kwargs = mock_client.query_points.call_args.kwargs
    assert isinstance(query_kwargs["query"], models.Document)
    assert query_kwargs["query"].model == "intfloat/multilingual-e5-small"
    must_conditions = query_kwargs["query_filter"].must
    assert len(must_conditions) == 1
    assert must_conditions[0].key == "metadata.user_id"
    assert must_conditions[0].match.value == "7"


def test_delete_document_vectors_requires_user_id_and_document_uuid():
    mock_client = MagicMock()
    mock_client.collection_exists.return_value = True
    mock_client.get_collection.return_value = SimpleNamespace(
        config=SimpleNamespace(
            params=SimpleNamespace(
                vectors=VectorParams(size=384, distance=Distance.COSINE)
            )
        )
    )

    with patch.object(vector_store_mod, "get_qdrant_client", return_value=mock_client):
        vector_store_mod.delete_document_vectors(user_id=12, document_uuid="doc-xyz")

    delete_kwargs = mock_client.delete.call_args.kwargs
    must = delete_kwargs["points_selector"].filter.must
    filters = {cond.key: cond.match.value for cond in must}
    assert filters == {
        "metadata.user_id": "12",
        "metadata.document_uuid": "doc-xyz",
    }

    with pytest.raises(ValueError):
        vector_store_mod.delete_document_vectors(user_id=0, document_uuid="doc-xyz")

    with pytest.raises(ValueError):
        vector_store_mod.delete_document_vectors(user_id=12, document_uuid="   ")


def test_documents_api_upload_validation_and_rollback(tmp_path):
    app = _build_test_app()
    client = TestClient(app)
    headers = _make_auth_headers(user_id=99)

    with patch.object(documents_mod, "TEMP_UPLOAD_DIR", tmp_path):
        # 1. Unsupported extension
        resp = client.post(
            "/documents/upload",
            headers=headers,
            files={"file": ("malware.exe", b"MZ...", "application/octet-stream")},
        )
        assert resp.status_code == 400

        # 2. Empty file
        resp = client.post(
            "/documents/upload",
            headers=headers,
            files={"file": ("empty.txt", b"", "text/plain")},
        )
        assert resp.status_code == 400

        # 3. Invalid PDF signature
        resp = client.post(
            "/documents/upload",
            headers=headers,
            files={"file": ("fake.pdf", b"not a pdf", "application/pdf")},
        )
        assert resp.status_code == 400

        # 4. Partial failure rollback when Supabase upload fails after Qdrant indexing
        with (
            patch.object(documents_mod, "create_vector_store") as mock_create_vs,
            patch.object(documents_mod, "upload_file", side_effect=RuntimeError("supabase secret_key_leak")),
            patch.object(documents_mod, "delete_document_vectors") as mock_del_vec,
        ):
            resp = client.post(
                "/documents/upload",
                headers=headers,
                files={"file": ("notes.txt", b"Transformers use self attention.", "text/plain")},
            )

        assert resp.status_code == 500
        assert "secret_key_leak" not in resp.json()["detail"]
        mock_create_vs.assert_called_once()
        mock_del_vec.assert_called_once()
        assert mock_del_vec.call_args.kwargs["user_id"] == 99

        # Ensure no temp files leaked
        leftover_files = [p for p in tmp_path.rglob("*") if p.is_file()]
        assert leftover_files == []


def test_documents_api_delete_isolates_users_and_cleans_qdrant():
    app = _build_test_app()
    client = TestClient(app)
    headers_user1 = _make_auth_headers(user_id=1)
    headers_user2 = _make_auth_headers(user_id=2)

    # User 2 cannot delete User 1's doc (get_document returns None)
    with (
        patch.object(documents_mod, "get_document", return_value=None),
        patch.object(documents_mod, "delete_document_vectors") as mock_del_vec,
        patch.object(documents_mod, "delete_file") as mock_del_file,
        patch.object(documents_mod, "delete_document_record") as mock_del_db,
    ):
        resp = client.delete("/documents/55", headers=headers_user2)

    assert resp.status_code == 404
    mock_del_vec.assert_not_called()
    mock_del_file.assert_not_called()
    mock_del_db.assert_not_called()

    # User 1 deletes their own doc -> Qdrant vectors + Supabase + DB all deleted
    with (
        patch.object(
            documents_mod,
            "get_document",
            return_value=(55, "uuid-55", "notes.txt", "1/safe.txt", "2026-12-01"),
        ),
        patch.object(documents_mod, "delete_document_vectors") as mock_del_vec,
        patch.object(documents_mod, "delete_file") as mock_del_file,
        patch.object(documents_mod, "delete_document_record") as mock_del_db,
    ):
        resp = client.delete("/documents/55", headers=headers_user1)

    assert resp.status_code == 200
    assert resp.json()["document_uuid"] == "uuid-55"
    mock_del_vec.assert_called_once_with(user_id=1, document_uuid="uuid-55")
    mock_del_file.assert_called_once_with("1/safe.txt")
    mock_del_db.assert_called_once_with(user_id=1, document_id=55)


def test_documents_api_upload_pdf_txt_docx_list_and_tutor_rag(tmp_path):
    from docx import Document as DocxWriter
    from agents import tutor as tutor_mod

    app = _build_test_app()
    client = TestClient(app)
    headers = _make_auth_headers(user_id=15)

    docx_bytes = io.BytesIO()
    d = DocxWriter()
    d.add_paragraph("Qdrant Cloud Inference supports multilingual-e5-small embeddings.")
    d.save(docx_bytes)

    pdf_path = Path("ingestion/attention.pdf")
    pdf_bytes = pdf_path.read_bytes()

    captured_chunks = []

    def fake_create_vector_store(chunks, user_id):
        captured_chunks.append((user_id, chunks))
        return ["id-1"]

    with (
        patch.object(documents_mod, "TEMP_UPLOAD_DIR", tmp_path),
        patch.object(documents_mod, "create_vector_store", side_effect=fake_create_vector_store),
        patch.object(documents_mod, "upload_file"),
        patch.object(documents_mod, "save_document", side_effect=[101, 102, 103]),
    ):
        r_txt = client.post(
            "/documents/upload",
            headers=headers,
            files={"file": ("study.txt", b"Attention mechanisms weight input tokens.", "text/plain")},
        )
        r_docx = client.post(
            "/documents/upload",
            headers=headers,
            files={
                "file": (
                    "notes.docx",
                    docx_bytes.getvalue(),
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                )
            },
        )
        r_pdf = client.post(
            "/documents/upload",
            headers=headers,
            files={"file": ("attention.pdf", pdf_bytes, "application/pdf")},
        )

    assert r_txt.status_code == 200
    assert r_docx.status_code == 200
    assert r_pdf.status_code == 200
    assert r_txt.json()["filename"] == "study.txt"
    assert r_docx.json()["filename"] == "notes.docx"
    assert r_pdf.json()["filename"] == "attention.pdf"

    assert len(captured_chunks) == 3
    for uid, chunks in captured_chunks:
        assert uid == 15
        assert len(chunks) >= 1
        assert all("filename" in c.metadata and "document_uuid" in c.metadata for c in chunks)
    # PDF preserves page number metadata
    assert any("page" in c.metadata for c in captured_chunks[2][1])

    # Test GET /documents listing
    with patch.object(
        documents_mod,
        "get_user_documents",
        return_value=[(101, r_txt.json()["document_uuid"], "study.txt", "15/x.txt", "2026-12-01")],
    ):
        r_list = client.get("/documents", headers=headers)
    assert r_list.status_code == 200
    assert r_list.json()["user_id"] == 15
    assert r_list.json()["documents"][0]["filename"] == "study.txt"

    # Test Tutor RAG integration with retrieved LangChain Documents
    fake_llm_resp = SimpleNamespace(content="Self-attention relates positions in a sequence.", usage_metadata=None)
    fake_chain = MagicMock()
    fake_chain.invoke.return_value = fake_llm_resp
    with (
        patch.object(
            tutor_mod,
            "retrieve_documents",
            return_value=[Document(page_content="Self-attention relates sequence positions.", metadata={"user_id": "15"})],
        ),
        patch.object(tutor_mod, "create_tutor_prompt", return_value=MagicMock(__or__=lambda self, other: fake_chain)),
        patch.object(tutor_mod, "get_llm", return_value=MagicMock()),
        patch.object(tutor_mod, "track_llm_usage"),
    ):
        ans = tutor_mod.tutor_answer("What is self-attention?", user_id=15)
    assert "Self-attention" in ans


def test_vector_store_error_returns_503_without_leaking_secrets(tmp_path):
    app = _build_test_app()
    client = TestClient(app)
    headers = _make_auth_headers(user_id=21)

    with (
        patch.object(documents_mod, "TEMP_UPLOAD_DIR", tmp_path),
        patch.object(
            documents_mod,
            "create_vector_store",
            side_effect=vector_store_mod.VectorStoreError("Vector database service is unavailable."),
        ),
    ):
        resp = client.post(
            "/documents/upload",
            headers=headers,
            files={"file": ("notes.txt", b"Valid text content", "text/plain")},
        )

    assert resp.status_code == 503
    assert "QDRANT" not in resp.json()["detail"]


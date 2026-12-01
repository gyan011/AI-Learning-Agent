from pathlib import Path
import uuid

from docx import Document as DocxWriter
from pypdf import PdfWriter
import pytest

from config.settings import (
    EMBEDDING_DIMENSION,
    EMBEDDING_MODEL,
    GROQ_API_KEY,
    QDRANT_API_KEY,
    QDRANT_COLLECTION_NAME,
    QDRANT_URL,
)
from ingestion.loader import load_document
from ingestion.splitter import split_documents
from retrieval.retriever import retrieve_documents
from retrieval.vector_store import (
    clear_collection_cache,
    create_vector_store,
    delete_document_vectors,
    ensure_collection,
    get_qdrant_client,
)
from agents.tutor import tutor_answer


requires_qdrant = pytest.mark.skipif(
    not QDRANT_URL or not QDRANT_API_KEY,
    reason="QDRANT_URL and QDRANT_API_KEY must be configured for live Qdrant Cloud tests.",
)


@requires_qdrant
def test_live_qdrant_cloud_collection_inference_isolation_and_deletion(tmp_path):
    clear_collection_cache()
    client = ensure_collection()

    info = client.get_collection(QDRANT_COLLECTION_NAME)
    assert info.config.params.vectors.size == EMBEDDING_DIMENSION == 384
    assert info.config.params.vectors.distance.value == "Cosine"
    assert "metadata.user_id" in info.payload_schema
    assert "metadata.document_uuid" in info.payload_schema
    assert EMBEDDING_MODEL == "intfloat/multilingual-e5-small"

    user_a = 999001
    user_b = 999002
    doc_a_uuid = f"test-{uuid.uuid4().hex}"
    doc_b_uuid = f"test-{uuid.uuid4().hex}"

    # Create real TXT, DOCX, and load existing PDF sample
    txt_path = tmp_path / "quantum_notes.txt"
    txt_path.write_text(
        "Quantum entanglement is a physical phenomenon where two particles remain correlated across distances.",
        encoding="utf-8",
    )

    docx_path = tmp_path / "baking_notes.docx"
    docx_doc = DocxWriter()
    docx_doc.add_paragraph(
        "Sourdough bread fermentation relies on wild yeast and lactic acid bacteria starter cultures."
    )
    docx_doc.save(str(docx_path))

    pdf_path = Path("ingestion/attention.pdf")
    assert pdf_path.exists(), "Expected sample PDF ingestion/attention.pdf to exist"

    pdf_doc_uuid = f"test-{uuid.uuid4().hex}"

    try:
        # 1. Load & split TXT for User A
        txt_docs = load_document(str(txt_path))
        for d in txt_docs:
            d.metadata["filename"] = "quantum_notes.txt"
            d.metadata["document_uuid"] = doc_a_uuid
        txt_chunks = split_documents(txt_docs)
        create_vector_store(txt_chunks, user_id=user_a)

        # 2. Load & split DOCX for User B
        docx_docs = load_document(str(docx_path))
        for d in docx_docs:
            d.metadata["filename"] = "baking_notes.docx"
            d.metadata["document_uuid"] = doc_b_uuid
        docx_chunks = split_documents(docx_docs)
        create_vector_store(docx_chunks, user_id=user_b)

        # 3. Load & split PDF (first 2 pages) for User A
        pdf_docs = load_document(str(pdf_path))[:2]
        for d in pdf_docs:
            d.metadata["filename"] = "attention.pdf"
            d.metadata["document_uuid"] = pdf_doc_uuid
        pdf_chunks = split_documents(pdf_docs)
        create_vector_store(pdf_chunks, user_id=user_a)

        # 4. Verify User A retrieves User A's content & metadata, and NEVER User B's
        results_a = retrieve_documents("What is quantum entanglement?", user_id=user_a)
        assert results_a
        assert all(doc.metadata.get("user_id") == str(user_a) for doc in results_a)
        assert any(doc.metadata.get("document_uuid") == doc_a_uuid for doc in results_a)
        assert all(doc.metadata.get("document_uuid") != doc_b_uuid for doc in results_a)

        # Query User A with User B's topic -> must NOT return User B's document
        cross_results = retrieve_documents("sourdough bread fermentation", user_id=user_a)
        assert all(doc.metadata.get("user_id") == str(user_a) for doc in cross_results)
        assert all(doc.metadata.get("document_uuid") != doc_b_uuid for doc in cross_results)

        # Verify PDF page metadata preserved
        pdf_results = retrieve_documents("Transformer attention mechanism", user_id=user_a)
        assert any(
            doc.metadata.get("document_uuid") == pdf_doc_uuid and "page" in doc.metadata
            for doc in pdf_results
        )

        # 5. Verify AI Tutor works end-to-end with Qdrant Cloud retrieval if GROQ_API_KEY is set
        if GROQ_API_KEY:
            answer = tutor_answer(
                question="Explain quantum entanglement based on my notes.",
                user_id=user_a,
            )
            assert isinstance(answer, str) and len(answer.strip()) > 0

        # 6. Delete User A's TXT document vectors and confirm only that document is removed
        delete_document_vectors(user_id=user_a, document_uuid=doc_a_uuid)
        after_delete_a = retrieve_documents("What is quantum entanglement?", user_id=user_a)
        assert all(doc.metadata.get("document_uuid") != doc_a_uuid for doc in after_delete_a)

        # User B's DOCX vectors must still be intact
        results_b = retrieve_documents("sourdough bread fermentation", user_id=user_b)
        assert any(doc.metadata.get("document_uuid") == doc_b_uuid for doc in results_b)

    finally:
        # Always clean up all test vectors from Qdrant Cloud
        for uid, duuid in (
            (user_a, doc_a_uuid),
            (user_a, pdf_doc_uuid),
            (user_b, doc_b_uuid),
        ):
            try:
                delete_document_vectors(user_id=uid, document_uuid=duuid)
            except Exception:
                pass

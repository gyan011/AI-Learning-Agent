import logging
from pathlib import Path
import uuid

from fastapi import (
    APIRouter,
    Depends,
    File,
    HTTPException,
    Request,
    UploadFile,
)
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt

from backend.api.auth import ALGORITHM, SECRET_KEY
from backend.core.rate_limit import limiter
from config.settings import MAX_FILE_SIZE_MB
from database.documents import (
    delete_document_record,
    get_document,
    get_user_documents,
    save_document,
)
from ingestion.loader import load_document
from ingestion.splitter import split_documents
from retrieval.vector_store import (
    VectorStoreError,
    create_vector_store,
    delete_document_vectors,
)
from utils.storage import delete_file, upload_file

logger = logging.getLogger("ai_learning_agent.documents")

router = APIRouter(
    prefix="/documents",
    tags=["Documents"],
)

security = HTTPBearer()

TEMP_UPLOAD_DIR = Path("data/uploads")
MAX_FILE_SIZE = MAX_FILE_SIZE_MB * 1024 * 1024
MAX_FILENAME_LENGTH = 255

ALLOWED_EXTENSIONS = {
    ".pdf",
    ".txt",
    ".docx",
}


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
):
    token = credentials.credentials

    try:
        payload = jwt.decode(
            token,
            SECRET_KEY,
            algorithms=[ALGORITHM],
        )

        user_id = payload.get("sub")

        if user_id is None:
            raise HTTPException(
                status_code=401,
                detail="Invalid authentication token.",
            )

        return int(user_id)

    except (JWTError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid authentication token.",
        )


def _validate_filename(raw_filename: str | None) -> tuple[str, str]:
    """Validate and sanitize an uploaded filename, returning (basename, extension)."""
    if not raw_filename or "\x00" in raw_filename:
        raise HTTPException(
            status_code=400,
            detail="Invalid filename.",
        )

    original_filename = Path(raw_filename.replace("\\", "/")).name.strip()

    if (
        not original_filename
        or original_filename in {".", ".."}
        or len(original_filename) > MAX_FILENAME_LENGTH
    ):
        raise HTTPException(
            status_code=400,
            detail="Invalid filename.",
        )

    extension = Path(original_filename).suffix.lower()

    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail="Unsupported file type. Use PDF, TXT, or DOCX.",
        )

    return original_filename, extension


def _validate_file_signature(file_path: Path, extension: str) -> None:
    """Perform basic file header validation for binary document formats."""
    with open(file_path, "rb") as f:
        header = f.read(1024)

    if extension == ".pdf" and b"%PDF-" not in header:
        raise HTTPException(
            status_code=400,
            detail="Invalid PDF file.",
        )

    if extension == ".docx" and not header.startswith(b"PK"):
        raise HTTPException(
            status_code=400,
            detail="Invalid DOCX file.",
        )


@router.post("/upload")
@limiter.limit("10/minute")
async def upload_document(
    request: Request,
    file: UploadFile = File(...),
    user_id: int = Depends(get_current_user),
):
    temporary_file_path = None
    vectors_stored = False
    file_uploaded_to_storage = False
    document_uuid = uuid.uuid4().hex
    storage_path = None

    try:
        # -----------------------------
        # Validate file
        # -----------------------------
        original_filename, extension = _validate_filename(file.filename)

        # -----------------------------
        # Generate unique filenames
        # -----------------------------
        safe_filename = f"{uuid.uuid4().hex}{extension}"
        storage_path = f"{user_id}/{safe_filename}"

        # -----------------------------
        # Temporary local storage
        # -----------------------------
        user_temp_dir = TEMP_UPLOAD_DIR / str(user_id)
        user_temp_dir.mkdir(parents=True, exist_ok=True)
        temporary_file_path = user_temp_dir / safe_filename

        # -----------------------------
        # Save uploaded file temporarily
        # -----------------------------
        file_size = 0

        with open(temporary_file_path, "wb") as buffer:
            while chunk := await file.read(1024 * 1024):
                file_size += len(chunk)

                if file_size > MAX_FILE_SIZE:
                    raise HTTPException(
                        status_code=400,
                        detail=f"File size must be less than {MAX_FILE_SIZE_MB} MB.",
                    )

                buffer.write(chunk)

        if file_size == 0:
            raise HTTPException(
                status_code=400,
                detail="Uploaded file is empty.",
            )

        _validate_file_signature(temporary_file_path, extension)

        # -----------------------------
        # Load document
        # -----------------------------
        try:
            documents = load_document(str(temporary_file_path))
        except Exception as exc:
            logger.warning(
                "Document parsing failed for user_id=%s ext=%s: %s",
                user_id,
                extension,
                type(exc).__name__,
            )
            raise HTTPException(
                status_code=400,
                detail="Could not extract content from the document.",
            ) from exc

        if not documents:
            raise HTTPException(
                status_code=400,
                detail="Could not extract content from the document.",
            )

        # -----------------------------
        # Add metadata
        # -----------------------------
        for document in documents:
            document.metadata["filename"] = original_filename
            document.metadata["document_uuid"] = document_uuid

        # -----------------------------
        # Split document
        # -----------------------------
        chunks = split_documents(documents)

        if not chunks:
            raise HTTPException(
                status_code=400,
                detail="Could not create document chunks.",
            )

        # -----------------------------
        # Store vectors in Qdrant
        # -----------------------------
        create_vector_store(
            chunks=chunks,
            user_id=user_id,
        )
        vectors_stored = True

        # -----------------------------
        # Upload original file
        # to Supabase Storage
        # -----------------------------
        upload_file(
            file_path=str(temporary_file_path),
            storage_path=storage_path,
        )
        file_uploaded_to_storage = True

        # -----------------------------
        # Save document mapping
        # -----------------------------
        document_id = save_document(
            user_id=user_id,
            document_uuid=document_uuid,
            original_filename=original_filename,
            storage_path=storage_path,
        )

        logger.info(
            "Uploaded document_id=%s document_uuid=%s user_id=%s chunks=%s",
            document_id,
            document_uuid,
            user_id,
            len(chunks),
        )

        return {
            "message": "Document uploaded and processed successfully.",
            "document_id": document_id,
            "document_uuid": document_uuid,
            "filename": original_filename,
            "user_id": user_id,
            "chunks_created": len(chunks),
        }

    except HTTPException:
        _rollback_partial_upload(
            user_id=user_id,
            document_uuid=document_uuid,
            storage_path=storage_path,
            vectors_stored=vectors_stored,
            file_uploaded_to_storage=file_uploaded_to_storage,
        )
        raise

    except VectorStoreError as exc:
        _rollback_partial_upload(
            user_id=user_id,
            document_uuid=document_uuid,
            storage_path=storage_path,
            vectors_stored=vectors_stored,
            file_uploaded_to_storage=file_uploaded_to_storage,
        )
        logger.error(
            "Vector store error during upload for user_id=%s: %s",
            user_id,
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=503,
            detail="Vector service is temporarily unavailable. Please try again later.",
        ) from exc

    except ValueError as exc:
        _rollback_partial_upload(
            user_id=user_id,
            document_uuid=document_uuid,
            storage_path=storage_path,
            vectors_stored=vectors_stored,
            file_uploaded_to_storage=file_uploaded_to_storage,
        )
        raise HTTPException(
            status_code=400,
            detail=str(exc),
        ) from exc

    except Exception as exc:
        _rollback_partial_upload(
            user_id=user_id,
            document_uuid=document_uuid,
            storage_path=storage_path,
            vectors_stored=vectors_stored,
            file_uploaded_to_storage=file_uploaded_to_storage,
        )
        logger.error(
            "Unexpected error during document upload for user_id=%s: %s",
            user_id,
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=500,
            detail="Document processing failed.",
        ) from exc

    finally:
        if temporary_file_path:
            temporary_file_path.unlink(missing_ok=True)


def _rollback_partial_upload(
    user_id: int,
    document_uuid: str,
    storage_path: str | None,
    vectors_stored: bool,
    file_uploaded_to_storage: bool,
) -> None:
    """Clean up Qdrant vectors or Supabase file if a later upload step fails."""
    if file_uploaded_to_storage and storage_path:
        try:
            delete_file(storage_path)
        except Exception as exc:
            logger.error(
                "Rollback failed deleting storage object for user_id=%s: %s",
                user_id,
                type(exc).__name__,
            )

    if vectors_stored:
        try:
            delete_document_vectors(
                user_id=user_id,
                document_uuid=document_uuid,
            )
        except Exception as exc:
            logger.error(
                "Rollback failed deleting Qdrant vectors for user_id=%s document_uuid=%s: %s",
                user_id,
                document_uuid,
                type(exc).__name__,
            )


@router.get("")
def list_documents(
    user_id: int = Depends(get_current_user),
):
    try:
        records = get_user_documents(user_id)

        documents = []

        for record in records:
            document_id = record[0]
            document_uuid = record[1]
            filename = record[2]
            storage_path = record[3]
            created_at = record[4]

            documents.append(
                {
                    "id": document_id,
                    "document_uuid": document_uuid,
                    "filename": filename,
                    "storage_path": storage_path,
                    "created_at": created_at,
                }
            )

        return {
            "user_id": user_id,
            "documents": documents,
        }

    except Exception as exc:
        logger.error(
            "Failed to list documents for user_id=%s: %s",
            user_id,
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve documents.",
        ) from exc


@router.delete("/{document_id}")
def delete_document(
    document_id: int,
    user_id: int = Depends(get_current_user),
):
    try:
        # -----------------------------
        # Get document (enforces user ownership)
        # -----------------------------
        document = get_document(
            user_id=user_id,
            document_id=document_id,
        )

        if document is None:
            raise HTTPException(
                status_code=404,
                detail="Document not found.",
            )

        (
            db_document_id,
            document_uuid,
            original_filename,
            storage_path,
            created_at,
        ) = document

        # -----------------------------
        # Delete vectors from Qdrant
        # -----------------------------
        delete_document_vectors(
            user_id=user_id,
            document_uuid=document_uuid,
        )

        # -----------------------------
        # Delete from Supabase Storage
        # -----------------------------
        delete_file(storage_path)

        # -----------------------------
        # Delete database record
        # -----------------------------
        delete_document_record(
            user_id=user_id,
            document_id=document_id,
        )

        logger.info(
            "Deleted document_id=%s document_uuid=%s user_id=%s",
            db_document_id,
            document_uuid,
            user_id,
        )

        return {
            "message": "Document deleted successfully.",
            "document_id": db_document_id,
            "document_uuid": document_uuid,
            "filename": original_filename,
        }

    except HTTPException:
        raise

    except VectorStoreError as exc:
        logger.error(
            "Vector store error deleting document_id=%s user_id=%s: %s",
            document_id,
            user_id,
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=503,
            detail="Vector service is temporarily unavailable. Please try again later.",
        ) from exc

    except Exception as exc:
        logger.error(
            "Failed to delete document_id=%s user_id=%s: %s",
            document_id,
            user_id,
            type(exc).__name__,
        )
        raise HTTPException(
            status_code=500,
            detail="Failed to delete document.",
        ) from exc

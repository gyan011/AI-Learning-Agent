import { useEffect, useRef, useState } from "react";
import {
  FileCheck2,
  FileText,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";

import { deleteDocument, getDocuments, uploadDocument } from "../services/api";
import AppLayout from "../components/AppLayout";
import { Alert, Badge, Button, Card, EmptyState, PageHeader } from "../components/ui";

const supportFeatures = [
  {
    icon: FileText,
    title: "Supported files",
    description: "PDF, TXT and DOCX",
  },
  {
    icon: Upload,
    title: "Automatic processing",
    description: "Documents are split and embedded automatically.",
  },
  {
    icon: ShieldCheck,
    title: "Private RAG",
    description: "Your documents are isolated by user account.",
  },
];

const Documents = () => {
  const fileInputRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [loadingDocuments, setLoadingDocuments] = useState(true);
  const [deletingFile, setDeletingFile] = useState(null);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  const loadDocuments = async () => {
    try {
      setLoadingDocuments(true);
      const data = await getDocuments();
      setDocuments(data.documents || []);
    } catch (err) {
      setError(err.message || "Failed to load documents.");
    } finally {
      setLoadingDocuments(false);
    }
  };

  useEffect(() => {
    loadDocuments();
  }, []);

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];

    setSuccess("");
    setError("");

    if (!file) {
      setSelectedFile(null);
      return;
    }

    const allowedTypes = [".pdf", ".txt", ".docx"];

    const extension = file.name
      .substring(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!allowedTypes.includes(extension)) {
      setSelectedFile(null);
      setError("Only PDF, TXT, and DOCX files are supported.");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      setSelectedFile(null);
      setError("File size must be less than 10 MB.");
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError("Please select a document first.");
      return;
    }

    setUploading(true);
    setSuccess("");
    setError("");

    try {
      const data = await uploadDocument(selectedFile);

      setSuccess(
        `${data.filename} uploaded successfully. ${data.chunks_created} chunks created.`
      );

      setSelectedFile(null);

      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }

      await loadDocuments();
    } catch (err) {
      setError(err.message || "Document upload failed.");
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (documentId, filename) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${filename}"?`
    );

    if (!confirmed) {
      return;
    }

    setDeletingFile(filename);
    setSuccess("");
    setError("");

    try {
      await deleteDocument(documentId);

      setSuccess(`${filename} deleted successfully.`);

      await loadDocuments();
    } catch (err) {
      setError(err.message || "Failed to delete document.");
    } finally {
      setDeletingFile(null);
    }
  };

  return (
    <AppLayout>
      <PageHeader
        title="Study Documents"
        description="Upload study material for your AI learning agents."
        icon={FileCheck2}
      />

      {/* Upload area */}
      <div
        onClick={() => fileInputRef.current?.click()}
        className="group cursor-pointer rounded-[var(--radius-xl)] border-2 border-dashed border-[var(--color-border)] bg-[var(--color-surface)] p-10 text-center transition-colors hover:border-[var(--color-primary)]/40 hover:bg-[var(--color-surface-hover)] sm:p-14"
      >
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-primary-muted)]">
          <Upload className="h-6 w-6 text-[var(--color-primary)]" />
        </div>

        <h2 className="text-base font-semibold">
          Upload your study material
        </h2>

        <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
          Click here to select a PDF, TXT, or DOCX file
        </p>

        <p className="mt-2 text-xs text-[var(--color-text-faint)]">
          Maximum file size: 10 MB
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.txt,.docx"
          onChange={handleFileChange}
          className="hidden"
        />
      </div>

      {/* Selected file */}
      {selectedFile && (
        <Card className="mt-5 flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
              <FileText className="h-5 w-5 text-[var(--color-primary)]" />
            </div>

            <div className="min-w-0">
              <p className="truncate text-sm font-medium">
                {selectedFile.name}
              </p>

              <p className="text-xs text-[var(--color-text-faint)]">
                {(selectedFile.size / (1024 * 1024)).toFixed(2)} MB
              </p>
            </div>
          </div>

          <Button loading={uploading} onClick={handleUpload} className="shrink-0">
            {uploading ? "Processing..." : "Upload"}
          </Button>
        </Card>
      )}

      {success && (
        <Alert variant="success" className="mt-5">
          {success}
        </Alert>
      )}

      {error && (
        <Alert variant="error" className="mt-5">
          {error}
        </Alert>
      )}

      {/* Documents list */}
      <section className="mt-9">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold">Your documents</h2>
            <p className="mt-0.5 text-sm text-[var(--color-text-muted)]">
              Study materials available to your AI agents.
            </p>
          </div>

          <Badge>
            {documents.length} {documents.length === 1 ? "document" : "documents"}
          </Badge>
        </div>

        {loadingDocuments ? (
          <Card className="flex items-center justify-center gap-2.5 p-10 text-sm text-[var(--color-text-muted)]">
            <Loader2 className="h-4 w-4 animate-spin" />
            Loading documents...
          </Card>
        ) : documents.length === 0 ? (
          <Card>
            <EmptyState
              icon={FileText}
              title="No documents uploaded yet"
              description="Upload study material to start using your AI agents."
            />
          </Card>
        ) : (
          <div className="space-y-2.5">
            {documents.map((document) => (
              <Card
                key={document.id}
                hoverable
                className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-muted)]">
                    <FileText className="h-4.5 w-4.5 text-[var(--color-primary)]" />
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {document.filename}
                    </p>

                    <p className="mt-0.5 text-xs text-[var(--color-text-faint)]">
                      {(document.size / (1024 * 1024)).toFixed(2)} MB
                    </p>
                  </div>
                </div>

                <Button
                  variant="danger"
                  size="sm"
                  icon={Trash2}
                  onClick={() => handleDelete(document.id, document.filename)}
                  disabled={deletingFile === document.filename}
                  className="shrink-0"
                >
                  {deletingFile === document.filename ? "Deleting..." : "Delete"}
                </Button>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* Feature notes */}
      <section className="mt-9 grid gap-4 sm:grid-cols-3">
        {supportFeatures.map((feature) => (
          <Card key={feature.title} className="p-5">
            <feature.icon className="h-4.5 w-4.5 text-[var(--color-text-secondary)]" />
            <h3 className="mt-3 text-sm font-semibold">{feature.title}</h3>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              {feature.description}
            </p>
          </Card>
        ))}
      </section>
    </AppLayout>
  );
};

export default Documents;

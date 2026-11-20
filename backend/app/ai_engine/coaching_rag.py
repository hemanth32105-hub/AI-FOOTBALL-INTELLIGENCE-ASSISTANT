import os
os.environ["OPENBLAS_NUM_THREADS"] = "1"
os.environ["OMP_NUM_THREADS"] = "1"

import re
import json
import hashlib
import logging
from pathlib import Path
from typing import List, Dict, Any, Optional, Tuple
from datetime import datetime

import numpy as np
import faiss
from sklearn.feature_extraction.text import TfidfVectorizer
from pdfminer.high_level import extract_pages
from pdfminer.layout import LTTextContainer

from backend.app.core.config import settings
from backend.app.schemas.ai import CoachingCitation

logger = logging.getLogger(__name__)

DOCUMENTS_DIR = settings.data_dir / "documents"
INDEX_DIR = settings.data_processed_dir / "faiss_coaching"
INDEX_FILE = INDEX_DIR / "coaching.index"
METADATA_FILE = INDEX_DIR / "metadata.json"
MANIFEST_FILE = INDEX_DIR / "manifest.json"
VECTOR_DIM = 512


def clean_text(text: str) -> str:
    """Clean PDF extraction artifacts."""
    text = re.sub(r'[\r\n]+', ' ', text)
    text = re.sub(r'-\s+', '', text)  # remove line-break hyphenation
    text = re.sub(r'\s{2,}', ' ', text)
    return text.strip()


class CoachingRAGService:
    def __init__(self, documents_dir: Path = DOCUMENTS_DIR, index_dir: Path = INDEX_DIR):
        self.documents_dir = Path(documents_dir)
        self.index_dir = Path(index_dir)
        self.index_file = self.index_dir / "coaching.index"
        self.metadata_file = self.index_dir / "metadata.json"
        self.manifest_file = self.index_dir / "manifest.json"
        
        self.vectorizer: Optional[TfidfVectorizer] = None
        self.index: Optional[faiss.IndexFlatIP] = None
        self.chunks: List[Dict[str, Any]] = []
        self.manifest: Dict[str, Any] = {}
        
        self.last_indexed: Optional[str] = None
        self._initialized = False

    def _ensure_initialized(self) -> None:
        if self._initialized:
            return
        self._initialized = True
        self._load_or_initialize()

    def _load_or_initialize(self) -> None:
        """Attempt to load saved index if up to date, otherwise index."""
        self.index_dir.mkdir(parents=True, exist_ok=True)
        if self.index_file.exists() and self.metadata_file.exists() and self.manifest_file.exists():
            try:
                with open(self.manifest_file, "r", encoding="utf-8") as f:
                    self.manifest = json.load(f)
                with open(self.metadata_file, "r", encoding="utf-8") as f:
                    meta = json.load(f)
                    self.chunks = meta.get("chunks", [])
                    corpus = [c["text"] for c in self.chunks]
                
                # Load FAISS index
                self.index = faiss.read_index(str(self.index_file))
                
                # Fit vectorizer to existing corpus
                if corpus:
                    self.vectorizer = TfidfVectorizer(
                        max_features=VECTOR_DIM,
                        sublinear_tf=True,
                        ngram_range=(1, 2),
                        stop_words="english",
                    )
                    self.vectorizer.fit(corpus)
                self.last_indexed = self.manifest.get("last_indexed")
                logger.info(f"Loaded existing FAISS index with {len(self.chunks)} chunks.")
                return
            except Exception as e:
                logger.warning(f"Failed to load existing index: {e}. Will re-index.")
        
        # If not loaded, run indexing
        self.index_documents(force=False)

    def _compute_file_hash(self, path: Path) -> str:
        """Compute SHA-256 hash of a file."""
        hasher = hashlib.sha256()
        with open(path, "rb") as f:
            while chunk := f.read(65536):
                hasher.update(chunk)
        return hasher.hexdigest()

    def extract_document_chunks(self, pdf_path: Path, chunk_size: int = 350, overlap: int = 50) -> List[Dict[str, Any]]:
        """Extract text page by page and generate overlapping semantic chunks with metadata."""
        doc_chunks = []
        doc_name = pdf_path.name
        doc_id = pdf_path.stem
        
        page_num = 0
        try:
            for page_layout in extract_pages(str(pdf_path)):
                page_num += 1
                page_text = "".join(
                    element.get_text()
                    for element in page_layout
                    if isinstance(element, LTTextContainer)
                )
                cleaned = clean_text(page_text)
                if not cleaned:
                    continue
                
                words = cleaned.split()
                if len(words) <= chunk_size:
                    chunk_text_str = " ".join(words)
                    chunk_id = f"{doc_id}_p{page_num}_c0"
                    content_hash = hashlib.md5(chunk_text_str.encode("utf-8")).hexdigest()
                    
                    # Detect section heading if uppercase starts the chunk
                    section = "Grassroots Coaching"
                    if len(words) > 3 and words[0].isupper() and words[1].isupper():
                        section = " ".join(words[:4])

                    doc_chunks.append({
                        "chunk_id": chunk_id,
                        "doc_id": doc_id,
                        "doc_name": doc_name,
                        "page_number": page_num,
                        "section": section,
                        "text": chunk_text_str,
                        "content_hash": content_hash,
                        "word_count": len(words),
                    })
                else:
                    step = chunk_size - overlap
                    c_idx = 0
                    for i in range(0, len(words), step):
                        chunk_words = words[i : i + chunk_size]
                        if not chunk_words or (len(chunk_words) < 30 and i > 0):
                            continue
                        chunk_text_str = " ".join(chunk_words)
                        chunk_id = f"{doc_id}_p{page_num}_c{c_idx}"
                        c_idx += 1
                        content_hash = hashlib.md5(chunk_text_str.encode("utf-8")).hexdigest()
                        
                        section = "Grassroots Coaching"
                        if len(chunk_words) > 3 and chunk_words[0].isupper() and chunk_words[1].isupper():
                            section = " ".join(chunk_words[:4])

                        doc_chunks.append({
                            "chunk_id": chunk_id,
                            "doc_id": doc_id,
                            "doc_name": doc_name,
                            "page_number": page_num,
                            "section": section,
                            "text": chunk_text_str,
                            "content_hash": content_hash,
                            "word_count": len(chunk_words),
                        })
        except Exception as e:
            logger.error(f"Error extracting PDF {pdf_path}: {e}")
        
        return doc_chunks

    def index_documents(self, force: bool = False) -> Dict[str, Any]:
        """Index all PDFs in documents_dir into FAISS CPU."""
        start_time = datetime.utcnow()
        self.index_dir.mkdir(parents=True, exist_ok=True)
        self.documents_dir.mkdir(parents=True, exist_ok=True)
        
        pdf_files = list(self.documents_dir.glob("*.pdf"))
        if not pdf_files:
            logger.warning(f"No PDF files found in {self.documents_dir}")
            return {
                "status": "empty",
                "documents_indexed": 0,
                "total_chunks": 0,
                "duration_seconds": 0.0,
                "documents": [],
            }

        # Check if manifest matches current file hashes
        current_hashes = {p.name: self._compute_file_hash(p) for p in pdf_files}
        manifest_hashes = self.manifest.get("file_hashes", {})
        
        if not force and current_hashes == manifest_hashes and self.index is not None and len(self.chunks) > 0:
            logger.info("Documents unchanged; skipping re-indexing.")
            return {
                "status": "unchanged",
                "documents_indexed": len(pdf_files),
                "total_chunks": len(self.chunks),
                "duration_seconds": 0.0,
                "documents": [p.name for p in pdf_files],
            }

        # Extract chunks from all PDFs
        all_chunks = []
        for pdf_file in pdf_files:
            chunks = self.extract_document_chunks(pdf_file)
            all_chunks.extend(chunks)

        if not all_chunks:
            logger.warning("No text chunks extracted from PDFs.")
            return {
                "status": "failed_no_content",
                "documents_indexed": len(pdf_files),
                "total_chunks": 0,
                "duration_seconds": 0.0,
                "documents": [p.name for p in pdf_files],
            }

        corpus = [c["text"] for c in all_chunks]
        self.vectorizer = TfidfVectorizer(
            max_features=VECTOR_DIM,
            sublinear_tf=True,
            ngram_range=(1, 2),
            stop_words="english",
        )
        sparse_vecs = self.vectorizer.fit_transform(corpus).toarray().astype(np.float32)
        
        # Normalize to unit length for cosine similarity (Inner Product)
        norms = np.linalg.norm(sparse_vecs, axis=1, keepdims=True)
        norms[norms == 0] = 1.0
        dense_vecs = sparse_vecs / norms

        # Build FAISS IndexFlatIP (Inner Product on normalized vectors)
        dim = dense_vecs.shape[1]
        index = faiss.IndexFlatIP(dim)
        index.add(dense_vecs)

        # Save to disk
        faiss.write_index(index, str(self.index_file))
        
        self.chunks = all_chunks
        self.index = index
        self.last_indexed = datetime.utcnow().isoformat()
        
        manifest_data = {
            "last_indexed": self.last_indexed,
            "document_count": len(pdf_files),
            "chunk_count": len(all_chunks),
            "vector_dim": dim,
            "file_hashes": current_hashes,
        }
        with open(self.manifest_file, "w", encoding="utf-8") as f:
            json.dump(manifest_data, f, indent=2)

        with open(self.metadata_file, "w", encoding="utf-8") as f:
            json.dump({"chunks": all_chunks}, f)

        self.manifest = manifest_data
        duration = (datetime.utcnow() - start_time).total_seconds()
        logger.info(f"Indexed {len(pdf_files)} documents ({len(all_chunks)} chunks) in {duration:.2f}s.")

        return {
            "status": "success",
            "documents_indexed": len(pdf_files),
            "total_chunks": len(all_chunks),
            "duration_seconds": duration,
            "documents": [p.name for p in pdf_files],
        }

    def search(self, query: str, top_k: int = 4, min_score: float = 0.05) -> List[CoachingCitation]:
        """Search coaching knowledge index for most relevant chunks."""
        self._ensure_initialized()
        if self.index is None or self.vectorizer is None or not self.chunks:
            return []

        cleaned_query = clean_text(query)
        if not cleaned_query:
            return []

        query_vec = self.vectorizer.transform([cleaned_query]).toarray().astype(np.float32)
        norm = np.linalg.norm(query_vec)
        if norm > 0:
            query_vec = query_vec / norm

        top_k = min(top_k, len(self.chunks))
        scores, indices = self.index.search(query_vec, top_k)

        citations = []
        for score, idx in zip(scores[0], indices[0]):
            if idx < 0 or idx >= len(self.chunks):
                continue
            sim_score = float(score)
            if sim_score < min_score:
                continue
            chunk = self.chunks[idx]
            # Excerpt first 280 characters with trailing ellipsis
            excerpt = chunk["text"][:280] + ("..." if len(chunk["text"]) > 280 else "")
            citations.append(
                CoachingCitation(
                    document_name=chunk.get("doc_name", "Unknown"),
                    page_number=chunk.get("page_number"),
                    chunk_id=chunk.get("chunk_id", ""),
                    section=chunk.get("section"),
                    similarity_score=round(sim_score, 4),
                    excerpt=excerpt,
                )
            )

        return citations

    def get_status(self) -> Dict[str, Any]:
        """Return RAG indexing status."""
        self._ensure_initialized()
        pdf_files = list(self.documents_dir.glob("*.pdf")) if self.documents_dir.exists() else []
        return {
            "indexed": self.index is not None and len(self.chunks) > 0,
            "document_count": len(pdf_files),
            "chunk_count": len(self.chunks),
            "last_indexed": self.last_indexed,
            "index_path": str(self.index_file),
            "documents": [p.name for p in pdf_files],
        }


coaching_rag_service = CoachingRAGService()

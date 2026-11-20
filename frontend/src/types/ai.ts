export interface EvidenceItem {
  category: string;
  metric: string;
  value: any;
  unit?: string | null;
  context?: string | null;
}

export interface CoachingCitation {
  document_name: string;
  page_number?: number | null;
  chunk_id: string;
  section?: string | null;
  similarity_score: number;
  excerpt: string;
}

export interface AIChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: string;
  intent?: string | null;
  evidence?: EvidenceItem[] | null;
  citations?: CoachingCitation[] | null;
}

export interface AIChatRequest {
  match_id: number;
  message: string;
  conversation_id?: string | null;
  model?: string | null;
  stream?: boolean;
}

export interface AIChatResponse {
  conversation_id: string;
  message: AIChatMessage;
  intent: string;
  model_used: string;
  execution_time_seconds: number;
}

export interface AIStatusResponse {
  ollama_available: boolean;
  ollama_endpoint: string;
  active_model: string;
  available_models: string[];
  rag_indexed: boolean;
  rag_document_count: number;
  rag_chunk_count: number;
  rag_last_indexed?: string | null;
}

export interface AIModelListResponse {
  models: string[];
  active_model: string;
}

export interface AIConversationSummary {
  conversation_id: string;
  match_id: number;
  title: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface AIConversationDetail {
  conversation_id: string;
  match_id: number;
  title: string;
  messages: AIChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface RAGReindexResponse {
  status: string;
  documents_indexed: number;
  total_chunks: number;
  duration_seconds: number;
  documents: string[];
}

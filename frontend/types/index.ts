export type DocumentStatus = "uploaded" | "processing" | "completed" | "failed";

export interface DocumentItem {
  id: number;
  filename: string;
  file_size: number;
  page_count: number;
  chunk_count: number;
  status: DocumentStatus;
  created_at: string;
}

export interface SourceCitation {
  document_id: number;
  filename: string;
  page_number: number;
  excerpt: string;
}

export interface ChatMessage {
  id: number;
  role: "user" | "assistant";
  content: string;
  sources?: SourceCitation[];
  created_at: string;
}

export interface Conversation {
  id: number;
  title: string;
  created_at: string;
  messages: ChatMessage[];
}
import { DocumentItem, Conversation, ChatMessage } from "@/types";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

// Initial mock documents matching the architecture specification
let mockDocuments: DocumentItem[] = [
  {
    id: 1,
    filename: "company-policy-2026.pdf",
    file_size: 2458624,
    page_count: 100,
    chunk_count: 342,
    status: "completed",
    created_at: "2026-11-25T09:30:00Z",
  },
  {
    id: 2,
    filename: "engineering-onboarding-guide.pdf",
    file_size: 1142800,
    page_count: 34,
    chunk_count: 118,
    status: "completed",
    created_at: "2026-11-26T08:15:00Z",
  },
  {
    id: 3,
    filename: "q4-security-audit.pdf",
    file_size: 890120,
    page_count: 18,
    chunk_count: 0,
    status: "processing",
    created_at: "2026-11-26T10:45:00Z",
  },
];

let mockConversations: Conversation[] = [
  {
    id: 1,
    title: "Company Leave & WFH Policy",
    created_at: "2026-11-26T10:00:00Z",
    messages: [
      {
        id: 1,
        role: "user",
        content: "How many annual leave days are available and what is the work-from-home policy?",
        created_at: "2026-11-26T10:00:05Z",
      },
      {
        id: 2,
        role: "assistant",
        content:
          "Full-time employees receive 22 paid annual leave days per calendar year. Under the hybrid work-from-home policy, employees may work remotely up to 3 days per week with manager approval.",
        sources: [
          {
            document_id: 1,
            filename: "company-policy-2026.pdf",
            page_number: 14,
            excerpt: "All full-time staff accrue 22 days of paid annual leave per calendar year...",
          },
          {
            document_id: 1,
            filename: "company-policy-2026.pdf",
            page_number: 27,
            excerpt: "Remote work is permitted up to three (3) days per week following team lead sign-off...",
          },
        ],
        created_at: "2026-11-26T10:00:08Z",
      },
    ],
  },
];

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function checkBackendHealth(): Promise<{ status: string; ollama_status: string }> {
  try {
    const res = await fetch(`${API_BASE_URL}/health`);
    if (!res.ok) throw new Error("Health check failed");
    return await res.json();
  } catch {
    return { status: "offline", ollama_status: "unreachable" };
  }
}

export async function getDocuments(): Promise<DocumentItem[]> {
  await delay(250);
  return [...mockDocuments];
}

export async function getDocumentById(id: number): Promise<DocumentItem | null> {
  await delay(200);
  return mockDocuments.find((doc) => doc.id === id) || null;
}

export async function uploadMockDocument(file: File): Promise<DocumentItem> {
  await delay(800);
  const newDoc: DocumentItem = {
    id: mockDocuments.length > 0 ? Math.max(...mockDocuments.map((d) => d.id)) + 1 : 1,
    filename: file.name,
    file_size: file.size,
    page_count: Math.max(1, Math.floor(file.size / 25000)),
    chunk_count: Math.max(4, Math.floor(file.size / 6000)),
    status: "completed",
    created_at: new Date().toISOString(),
  };
  mockDocuments = [newDoc, ...mockDocuments];
  return newDoc;
}

export async function deleteDocument(id: number): Promise<void> {
  await delay(300);
  mockDocuments = mockDocuments.filter((doc) => doc.id !== id);
}

export async function getConversations(): Promise<Conversation[]> {
  await delay(200);
  return [...mockConversations];
}

export async function askMockQuestion(
  question: string,
  documentId: number | null,
  conversationId: number | null
): Promise<{ conversation: Conversation }> {
  await delay(900);

  const targetDoc =
    mockDocuments.find((d) => d.id === documentId) ||
    mockDocuments.find((d) => d.status === "completed") ||
    mockDocuments[0];

  const userMsg: ChatMessage = {
    id: Date.now(),
    role: "user",
    content: question,
    created_at: new Date().toISOString(),
  };

  const assistantMsg: ChatMessage = targetDoc
    ? {
        id: Date.now() + 1,
        role: "assistant",
        content: `[Mock RAG Response] Based on "${targetDoc.filename}", here is the relevant section addressing your question: "${question}". (Real Qwen2.5 3B answers will connect in Phase 6.)`,
        sources: [
          {
            document_id: targetDoc.id,
            filename: targetDoc.filename,
            page_number: Math.min(5, targetDoc.page_count),
            excerpt: `Relevant extracted passage from ${targetDoc.filename} matching "${question.slice(0, 45)}..."`,
          },
        ],
        created_at: new Date().toISOString(),
      }
    : {
        id: Date.now() + 1,
        role: "assistant",
        content: "I could not find any uploaded documents to search. Please upload a PDF first.",
        created_at: new Date().toISOString(),
      };

  let conv = mockConversations.find((c) => c.id === conversationId);
  if (conv) {
    conv.messages = [...conv.messages, userMsg, assistantMsg];
  } else {
    conv = {
      id: mockConversations.length > 0 ? Math.max(...mockConversations.map((c) => c.id)) + 1 : 1,
      title: question.slice(0, 42) + (question.length > 42 ? "..." : ""),
      created_at: new Date().toISOString(),
      messages: [userMsg, assistantMsg],
    };
    mockConversations = [conv, ...mockConversations];
  }

  return { conversation: { ...conv } };
}
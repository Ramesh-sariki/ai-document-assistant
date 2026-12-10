import { DocumentItem, Conversation, ChatMessage, SourceCitation } from "@/types";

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

const delay = (ms: number, signal?: AbortSignal) =>
  new Promise<void>((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });

export interface IngestionProgress {
  document: DocumentItem;
  stageLabel: string;
  progressPercent: number;
}

export type StreamChunkEvent =
  | { type: "session"; conversation: Conversation; assistantMessageId: number }
  | { type: "token"; token: string; fullText: string }
  | { type: "sources"; sources: SourceCitation[] }
  | { type: "done"; conversation: Conversation; aborted?: boolean };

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
  return uploadDocumentWithStages(file);
}

export async function uploadDocumentWithStages(
  file: File,
  onProgress?: (progress: IngestionProgress) => void
): Promise<DocumentItem> {
  const newId = mockDocuments.length > 0 ? Math.max(...mockDocuments.map((d) => d.id)) + 1 : 1;
  const estimatedPages = Math.max(1, Math.floor(file.size / 25000));
  const estimatedChunks = Math.max(4, Math.floor(file.size / 6000));

  // Stage 1: uploaded
  let currentDoc: DocumentItem = {
    id: newId,
    filename: file.name,
    file_size: file.size,
    page_count: 0,
    chunk_count: 0,
    status: "uploaded",
    created_at: new Date().toISOString(),
  };
  mockDocuments = [currentDoc, ...mockDocuments];
  onProgress?.({
    document: currentDoc,
    stageLabel: "Validating & saving PDF...",
    progressPercent: 20,
  });
  await delay(450);

  // Stage 2: processing — Extracting text
  currentDoc = {
    ...currentDoc,
    status: "processing",
    page_count: estimatedPages,
  };
  mockDocuments = mockDocuments.map((d) => (d.id === newId ? currentDoc : d));
  onProgress?.({
    document: currentDoc,
    stageLabel: `Extracting text (${estimatedPages} pages)...`,
    progressPercent: 50,
  });
  await delay(650);

  // Stage 3: processing — Chunking & Generating Embeddings
  currentDoc = {
    ...currentDoc,
    chunk_count: estimatedChunks,
  };
  mockDocuments = mockDocuments.map((d) => (d.id === newId ? currentDoc : d));
  onProgress?.({
    document: currentDoc,
    stageLabel: "Generating embeddings (all-MiniLM-L6-v2)...",
    progressPercent: 75,
  });
  await delay(650);

  // Stage 4: processing — Indexing Vectors
  onProgress?.({
    document: currentDoc,
    stageLabel: `Indexing ${estimatedChunks} vectors in ChromaDB...`,
    progressPercent: 90,
  });
  await delay(500);

  // Stage 5: completed
  currentDoc = {
    ...currentDoc,
    status: "completed",
  };
  mockDocuments = mockDocuments.map((d) => (d.id === newId ? currentDoc : d));
  onProgress?.({
    document: currentDoc,
    stageLabel: "Completed",
    progressPercent: 100,
  });

  return currentDoc;
}

export async function deleteDocument(id: number): Promise<void> {
  await delay(300);
  mockDocuments = mockDocuments.filter((doc) => doc.id !== id);
}

export async function getConversations(): Promise<Conversation[]> {
  await delay(200);
  return [...mockConversations];
}

export async function deleteConversation(id: number): Promise<void> {
  await delay(200);
  mockConversations = mockConversations.filter((conv) => conv.id !== id);
}

function buildMockAnswerAndSources(
  question: string,
  documentId: number | null
): { answer: string; sources: SourceCitation[] } {
  const completedDocs = mockDocuments.filter((d) => d.status === "completed");
  const targetDoc =
    completedDocs.find((d) => d.id === documentId) || completedDocs[0] || mockDocuments[0];

  if (!targetDoc) {
    return {
      answer:
        "I could not find any uploaded documents to search. Please upload a completed PDF in the Documents tab first.",
      sources: [],
    };
  }

  const normalized = question.toLowerCase();

  // Rule 3 of RAG prompt: clearly state when info is not found in documents
  if (
    normalized.includes("parking") ||
    normalized.includes("stock price") ||
    normalized.includes("weather")
  ) {
    return {
      answer:
        "I could not find information addressing that topic in the uploaded document context.",
      sources: [],
    };
  }

  if (normalized.includes("maternity")) {
    return {
      answer: `Based on **${targetDoc.filename}**, maternity leave is covered under Section 4.3 (Parental & Family Leave). Eligible full-time employees receive 16 weeks of fully paid maternity leave, with an option to extend up to 8 additional weeks of unpaid job-protected leave.`,
      sources: [
        {
          document_id: targetDoc.id,
          filename: targetDoc.filename,
          page_number: Math.min(31, targetDoc.page_count || 1),
          excerpt:
            "Section 4.3 Maternity Leave: Full-time employees are eligible for 16 weeks of paid maternity leave following 6 months of continuous service...",
        },
      ],
    };
  }

  return {
    answer: `Based on **${targetDoc.filename}**, here are the key details addressing "${question}":\n\n1. All policy guidelines apply to full-time and eligible contract staff unless explicitly noted.\n2. Requests and approvals are tracked through the internal HR portal with manager sign-off.\n3. Refer to the cited passage below for the exact section wording and page reference.`,
    sources: [
      {
        document_id: targetDoc.id,
        filename: targetDoc.filename,
        page_number: Math.min(8, targetDoc.page_count || 1),
        excerpt: `Relevant extracted passage from ${targetDoc.filename} matching "${question.slice(0, 50)}"...`,
      },
    ],
  };
}

/**
 * Async generator that streams tokens every ~20ms and supports AbortSignal.
 * In Phase 6/7, swap the internal simulation loop for fetch() + ReadableStream
 * against FastAPI's streaming endpoint without changing any UI components.
 */
export async function* streamMockQuestion(params: {
  question: string;
  documentId: number | null;
  conversationId: number | null;
  signal?: AbortSignal;
}): AsyncGenerator<StreamChunkEvent, void, unknown> {
  const { question, documentId, conversationId, signal } = params;

  const userMsg: ChatMessage = {
    id: Date.now(),
    role: "user",
    content: question,
    created_at: new Date().toISOString(),
  };

  const assistantMessageId = Date.now() + 1;
  const placeholderAssistantMsg: ChatMessage = {
    id: assistantMessageId,
    role: "assistant",
    content: "",
    created_at: new Date().toISOString(),
  };

  // Create or append to conversation immediately so UI renders user prompt + streaming bubble
  let conv = mockConversations.find((c) => c.id === conversationId);
  if (conv) {
    conv = {
      ...conv,
      messages: [...conv.messages, userMsg, placeholderAssistantMsg],
    };
    mockConversations = mockConversations.map((c) => (c.id === conv!.id ? conv! : c));
  } else {
    conv = {
      id: mockConversations.length > 0 ? Math.max(...mockConversations.map((c) => c.id)) + 1 : 1,
      title: question.slice(0, 42) + (question.length > 42 ? "..." : ""),
      created_at: new Date().toISOString(),
      messages: [userMsg, placeholderAssistantMsg],
    };
    mockConversations = [conv, ...mockConversations];
  }

  yield { type: "session", conversation: { ...conv }, assistantMessageId };

  // Simulate vector embedding + ChromaDB retrieval latency
  await delay(300, signal);

  const { answer, sources } = buildMockAnswerAndSources(question, documentId);

  // Split into word/whitespace tokens so spacing and newlines stream naturally
  const tokens = answer.match(/\S+|\s+/g) ?? [answer];
  let accumulated = "";
  let wasAborted = false;

  try {
    for (const token of tokens) {
      await delay(20, signal);
      accumulated += token;

      conv = {
        ...conv,
        messages: conv.messages.map((m) =>
          m.id === assistantMessageId ? { ...m, content: accumulated } : m
        ),
      };
      mockConversations = mockConversations.map((c) => (c.id === conv!.id ? conv! : c));

      yield { type: "token", token, fullText: accumulated };
    }
  } catch (err) {
    if ((err as Error)?.name === "AbortError") {
      wasAborted = true;
    } else {
      throw err;
    }
  }

  // Attach verified source citations once generation completes (or if partial text was generated)
  const finalSources = !wasAborted && sources.length > 0 ? sources : undefined;
  conv = {
    ...conv,
    messages: conv.messages.map((m) =>
      m.id === assistantMessageId
        ? {
            ...m,
            content: accumulated || "Generation stopped.",
            sources: finalSources,
          }
        : m
    ),
  };
  mockConversations = mockConversations.map((c) => (c.id === conv!.id ? conv! : c));

  if (finalSources) {
    yield { type: "sources", sources: finalSources };
  }

  yield { type: "done", conversation: { ...conv }, aborted: wasAborted };
}

/**
 * Backwards-compatible wrapper around streamMockQuestion so existing callers
 * continue compiling until app/chat/page.tsx switches to streaming in Task 8.
 */
export async function askMockQuestion(
  question: string,
  documentId: number | null,
  conversationId: number | null
): Promise<{ conversation: Conversation }> {
  let latestConversation: Conversation | null = null;
  for await (const event of streamMockQuestion({ question, documentId, conversationId })) {
    if (event.type === "session" || event.type === "done") {
      latestConversation = event.conversation;
    }
  }
  return { conversation: latestConversation! };
}
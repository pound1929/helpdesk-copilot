export type Role = "employee" | "agent" | "editor" | "admin";
export type AnswerState =
  | "answered"
  | "clarification_needed"
  | "insufficient_evidence"
  | "service_unavailable"
  | "ticket_draft_pending"
  | "ticket_submitted";
export type TicketStatus =
  | "draft"
  | "awaiting_confirmation"
  | "queued"
  | "submitted"
  | "assigned"
  | "in_progress"
  | "resolved"
  | "closed";
export type TicketPriority = "low" | "normal" | "high" | "urgent";

export type Identity = {
  id: string;
  name: string;
  nameZh: string;
  email: string;
  tenantId: string;
  tenantName: string;
  departmentIds: string[];
  roles: Role[];
  accent: string;
};

export type KnowledgeSource = {
  id: string;
  tenantId: string;
  departmentIds: string[];
  title: string;
  titleZh: string;
  excerpt: string;
  section: string;
  version: string;
  effectiveDate: string;
  status: "draft" | "published" | "archived";
  visibility: "tenant" | "department";
};

export type Citation = {
  sourceId: string;
  title: string;
  section: string;
  excerpt: string;
};

export type ReplayScenario = {
  id: string;
  language: "en" | "zh-TW";
  keywords: string[];
  question: string;
  answer: string;
  answerState: AnswerState;
  sourceIds: string[];
  category: string;
  clarification?: string;
};

export type CopilotAnswer = {
  id: string;
  conversationId: string;
  state: AnswerState;
  content: string;
  citations: Citation[];
  category: string;
  recorded: true;
  nextAction: "none" | "clarify" | "create_ticket";
  traceId: string;
  createdAt: string;
};

export type Conversation = {
  id: string;
  tenantId: string;
  actorId: string;
  createdAt: string;
};

export type TicketDraft = {
  id: string;
  tenantId: string;
  actorId: string;
  question: string;
  summary: string;
  category: string;
  priority: TicketPriority;
  destination: string;
  nonce: string;
  payloadHash: string;
  expiresAt: string;
  status: "awaiting_confirmation" | "confirmed" | "expired";
  confirmationToken: string;
};

export type TicketReply = {
  id: string;
  author: string;
  role: "requester" | "agent";
  body: string;
  createdAt: string;
};

export type Ticket = {
  id: string;
  displayId: string;
  tenantId: string;
  requesterId: string;
  requesterName: string;
  departmentIds: string[];
  summary: string;
  category: string;
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo?: string;
  escalationReason: string;
  attemptedSteps: string[];
  sourceIds: string[];
  connectorState: "not_requested" | "simulated_pending" | "simulated_verified";
  createdAt: string;
  updatedAt: string;
  replies: TicketReply[];
};

export type AuditEvent = {
  id: string;
  tenantId: string;
  actorId: string;
  action: string;
  resourceType: string;
  resourceId: string;
  traceId: string;
  createdAt: string;
  detail: string;
};

export type KnowledgeDocument = {
  id: string;
  tenantId: string;
  title: string;
  owner: string;
  departmentIds: string[];
  status: "staged" | "approved" | "published" | "archived";
  version: string;
  chunks: number;
  updatedAt: string;
  risk: "normal" | "review";
};

export type EvaluationRun = {
  id: string;
  name: string;
  configuration: string;
  datasetHash: string;
  corpusVersion: string;
  createdAt: string;
  status: "baseline" | "candidate" | "selected";
  metrics: {
    recallAt5: [number, number];
    correctness: [number, number];
    citationSupport: [number, number];
    abstention: [number, number];
    isolation: [number, number];
    p95LatencyMs: number;
  };
};

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS vector;

CREATE TABLE tenants (
  id text PRIMARY KEY,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE departments (
  id text PRIMARY KEY,
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  name text NOT NULL,
  UNIQUE (tenant_id, name)
);

CREATE TABLE identities (
  id text PRIMARY KEY,
  display_name text NOT NULL,
  email text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE memberships (
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  identity_id text NOT NULL REFERENCES identities(id) ON DELETE CASCADE,
  roles text[] NOT NULL DEFAULT ARRAY['employee']::text[],
  active boolean NOT NULL DEFAULT true,
  PRIMARY KEY (tenant_id, identity_id),
  CHECK (roles <@ ARRAY['employee', 'agent', 'editor', 'admin']::text[])
);

CREATE TABLE department_memberships (
  tenant_id text NOT NULL,
  department_id text NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  identity_id text NOT NULL REFERENCES identities(id) ON DELETE CASCADE,
  PRIMARY KEY (department_id, identity_id),
  FOREIGN KEY (tenant_id, identity_id)
    REFERENCES memberships(tenant_id, identity_id) ON DELETE CASCADE
);

CREATE TYPE document_status AS ENUM (
  'staged',
  'approved',
  'published',
  'archived'
);

CREATE TABLE documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  title text NOT NULL,
  owner text NOT NULL,
  status document_status NOT NULL DEFAULT 'staged',
  visibility text NOT NULL CHECK (visibility IN ('tenant', 'department')),
  created_by text NOT NULL REFERENCES identities(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE document_departments (
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  department_id text NOT NULL REFERENCES departments(id) ON DELETE CASCADE,
  PRIMARY KEY (document_id, department_id)
);

CREATE TABLE document_versions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id uuid NOT NULL REFERENCES documents(id) ON DELETE CASCADE,
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  version text NOT NULL,
  content text NOT NULL,
  content_hash text NOT NULL,
  approved_by text REFERENCES identities(id),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_id, version),
  UNIQUE (document_id, content_hash)
);

CREATE TABLE knowledge_chunks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  document_version_id uuid NOT NULL
    REFERENCES document_versions(id) ON DELETE CASCADE,
  ordinal integer NOT NULL CHECK (ordinal >= 0),
  section text NOT NULL,
  content text NOT NULL,
  search_document tsvector GENERATED ALWAYS AS (
    to_tsvector('simple', coalesce(section, '') || ' ' || coalesce(content, ''))
  ) STORED,
  embedding vector(1536),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (document_version_id, ordinal)
);

CREATE INDEX knowledge_chunks_tenant_version_idx
  ON knowledge_chunks (tenant_id, document_version_id);
CREATE INDEX knowledge_chunks_search_idx
  ON knowledge_chunks USING gin (search_document);
CREATE INDEX knowledge_chunks_embedding_idx
  ON knowledge_chunks USING hnsw (embedding vector_cosine_ops);

CREATE TABLE conversations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  actor_id text NOT NULL REFERENCES identities(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TYPE answer_state AS ENUM (
  'answered',
  'clarification_needed',
  'insufficient_evidence',
  'service_unavailable',
  'ticket_draft_pending',
  'ticket_submitted'
);

CREATE TABLE answers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  conversation_id uuid NOT NULL REFERENCES conversations(id) ON DELETE CASCADE,
  actor_id text NOT NULL REFERENCES identities(id),
  question_redacted text NOT NULL,
  state answer_state NOT NULL,
  answer_text text NOT NULL,
  category text NOT NULL,
  trace_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE answer_citations (
  answer_id uuid NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  chunk_id uuid NOT NULL REFERENCES knowledge_chunks(id),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  ordinal integer NOT NULL CHECK (ordinal > 0),
  PRIMARY KEY (answer_id, ordinal)
);

CREATE TYPE ticket_priority AS ENUM ('low', 'normal', 'high', 'urgent');
CREATE TYPE ticket_status AS ENUM (
  'draft',
  'awaiting_confirmation',
  'queued',
  'submitted',
  'assigned',
  'in_progress',
  'resolved',
  'closed'
);

CREATE TABLE ticket_drafts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  actor_id text NOT NULL REFERENCES identities(id),
  question text NOT NULL,
  summary text NOT NULL,
  category text NOT NULL,
  priority ticket_priority NOT NULL DEFAULT 'normal',
  destination text NOT NULL,
  nonce uuid NOT NULL UNIQUE,
  payload_hash text NOT NULL,
  expires_at timestamptz NOT NULL,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (expires_at > created_at)
);

CREATE TABLE tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  display_id bigint GENERATED ALWAYS AS IDENTITY UNIQUE,
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  requester_id text NOT NULL REFERENCES identities(id),
  summary text NOT NULL,
  category text NOT NULL,
  priority ticket_priority NOT NULL,
  status ticket_status NOT NULL,
  connector_state text NOT NULL CHECK (
    connector_state IN (
      'simulated_pending',
      'simulated_verified',
      'not_requested'
    )
  ),
  assigned_to text REFERENCES identities(id),
  escalation_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ticket_departments (
  ticket_id uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  department_id text NOT NULL REFERENCES departments(id),
  PRIMARY KEY (ticket_id, department_id)
);

CREATE TABLE ticket_replies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  ticket_id uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  actor_id text NOT NULL REFERENCES identities(id),
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE idempotency_keys (
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  action_type text NOT NULL,
  idempotency_key text NOT NULL,
  resource_id uuid NOT NULL,
  response jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (tenant_id, action_type, idempotency_key)
);

CREATE TABLE connector_outbox (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  ticket_id uuid NOT NULL REFERENCES tickets(id) ON DELETE CASCADE,
  payload jsonb NOT NULL,
  status text NOT NULL CHECK (
    status IN ('pending', 'delivered', 'verification_required', 'failed')
  ),
  attempt_count integer NOT NULL DEFAULT 0,
  next_attempt_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX connector_outbox_dispatch_idx
  ON connector_outbox (status, next_attempt_at)
  WHERE status IN ('pending', 'verification_required');

CREATE TABLE feedback (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  answer_id uuid NOT NULL REFERENCES answers(id) ON DELETE CASCADE,
  actor_id text NOT NULL REFERENCES identities(id),
  helpful boolean NOT NULL,
  reason text NOT NULL,
  review_status text NOT NULL DEFAULT 'pending' CHECK (
    review_status IN ('pending', 'reviewed', 'dismissed')
  ),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE evaluation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  dataset_hash text NOT NULL,
  corpus_version text NOT NULL,
  configuration jsonb NOT NULL,
  metrics jsonb NOT NULL,
  created_by text NOT NULL REFERENCES identities(id),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id text NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  actor_id text NOT NULL REFERENCES identities(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text NOT NULL,
  trace_id uuid NOT NULL,
  detail_redacted text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX audit_events_tenant_created_idx
  ON audit_events (tenant_id, created_at DESC);
CREATE INDEX tickets_requester_created_idx
  ON tickets (tenant_id, requester_id, created_at DESC);
CREATE INDEX tickets_queue_idx
  ON tickets (tenant_id, status, priority, updated_at DESC);
CREATE INDEX ticket_drafts_actor_expiry_idx
  ON ticket_drafts (tenant_id, actor_id, expires_at DESC);

ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE document_versions ENABLE ROW LEVEL SECURITY;
ALTER TABLE knowledge_chunks ENABLE ROW LEVEL SECURITY;
ALTER TABLE conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE answers ENABLE ROW LEVEL SECURITY;
ALTER TABLE tickets ENABLE ROW LEVEL SECURITY;
ALTER TABLE ticket_drafts ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_events ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_departments ON departments
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_documents ON documents
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_document_versions ON document_versions
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_chunks ON knowledge_chunks
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_conversations ON conversations
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_answers ON answers
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_tickets ON tickets
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_ticket_drafts ON ticket_drafts
  USING (tenant_id = current_setting('app.tenant_id', true));
CREATE POLICY tenant_audit_events ON audit_events
  USING (tenant_id = current_setting('app.tenant_id', true));

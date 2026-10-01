"use client";

import { useMemo, useState } from "react";

import type {
  Citation,
  CopilotAnswer,
  Ticket,
  TicketDraft,
} from "@/lib/domain";

type Message =
  | { id: string; role: "user"; content: string }
  | { id: string; role: "assistant"; answer: CopilotAnswer };

const prompts = [
  {
    category: "Connectivity",
    mark: "V",
    question: "VPN 連不上，顯示 VPN-412",
  },
  {
    category: "Finance systems",
    mark: "E",
    question: "What does ERP-FI-204 mean?",
  },
  {
    category: "Account security",
    mark: "M",
    question: "I changed phones. How do I move MFA?",
  },
  {
    category: "Software access",
    mark: "S",
    question: "Can I install a new developer tool?",
  },
  {
    category: "Unsupported example",
    mark: "?",
    question: "What is the cafeteria menu today?",
  },
];

function unwrap<T>(payload: { data?: T; error?: { message: string } }) {
  if (payload.error) {
    throw new Error(payload.error.message);
  }
  return payload.data as T;
}

export function AskWorkspace() {
  const [input, setInput] = useState("");
  const [conversationId, setConversationId] = useState<string>();
  const [messages, setMessages] = useState<Message[]>([]);
  const [selectedCitation, setSelectedCitation] = useState<Citation>();
  const [draft, setDraft] = useState<TicketDraft>();
  const [ticket, setTicket] = useState<Ticket>();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string>();

  const latestAnswer = useMemo(
    () =>
      [...messages]
        .reverse()
        .find((message) => message.role === "assistant")?.answer,
    [messages],
  );

  function resetConversation() {
    setInput("");
    setConversationId(undefined);
    setMessages([]);
    setSelectedCitation(undefined);
    setDraft(undefined);
    setTicket(undefined);
    setError(undefined);
  }

  async function ask(question: string) {
    const trimmed = question.trim();
    if (!trimmed || pending) return;
    setPending(true);
    setError(undefined);
    setDraft(undefined);
    setTicket(undefined);
    setMessages((current) => [
      ...current,
      { id: crypto.randomUUID(), role: "user", content: trimmed },
    ]);
    setInput("");

    try {
      let activeConversationId = conversationId;
      if (!activeConversationId) {
        const response = await fetch("/api/v1/conversations", {
          method: "POST",
        });
        const payload = unwrap<{ id: string }>(await response.json());
        activeConversationId = payload.id;
        setConversationId(payload.id);
      }
      const response = await fetch(
        `/api/v1/conversations/${activeConversationId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ message: trimmed }),
        },
      );
      const answer = unwrap<CopilotAnswer>(await response.json());
      setMessages((current) => [
        ...current,
        { id: answer.id, role: "assistant", answer },
      ]);
      setSelectedCitation(answer.citations[0]);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Request failed.");
    } finally {
      setPending(false);
    }
  }

  async function prepareDraft() {
    const question = [...messages]
      .reverse()
      .find((message) => message.role === "user")?.content;
    if (!question || !latestAnswer) return;
    setPending(true);
    try {
      const response = await fetch("/api/v1/ticket-drafts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question,
          summary: question.slice(0, 160),
          category: latestAnswer.category,
          priority: "normal",
        }),
      });
      setDraft(unwrap<TicketDraft>(await response.json()));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Draft failed.");
    } finally {
      setPending(false);
    }
  }

  async function confirmTicket(simulator: "success" | "timeout") {
    if (!draft) return;
    setPending(true);
    try {
      const response = await fetch(
        `/api/v1/ticket-drafts/${draft.id}/confirm`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nonce: draft.nonce,
            idempotencyKey: crypto.randomUUID(),
            simulator,
            confirmationToken: draft.confirmationToken,
          }),
        },
      );
      setTicket(unwrap<Ticket>(await response.json()));
      setDraft(undefined);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Submission failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <section className="ask-grid">
      <div className="chat-card">
        <div className="chat-topline">
          <div className="chat-context">
            <span className="copilot-orb">✦</span>
            <span>
              <strong>Support Copilot</strong>
              <small>Grounded answers · permission-aware sources</small>
            </span>
          </div>
          <div className="chat-actions">
            {messages.length ? (
              <button
                type="button"
                className="text-button"
                onClick={resetConversation}
                disabled={pending}
              >
                New conversation
              </button>
            ) : null}
            <span className="mode-label">
              <span className="status-dot" />
              Replay mode
            </span>
          </div>
        </div>
        <div className="conversation" aria-live="polite">
          {messages.length === 0 ? (
            <div className="welcome-state">
              <span className="welcome-orb">H</span>
              <span className="welcome-kicker">Northstar support</span>
              <h2>What can we solve together?</h2>
              <p>
                Ask in English or Chinese. Copilot answers from approved
                knowledge, shows its evidence, and hands off safely when needed.
              </p>
              <div className="welcome-trust">
                <span>✓ Evidence linked</span>
                <span>✓ Access checked</span>
                <span>✓ Safe handoff</span>
              </div>
              <div className="prompt-grid">
                {prompts.map((prompt) => (
                  <button
                    type="button"
                    key={prompt.question}
                    onClick={() => ask(prompt.question)}
                  >
                    <span className="prompt-mark">{prompt.mark}</span>
                    <span className="prompt-copy">
                      <small>{prompt.category}</small>
                      <strong>{prompt.question}</strong>
                    </span>
                    <span className="prompt-arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="message-list">
              {messages.map((message) =>
                message.role === "user" ? (
                  <div className="message user-message" key={message.id}>
                    <p>{message.content}</p>
                  </div>
                ) : (
                  <div className="message assistant-message" key={message.id}>
                    <div className="answer-heading">
                      <span className="assistant-label">
                        <span className="copilot-orb">✦</span>
                        Copilot
                      </span>
                      <span
                        className={`answer-state state-${message.answer.state}`}
                      >
                        {message.answer.state.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p>{message.answer.content}</p>
                    {message.answer.citations.length ? (
                      <div className="citation-list">
                        {message.answer.citations.map((citation, index) => (
                          <button
                            key={citation.sourceId}
                            type="button"
                            onClick={() => setSelectedCitation(citation)}
                          >
                            <span>{index + 1}</span>
                            {citation.title}
                          </button>
                        ))}
                      </div>
                    ) : null}
                    <div className="answer-meta">
                      <span>{message.answer.category}</span>
                      <span>Trace {message.answer.traceId.slice(0, 8)}</span>
                    </div>
                  </div>
                ),
              )}
              {pending ? (
                <div className="thinking">
                  <span />
                  <span />
                  <span />
                  Checking authorized evidence
                </div>
              ) : null}
            </div>
          )}
        </div>
        {error ? (
          <div className="error-banner" role="alert">
            <span>
              <strong>Something went wrong</strong>
              {error}
            </span>
            <button type="button" onClick={() => setError(undefined)}>
              Dismiss
            </button>
          </div>
        ) : null}
        {latestAnswer?.nextAction === "create_ticket" && !draft && !ticket ? (
          <div className="handoff-bar">
            <span className="handoff-icon" aria-hidden="true">
              ↗
            </span>
            <div className="handoff-copy">
              <strong>Human handoff is available</strong>
              <span>
                Prepare a ticket, review every detail, then explicitly confirm.
              </span>
            </div>
            <button type="button" onClick={prepareDraft} disabled={pending}>
              {pending ? "Preparing…" : "Review ticket"}
            </button>
          </div>
        ) : null}
        {draft ? (
          <div className="draft-card">
            <div className="draft-heading">
              <span>
                <span className="draft-step">1</span>
                Review ticket
              </span>
              <small>Expires in 15 minutes</small>
            </div>
            <h3>{draft.summary}</h3>
            <dl>
              <div>
                <dt>Destination</dt>
                <dd>{draft.destination}</dd>
              </div>
              <div>
                <dt>Category</dt>
                <dd>{draft.category}</dd>
              </div>
              <div>
                <dt>Priority</dt>
                <dd>{draft.priority}</dd>
              </div>
            </dl>
            <div className="draft-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setDraft(undefined)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="secondary-button"
                onClick={() => confirmTicket("timeout")}
                disabled={pending}
              >
                Simulate timeout
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={() => confirmTicket("success")}
                disabled={pending}
              >
                {pending ? "Submitting…" : "Confirm & submit"}
              </button>
            </div>
          </div>
        ) : null}
        {ticket ? (
          <div className="success-banner">
            <span>✓</span>
            <div>
              <strong>
                {ticket.connectorState === "simulated_pending"
                  ? "Ticket created; connector verification pending"
                  : `Ticket ${ticket.displayId} submitted`}
              </strong>
              <p>
                The in-app ticket exists exactly once. External delivery is
                clearly labeled as simulated.
              </p>
            </div>
          </div>
        ) : null}
        <form
          className="composer"
          onSubmit={(event) => {
            event.preventDefault();
            ask(input);
          }}
        >
          <label htmlFor="question" className="sr-only">
            Ask a support question
          </label>
          <textarea
            id="question"
            value={input}
            onChange={(event) => setInput(event.currentTarget.value)}
            placeholder="Ask about VPN, MFA, ERP access, printers…"
            rows={2}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                ask(input);
              }
            }}
          />
          <div className="composer-footer">
            <span className="composer-hint">
              <span className="status-dot" />
              Sources are checked against your current access
            </span>
            <span className="keyboard-hint">
              <kbd>Enter</kbd> send · <kbd>Shift</kbd> + <kbd>Enter</kbd> line
            </span>
            <button type="submit" disabled={!input.trim() || pending}>
              {pending ? "Checking…" : "Send"} <span aria-hidden="true">↑</span>
            </button>
          </div>
        </form>
      </div>
      <aside className="evidence-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">Evidence</p>
            <h2>Authorized sources</h2>
          </div>
          <span className="source-count">
            {latestAnswer?.citations.length ?? 0}
          </span>
        </div>
        {selectedCitation ? (
          <div className="source-detail">
            <div className="source-title">
              <div className="document-icon">D</div>
              <div>
                <span className="source-type">Published knowledge</span>
                <h3>{selectedCitation.title}</h3>
                <p className="source-section">{selectedCitation.section}</p>
              </div>
            </div>
            <blockquote>{selectedCitation.excerpt}</blockquote>
            <div className="source-foot">
              <span>Access checked now</span>
              <span>Published source</span>
            </div>
          </div>
        ) : (
          <div className="empty-evidence">
            <span>⌁</span>
            <h3>No evidence selected</h3>
            <p>
              Citations appear here only after the active identity passes the
              current source policy.
            </p>
          </div>
        )}
        <div className="guardrail-card">
          <span className="shield-mark">S</span>
          <div>
            <strong>Permission aware</strong>
            <p>
              Restricted titles and excerpts are not disclosed when access is
              denied.
            </p>
          </div>
        </div>
      </aside>
    </section>
  );
}

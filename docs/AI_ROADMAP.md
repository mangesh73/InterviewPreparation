# Future AI integration

Keep evaluation generation independent of the local preview and transactional evaluation contract in practice/EvaluationService.java. A future provider can produce an untrusted draft. Include provider, model, rubric and prompt versions, retry budget, timeout, cost cap and a trace ID. Evaluate on fixed examples before changing prompts.

For RAG, require consent before reading a resume. Chunk by topic with source and access metadata, use a separate pgvector migration, scope results to the user and cite retrieved evidence. Treat retrieved text as untrusted. Test groundedness, retrieval coverage and prompt injection separately.

An optional interviewer can choose follow-ups. A reviewer can propose scores. Keep human confirmation before scheduling or persisting changes. Expose read-only MCP progress, topic search, history and due-date tools first. Add narrow write scopes, audit events and approval for test creation and result submission. No AI SDK is needed today.

# Copilot Instructions

This repository is a frontend-only React + Vite project named `mcp_user_interface`.

The next agent working here should preserve the current frontend contract and build on top of it rather than reworking it without cause.

## Project Intent

This app is a single-page chat interface for a Java backend service that exposes company-data tooling.

Current backend chat contract:

```java
public record ChatRequest(
    String message
) {}

public record ChatResponse(
    String intent,
    String reply,
    CompanyMcpTools.DepartmentEmployeesResult result
) {}
```

Frontend expectations:

- `POST /mcpservice/api/chat`
- request body: `{ "message": string }`
- response body: `{ "intent": string | null, "reply": string, "result": object | null }`

## Current Architecture

Key files:

- `src/App.tsx`: main UI component and chat interaction flow
- `src/lib/chatApi.ts`: backend URL config, connectivity probe, request execution, response parsing
- `src/types/chat.ts`: shared frontend types for chat messages and API payloads
- `src/styles.css`: all application styling

Guideline:

- keep backend communication logic in `.ts` helper files, not inside TSX components
- keep TSX focused on rendering and UI state
- if logic grows, prefer creating additional hooks or helper modules instead of bloating `App.tsx`

## Backend Connectivity Behavior

The UI currently supports backend availability detection.

Important details:

- `VITE_BACKEND_URL` defaults to `http://localhost:8080`
- `VITE_BACKEND_HEALTH_URL` is used for reachability checks
- default health URL is `http://localhost:8080/mcpservice/swagger-ui/index.html`
- do not probe the POST chat endpoint with `HEAD`; the Java backend rejected that earlier
- if a dedicated health endpoint becomes available, switch the probe to that endpoint

## Current UX Behavior

The UI currently does the following:

- shows a chat transcript in a ChatGPT-style layout
- sends only the latest user message to the backend
- keeps chat history in browser state only
- displays backend `reply` as the assistant response
- displays backend `intent` as a small label when present
- displays backend `result` as formatted JSON when present
- disables the composer when backend connectivity is down
- retries backend connectivity checks automatically every 5 seconds

If you change any of those behaviors, update the README as part of the same change.

## Extension Guidance

Preferred next steps if enhancing the app:

- add a typed renderer for `CompanyMcpTools.DepartmentEmployeesResult` once the backend fields are known
- extract chat state into a custom hook such as `useChat.ts`
- add test coverage for API parsing and connectivity behavior
- add a proper health endpoint env default once the backend provides one
- add message persistence only if explicitly desired; it does not exist today

## Constraints

- frontend only: do not assume access to backend source code
- preserve the env-configurable backend base URL
- do not silently change the Java request or response contract
- avoid adding heavy dependencies unless they solve a real need
- preserve responsive behavior in `src/styles.css`

## Local Commands

Use:

```bash
npm install
npm run dev
npm run build
```

Before finishing changes, run:

```bash
npm run build
```

## Documentation

Keep these files in sync with the code when behavior changes:

- `README.md`
- `.env.example`
- `.github/copilot-instructions.md`

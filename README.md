# MCP User Interface

💬 A React + Vite single-page chat client for a Java backend that exposes company-data tools through `/mcpservice/api/chat`.

## ✨ Overview

This project provides a ChatGPT-style frontend with:

- 💬 conversational chat UI
- 🔌 backend connectivity status and automatic reconnect checks
- 🧾 rendering of backend `reply`, `intent`, and structured `result` data
- ⚡ Vite-based local development workflow

The frontend is built to work against a Java backend contract shaped like:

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

## 🧱 Stack

- React
- TypeScript
- Vite
- Plain CSS

## 📁 Project Structure

```text
src/
  App.tsx           UI and interaction flow
  lib/chatApi.ts    Backend calls and response parsing
  types/chat.ts     Shared frontend chat types
  styles.css        Application styling
```

## ⚙️ Environment

Create a `.env` file or copy from `.env.example`.

```env
VITE_BACKEND_URL=http://localhost:8080
VITE_BACKEND_HEALTH_URL=http://localhost:8080/mcpservice/swagger-ui/index.html
```

### Variable details

- `VITE_BACKEND_URL`: Base URL of the Java backend.
- `VITE_BACKEND_HEALTH_URL`: URL used by the UI to check whether the backend is reachable.

By default:

- chat requests go to `http://localhost:8080/mcpservice/api/chat`
- connectivity checks go to `http://localhost:8080/mcpservice/swagger-ui/index.html`

## 🚀 Running Locally

Install dependencies:

```bash
npm install
```

Start the Vite dev server:

```bash
npm run dev
```

The frontend will usually be available at:

```text
http://localhost:5173
```

## 🛠️ Available Scripts

```bash
npm run dev      # start local dev server
npm run build    # create production build
npm run preview  # preview production build locally
```

## 🔗 Backend Contract

The frontend sends:

```json
{
  "message": "List all departments"
}
```

The frontend expects JSON shaped like:

```json
{
  "intent": "list_departments",
  "reply": "Here are the departments...",
  "result": {
    "departments": []
  }
}
```

### UI behavior

- ✅ `reply` is shown as the assistant message
- 🏷️ `intent` is displayed as a small label when present
- 📦 `result` is rendered as formatted JSON when present
- 🔁 if the backend is down, the UI shows a warning and keeps retrying the health URL automatically

## 🧪 Build Verification

Create a production build with:

```bash
npm run build
```

## 📝 Notes

- The frontend keeps chat history in the browser UI.
- Each backend request currently sends only the latest user message.
- If your backend exposes a dedicated health endpoint such as `/actuator/health`, point `VITE_BACKEND_HEALTH_URL` there instead of Swagger.

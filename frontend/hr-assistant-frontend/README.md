# HR Assistant — Frontend

A minimal React chat UI for your Spring AI + Groq HR assistant backend.

## Setup

```bash
npm install
npm run dev
```

Then open the URL Vite prints (usually `http://localhost:5173`).

## How it talks to your backend

- The dev server proxies any request to `/ai/*` straight to `http://localhost:8080` (your Spring Boot app), configured in `vite.config.js`. That means the browser calls `/ai/chat` on the same origin, so you don't need to set up CORS for local development.
- Each browser tab generates a random `conversationId` (via `crypto.randomUUID()`) when it loads, and sends it with every message so your backend's `ChatMemory` can keep context for that session.
- Clicking **New conversation** generates a fresh `conversationId` and clears the chat — starting a new memory thread on the backend.

## Before you move this into your real project

- Update `API_URL` in `src/App.jsx` if your backend isn't running on the same host/port setup, or if you're not using the Vite proxy (e.g., point it at your real API's full URL, and set up CORS on the Spring Boot side with `@CrossOrigin` or a `CorsConfigurationSource` bean).
- If you add user login later, swap the random `conversationId` for something tied to the logged-in user (e.g., `userId` + date) so each employee's HR conversation is properly scoped.

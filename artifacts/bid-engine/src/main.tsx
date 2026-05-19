import { setBaseUrl } from "@workspace/api-client-react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "@/components/error-boundary";
import "./index.css";

function showBootError(message: string) {
  const root = document.getElementById("root");
  if (!root) return;
  root.innerHTML = `<pre style="margin:1.5rem;font-family:ui-monospace,monospace;color:#f87171;white-space:pre-wrap">${message}</pre>`;
}

window.addEventListener(
  "error",
  (event) => {
    if (document.getElementById("root")?.childElementCount) return;
    showBootError(event.message || String(event.error ?? "Unknown error"));
  },
  true,
);

window.addEventListener("unhandledrejection", (event) => {
  if (document.getElementById("root")?.childElementCount) return;
  const reason = event.reason;
  showBootError(reason instanceof Error ? reason.message : String(reason));
});

const apiBase = import.meta.env.VITE_API_BASE_URL as string | undefined;
if (apiBase) {
  setBaseUrl(apiBase.replace(/\/+$/, ""));
}

const rootEl = document.getElementById("root");
if (!rootEl) {
  throw new Error("Missing #root element");
}

try {
  createRoot(rootEl).render(
    <ErrorBoundary>
      <App />
    </ErrorBoundary>,
  );
} catch (error) {
  showBootError(error instanceof Error ? error.message : String(error));
}

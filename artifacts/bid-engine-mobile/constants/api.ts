import { setBaseUrl } from "@workspace/api-client-react";

const PRODUCTION_API_BASE =
  "https://bid-engine-api-887318147960.us-central1.run.app";

export function initApiBaseUrl() {
  const apiBase = process.env.EXPO_PUBLIC_API_BASE_URL ?? PRODUCTION_API_BASE;
  if (apiBase) {
    setBaseUrl(apiBase.replace(/\/+$/, ""));
    return;
  }
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) {
    setBaseUrl(`https://${domain}`);
  }
}

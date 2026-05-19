import { setBaseUrl } from "@workspace/api-client-react";

export function initApiBaseUrl() {
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain) {
    setBaseUrl(`https://${domain}`);
  }
}

import { environment } from '../../environments/environment';

declare global {
  interface Window {
    __FINANCASLAR_CONFIG__?: {
      apiUrl?: string;
    };
  }
}

export function getApiBaseUrl(): string {
  const runtimeUrl = window.__FINANCASLAR_CONFIG__?.apiUrl?.trim();
  const base = runtimeUrl && runtimeUrl.length > 0 ? runtimeUrl : environment.apiUrl;
  return base.replace(/\/+$/, '');
}

export interface RuntimeErrorPayload {
  message: string;
  stack?: string;
  source: 'boundary' | 'window' | 'unhandledrejection';
  componentStack?: string;
  url: string;
  timestamp: string;
}

declare global {
  interface Window {
    __SATRIA_ERRORS__?: RuntimeErrorPayload[];
  }
}

const seenFingerprints = new Set<string>();
let handlersInstalled = false;

export function reportRuntimeError(
  error: unknown,
  source: RuntimeErrorPayload['source'],
  componentStack?: string,
): void {
  if (typeof window === 'undefined') return;

  const message =
    error instanceof Error
      ? error.message
      : typeof error === 'string'
        ? error
        : 'Unknown runtime error';
  const stack = error instanceof Error ? error.stack : undefined;
  const fingerprint = `${source}:${message}`;

  if (seenFingerprints.has(fingerprint)) return;
  seenFingerprints.add(fingerprint);

  const payload: RuntimeErrorPayload = {
    message,
    stack,
    source,
    componentStack,
    url: window.location.href,
    timestamp: new Date().toISOString(),
  };

  window.__SATRIA_ERRORS__ = [...(window.__SATRIA_ERRORS__ ?? []).slice(-4), payload];

  if (import.meta.env.DEV) {
    console.error(`[ErrorReporter:${source}]`, error, componentStack ?? '');
  }

  const endpoint = import.meta.env.VITE_ERROR_ENDPOINT as string | undefined;
  if (endpoint && typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
    try {
      const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
      navigator.sendBeacon(endpoint, blob);
    } catch {
      // Never let telemetry throw inside an error handler
    }
  }
}

export function installGlobalErrorHandlers(): void {
  if (typeof window === 'undefined' || handlersInstalled) return;
  handlersInstalled = true;

  window.addEventListener('error', (event) => {
    reportRuntimeError(event.error ?? event.message, 'window');
  });

  window.addEventListener('unhandledrejection', (event) => {
    reportRuntimeError(event.reason, 'unhandledrejection');
  });
}

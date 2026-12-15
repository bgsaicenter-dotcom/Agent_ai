export interface RuntimeEnvConfig {
  APP_NAME: string;
  API_BASE_URL: string;
  WS_URL: string;
  BACKEND_HEALTH_URL: string;
  WEBRTC_SIGNALING_URL: string;
  BACKEND_ENABLED: boolean;
}

declare global {
  var __AETHER_RUNTIME_CONFIG__: Partial<RuntimeEnvConfig> | undefined;
}

export function getEnvironmentConfig(): RuntimeEnvConfig {
  const runtime =
    (typeof globalThis !== 'undefined' ? globalThis.__AETHER_RUNTIME_CONFIG__ : undefined) ?? {};

  return {
    APP_NAME:
      runtime.APP_NAME ||
      import.meta.env.VITE_APP_NAME ||
      'Aether',
    API_BASE_URL:
      runtime.API_BASE_URL ||
      import.meta.env.VITE_API_BASE_URL ||
      'http://localhost:8000/api/v1',
    WS_URL:
      runtime.WS_URL ||
      import.meta.env.VITE_WS_URL ||
      'ws://localhost:8000/ws',
    BACKEND_HEALTH_URL:
      runtime.BACKEND_HEALTH_URL ||
      import.meta.env.VITE_BACKEND_HEALTH_URL ||
      'http://localhost:8000/api/v1/health',
    WEBRTC_SIGNALING_URL:
      runtime.WEBRTC_SIGNALING_URL ||
      import.meta.env.VITE_WEBRTC_SIGNALING_URL ||
      'ws://localhost:8000/webrtc/signal',
    BACKEND_ENABLED:
      runtime.BACKEND_ENABLED ??
      import.meta.env.VITE_ENABLE_BACKEND_INTEGRATION === 'true',
  };
}

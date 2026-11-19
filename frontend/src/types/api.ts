export interface HealthResponse {
  status: string;
  app: string;
  version: string;
  environment: string;
  timestamp: string;
  system: {
    python_version: string;
    platform: string;
    api_prefix: string;
  };
}

export interface NavigationItem {
  name: string;
  path: string;
  icon: string;
  description: string;
  phase: string;
}

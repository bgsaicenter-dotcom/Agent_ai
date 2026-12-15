import { apiRequest } from './client';
import { API_ENDPOINTS } from './endpoints';

export type AutomationTriggerType = 'scheduled' | 'recurring' | 'event';
export type AutomationProvider = 'langgraph' | 'n8n' | 'composio' | 'zapier';

export interface AutomationCapabilities {
  scheduled: boolean;
  recurring: boolean;
  eventTriggered: boolean;
  supportedProviders: AutomationProvider[];
}

export interface AutomationRule {
  id: string;
  name: string;
  description: string;
  triggerType: AutomationTriggerType;
  scheduleExpression?: string;
  eventSource?: string;
  provider: AutomationProvider;
  requireApproval: boolean;
  enabled: boolean;
  lastRunAt?: string;
  nextRunAt?: string;
}

export const EMPTY_AUTOMATION_CAPABILITIES: AutomationCapabilities = {
  scheduled: false,
  recurring: false,
  eventTriggered: false,
  supportedProviders: [],
};

export function fetchAutomationCapabilities(): Promise<AutomationCapabilities> {
  return apiRequest<AutomationCapabilities>(API_ENDPOINTS.automations.capabilities);
}

export function fetchAutomations(): Promise<AutomationRule[]> {
  return apiRequest<AutomationRule[]>(API_ENDPOINTS.automations.list);
}

export function createAutomation(
  payload: Omit<AutomationRule, 'id' | 'lastRunAt' | 'nextRunAt'>
): Promise<AutomationRule> {
  return apiRequest<AutomationRule>(API_ENDPOINTS.automations.list, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function updateAutomation(
  id: string,
  partial: Partial<AutomationRule>
): Promise<AutomationRule> {
  return apiRequest<AutomationRule>(API_ENDPOINTS.automations.detail(id), {
    method: 'PATCH',
    body: JSON.stringify(partial),
  });
}

export function deleteAutomation(id: string): Promise<void> {
  return apiRequest<void>(API_ENDPOINTS.automations.detail(id), {
    method: 'DELETE',
  });
}

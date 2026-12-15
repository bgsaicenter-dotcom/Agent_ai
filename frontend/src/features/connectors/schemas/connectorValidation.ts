import type { McpTransportType } from '../types/connector';

const RAW_SECRET_PATTERNS = [
  /^sk-[a-zA-Z0-9_-]{10,}/i,
  /^ghp_[a-zA-Z0-9]{10,}/i,
  /^github_pat_[a-zA-Z0-9_]{10,}/i,
  /^xoxb-[a-zA-Z0-9-]{10,}/i,
  /^AIza[0-9A-Za-z_-]{20,}/,
  /^Bearer\s+[a-zA-Z0-9._-]{12,}/i,
];

export function containsRawSecret(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return false;
  return RAW_SECRET_PATTERNS.some((pattern) => pattern.test(trimmed));
}

export function validateServerUrl(rawUrl: string): { valid: boolean; reason?: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { valid: false, reason: 'Enter a valid server URL.' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { valid: false, reason: 'Enter a valid server URL using https:// or http://.' };
    }
    if (!parsed.hostname) {
      return { valid: false, reason: 'Enter a valid server URL with a hostname.' };
    }
    const isLocalhost =
      parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
    if (parsed.protocol === 'http:' && !isLocalhost) {
      return {
        valid: false,
        reason: 'Secure HTTPS connection required for remote MCP servers.',
      };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'Enter a valid server URL (e.g. https://mcp.to.design).' };
  }
}

export function exportSanitizedMcpJson(
  accounts: {
    connectorSlug: string;
    isCustomMcp: boolean;
    serverUrl?: string;
    transportType?: string;
    stdioPresetId?: string;
  }[]
): string {
  const mcpServers: Record<string, Record<string, unknown>> = {};
  for (const acc of accounts) {
    if (!acc.isCustomMcp) continue;
    if (acc.serverUrl) {
      // Strip any query params that might carry secret tokens
      let cleanUrl = acc.serverUrl;
      try {
        const u = new URL(acc.serverUrl);
        u.search = '';
        cleanUrl = u.toString().replace(/\/$/, '') || acc.serverUrl;
      } catch {
        // keep as-is
      }
      mcpServers[acc.connectorSlug] = {
        url: cleanUrl,
        ...(acc.transportType ? { transport: acc.transportType } : {}),
      };
    } else if (acc.stdioPresetId) {
      mcpServers[acc.connectorSlug] = {
        preset: acc.stdioPresetId,
        transport: 'stdio-backend-managed',
      };
    }
  }
  return JSON.stringify({ mcpServers }, null, 2);
}

export interface ImportedCustomMcp {
  name: string;
  transportType: McpTransportType;
  serverUrl?: string;
  stdioPresetId?: string;
  warnings: string[];
}

const APPROVED_PRESETS = new Map<string, string>([
  ['@modelcontextprotocol/server-postgres', 'preset_postgres'],
  ['@modelcontextprotocol/server-filesystem', 'preset_filesystem'],
  ['mongodb-mcp-server', 'preset_mongodb'],
  ['playwright-mcp', 'preset_playwright'],
]);

export function parseSanitizedMcpJson(rawJson: string): {
  servers: ImportedCustomMcp[];
  errors: string[];
} {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { servers: [], errors: ['Invalid JSON syntax.'] };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { servers: [], errors: ['Configuration must be a JSON object.'] };
  }

  const root = parsed as Record<string, unknown>;
  const mapObj =
    (root.mcpServers as Record<string, unknown> | undefined) ??
    (root.servers as Record<string, unknown> | undefined) ??
    root;

  const servers: ImportedCustomMcp[] = [];
  const errors: string[] = [];

  for (const [key, entry] of Object.entries(mapObj)) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const warnings: string[] = [];

    if (typeof rec.url === 'string') {
      const check = validateServerUrl(rec.url);
      if (!check.valid) {
        errors.push(`"${key}": ${check.reason}`);
        continue;
      }
      servers.push({
        name: key,
        transportType: rec.transport === 'sse' ? 'legacy-sse' : 'streamable-http',
        serverUrl: rec.url.trim(),
        warnings,
      });
    } else if (typeof rec.command === 'string') {
      const argsStr = Array.isArray(rec.args) ? rec.args.map(String).join(' ') : '';
      let presetId: string | undefined;
      for (const [pkg, id] of APPROVED_PRESETS.entries()) {
        if (argsStr.includes(pkg) || rec.command.includes(pkg)) {
          presetId = id;
          break;
        }
      }
      if (!presetId) {
        errors.push(
          `"${key}": Arbitrary shell commands cannot be imported. Use a Remote URL or an approved backend preset.`
        );
        continue;
      }
      if (rec.env && typeof rec.env === 'object') {
        warnings.push('Inline secrets in "env" were removed for your security.');
      }
      servers.push({
        name: key,
        transportType: 'stdio-backend-managed',
        stdioPresetId: presetId,
        warnings,
      });
    } else {
      errors.push(`"${key}": Missing a valid "url" or approved preset.`);
    }
  }

  return { servers, errors };
}

import { useState, type FormEvent } from 'react';
import { AlertCircle, ChevronDown, ChevronUp, FileJson, ShieldAlert, X } from 'lucide-react';
import { Button } from '../../../components/ui/Button';
import { Input, Select, Textarea } from '../../../components/ui/FormControls';
import {
  containsRawSecret,
  validateServerUrl,
} from '../schemas/connectorValidation';
import { useConnectorStore } from '../stores/useConnectorStore';
import type { CustomAuthMethod, McpTransportType } from '../types/connector';

interface CustomMcpDialogProps {
  open: boolean;
  onClose: () => void;
}

export function CustomMcpDialog({ open, onClose }: CustomMcpDialogProps) {
  const addCustomMcpConnector = useConnectorStore((s) => s.addCustomMcpConnector);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [serverUrl, setServerUrl] = useState('');
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [showJsonImport, setShowJsonImport] = useState(false);
  const [jsonInput, setJsonInput] = useState('');

  const [transportType, setTransportType] = useState<McpTransportType>('streamable-http');
  const [authMethod, setAuthMethod] = useState<CustomAuthMethod>('auto');
  const [credentialRef, setCredentialRef] = useState('');
  const [protocolVersion, setProtocolVersion] = useState('auto');
  const [timeoutSeconds, setTimeoutSeconds] = useState(30);
  const [trusted, setTrusted] = useState(false);

  const [urlError, setUrlError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const handleImportJson = () => {
    setFormError(null);
    setUrlError(null);
    if (!jsonInput.trim()) return;
    if (containsRawSecret(jsonInput)) {
      setFormError(
        'Imported JSON contains a raw secret or token. Remove credentials and use a backend secret reference instead.'
      );
      return;
    }
    try {
      const parsed = JSON.parse(jsonInput) as Record<string, unknown>;
      let importedName = '';
      let importedUrl = '';
      let importedTransport: McpTransportType = 'streamable-http';

      if (parsed.mcpServers && typeof parsed.mcpServers === 'object') {
        const entries = Object.entries(parsed.mcpServers as Record<string, Record<string, unknown>>);
        if (entries.length > 0) {
          const [key, cfg] = entries[0];
          importedName = key;
          importedUrl = typeof cfg.url === 'string' ? cfg.url : typeof cfg.serverUrl === 'string' ? cfg.serverUrl : '';
          if (cfg.transport === 'sse' || cfg.transport === 'legacy-sse') {
            importedTransport = 'legacy-sse';
          }
        }
      } else {
        importedName = typeof parsed.name === 'string' ? parsed.name : '';
        importedUrl =
          typeof parsed.url === 'string'
            ? parsed.url
            : typeof parsed.serverUrl === 'string'
            ? parsed.serverUrl
            : '';
        if (parsed.transport === 'sse' || parsed.transport === 'legacy-sse') {
          importedTransport = 'legacy-sse';
        }
      }

      if (!importedUrl) {
        setFormError('No remote MCP server URL found in the JSON configuration.');
        return;
      }

      const check = validateServerUrl(importedUrl);
      if (!check.valid) {
        setUrlError(check.reason ?? 'Enter a valid server URL.');
        return;
      }

      if (importedName) setName(importedName);
      setServerUrl(importedUrl);
      setTransportType(importedTransport);
      setShowJsonImport(false);
      setJsonInput('');
    } catch {
      setFormError('Invalid JSON format. Paste a valid MCP server JSON object.');
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setUrlError(null);
    setFormError(null);

    if (!name.trim()) {
      setFormError('Enter a connector name.');
      return;
    }

    const urlCheck = validateServerUrl(serverUrl);
    if (!urlCheck.valid) {
      setUrlError(urlCheck.reason ?? 'Enter a valid server URL.');
      return;
    }

    if (containsRawSecret(credentialRef)) {
      setFormError(
        'Do not enter raw API keys or tokens. Use a backend secret reference (e.g. vault://mcp/service).'
      );
      return;
    }

    if (!trusted) {
      setFormError('Please confirm that you trust this external MCP server before adding it.');
      return;
    }

    addCustomMcpConnector({
      name: name.trim(),
      serverUrl: serverUrl.trim(),
      transportType,
      authMethod,
      credentialRef: credentialRef.trim() || undefined,
      protocolVersion,
      timeoutSeconds,
    });

    setName('');
    setDescription('');
    setServerUrl('');
    setCredentialRef('');
    setTrusted(false);
    onClose();
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label="Add Custom MCP Connector"
    >
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-border bg-card shadow-2xl overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-lg font-semibold tracking-tight">Add Custom MCP Connector</h2>
            <p className="text-xs text-muted-foreground mt-0.5">
              Connect to any MCP-compatible server (e.g. https://mcp.to.design).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close panel"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-accent"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between space-y-4 text-xs">
          <div className="space-y-4">
        <div className="rounded-xl border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setShowJsonImport((v) => !v)}
            className="flex w-full items-center justify-between px-3 py-2 text-left font-medium hover:bg-accent/40"
          >
            <span className="inline-flex items-center gap-1.5">
              <FileJson className="h-3.5 w-3.5 text-primary" />
              Import MCP JSON Configuration
            </span>
            {showJsonImport ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
          </button>
          {showJsonImport && (
            <div className="border-t border-border p-3 space-y-2 bg-muted/20">
              <Textarea
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder={'{\n  "mcpServers": {\n    "html-to-design": { "url": "https://mcp.to.design" }\n  }\n}'}
                className="min-h-[84px] font-mono text-[11px]"
              />
              <Button type="button" size="sm" variant="outline" onClick={handleImportJson}>
                Apply JSON
              </Button>
            </div>
          )}
        </div>

        {formError && (
          <div className="flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2.5 text-rose-500">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        <div className="space-y-1.5">
          <label className="font-medium" htmlFor="custom-mcp-name">
            Name *
          </label>
          <Input
            id="custom-mcp-name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., html.to.design"
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-medium" htmlFor="custom-mcp-desc">
            Description (optional)
          </label>
          <Textarea
            id="custom-mcp-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What this connector helps you do"
            className="min-h-[60px]"
          />
        </div>

        <div className="space-y-1.5">
          <label className="font-medium" htmlFor="custom-mcp-url">
            MCP Server URL *
          </label>
          <Input
            id="custom-mcp-url"
            type="url"
            value={serverUrl}
            onChange={(e) => {
              setServerUrl(e.target.value);
              if (urlError) setUrlError(null);
            }}
            placeholder="https://mcp.to.design"
            aria-invalid={Boolean(urlError)}
            required
          />
          {urlError && (
            <p className="flex items-center gap-1.5 text-[11px] text-rose-500 pt-0.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              {urlError}
            </p>
          )}
        </div>

        {/* Expandable Advanced Settings */}
        <div className="rounded-xl border border-border overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between px-3.5 py-2.5 font-medium hover:bg-accent/40 transition-colors"
          >
            <span>Advanced Settings</span>
            {showAdvanced ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {showAdvanced && (
            <div className="border-t border-border p-3.5 space-y-3 bg-muted/20">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">Authentication</label>
                  <Select
                    value={authMethod}
                    onChange={(e) => setAuthMethod(e.target.value as CustomAuthMethod)}
                  >
                    <option value="auto">Automatic Detection</option>
                    <option value="oauth2.1">OAuth</option>
                    <option value="bearer-ref">Bearer Token Reference</option>
                    <option value="api-key-ref">API Key Reference</option>
                    <option value="public">No Authentication</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium">Transport</label>
                  <Select
                    value={transportType}
                    onChange={(e) => setTransportType(e.target.value as McpTransportType)}
                  >
                    <option value="streamable-http">Auto / Streamable HTTP</option>
                    <option value="legacy-sse">Legacy SSE</option>
                  </Select>
                </div>
              </div>

              {(authMethod === 'bearer-ref' || authMethod === 'api-key-ref') && (
                <div className="space-y-1">
                  <label className="font-medium">Backend Secret Reference</label>
                  <Input
                    value={credentialRef}
                    onChange={(e) => setCredentialRef(e.target.value)}
                    placeholder="e.g., vault://mcp/custom-token"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-medium">Protocol Compatibility</label>
                  <Select
                    value={protocolVersion}
                    onChange={(e) => setProtocolVersion(e.target.value)}
                  >
                    <option value="auto">Auto-Negotiate</option>
                    <option value="2025-03-26">2025-03-26</option>
                    <option value="2024-11-05">2024-11-05</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="font-medium">Timeout (s)</label>
                  <Input
                    type="number"
                    min={5}
                    max={300}
                    value={timeoutSeconds}
                    onChange={(e) => setTimeoutSeconds(Number(e.target.value))}
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Trust Confirmation */}
        <label className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 cursor-pointer text-amber-800 dark:text-amber-300">
          <input
            type="checkbox"
            checked={trusted}
            onChange={(e) => setTrusted(e.target.checked)}
            className="mt-0.5"
          />
          <span className="leading-relaxed">
            <ShieldAlert className="inline h-3.5 w-3.5 mr-1 -mt-0.5" />
            I trust this application. Custom MCP servers are operated by external developers and are
            subject to backend security policies.
          </span>
        </label>

          </div>

          <div className="flex justify-end gap-2 pt-4 border-t border-border">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={!trusted}>
              Add Connector
            </Button>
          </div>
        </form>
      </aside>
    </div>
  );
}

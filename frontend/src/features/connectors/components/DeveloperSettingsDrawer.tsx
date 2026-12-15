import { useMemo, useState } from 'react';
import { Code2, Copy, Download, FileJson, Server, Terminal } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { Select, Textarea } from '../../../components/ui/FormControls';
import {
  exportSanitizedMcpJson,
  parseSanitizedMcpJson,
} from '../schemas/connectorValidation';
import { useConnectorStore } from '../stores/useConnectorStore';

interface DeveloperSettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function DeveloperSettingsDrawer({ open, onClose }: DeveloperSettingsDrawerProps) {
  const { accounts, catalogue, addCustomMcpConnector } = useConnectorStore();
  const localPresets = useMemo(
    () =>
      catalogue
        .filter((c) => c.providerAdapter === 'backend_local')
        .map((c) => ({ id: `preset_${c.slug}`, label: `${c.name} (Backend-Managed stdio)` })),
    [catalogue]
  );

  const [importJson, setImportJson] = useState('');
  const [selectedPreset, setSelectedPreset] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sanitizedExport = exportSanitizedMcpJson(accounts);

  const handleImport = () => {
    setErrorMsg(null);
    setStatusMsg(null);
    const res = parseSanitizedMcpJson(importJson);
    if (res.errors.length > 0 && res.servers.length === 0) {
      setErrorMsg(res.errors.join(' '));
      return;
    }
    for (const s of res.servers) {
      addCustomMcpConnector({
        name: s.name,
        serverUrl: s.serverUrl,
        transportType: s.transportType,
        authMethod: 'auto',
        stdioPresetId: s.stdioPresetId,
      });
    }
    setStatusMsg(`Imported ${res.servers.length} server configuration(s).`);
    setImportJson('');
  };

  const activePresetId = selectedPreset || localPresets[0]?.id || '';

  const handleAddLocalPreset = () => {
    const preset = localPresets.find((p) => p.id === activePresetId);
    if (!preset) return;
    addCustomMcpConnector({
      name: preset.label.split(' (')[0],
      transportType: 'stdio-backend-managed',
      authMethod: 'auto',
      stdioPresetId: preset.id,
    });
    setStatusMsg(`Added backend-managed local preset: ${preset.label}`);
  };

  const handleDownloadJson = () => {
    const blob = new Blob([sanitizedExport], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mcp-servers-sanitized.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="MCP Developer Settings"
      description="Manage local backend-managed stdio presets, JSON import/export, and protocol diagnostics."
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5 text-xs">
        {errorMsg && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-rose-500">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-emerald-600 dark:text-emerald-400">
            {statusMsg}
          </div>
        )}

        {/* Backend-Managed Local stdio Presets */}
        <section className="rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Terminal className="h-4 w-4 text-primary" />
              Local stdio Presets (Backend-Managed)
            </h3>
            <Badge variant="outline">Sandboxed on Backend</Badge>
          </div>
          <p className="text-muted-foreground">
            Browser apps cannot execute local shell commands directly. Approved stdio servers run
            inside sandboxed backend containers.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <Select
              aria-label="Local stdio preset"
              value={activePresetId}
              onChange={(e) => setSelectedPreset(e.target.value)}
              className="flex-1"
            >
              {localPresets.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </Select>
            <Button type="button" size="sm" disabled={!activePresetId} onClick={handleAddLocalPreset}>
              <Server className="h-3.5 w-3.5" />
              Add Preset
            </Button>
          </div>
        </section>

        {/* Import MCP JSON */}
        <section className="rounded-xl border border-border p-4 space-y-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <FileJson className="h-4 w-4 text-primary" />
            Import MCP JSON (Claude Desktop / Cursor)
          </h3>
          <Textarea
            value={importJson}
            onChange={(e) => setImportJson(e.target.value)}
            placeholder='{"mcpServers": {"html.to.design": {"url": "https://mcp.to.design"}}}'
            className="font-mono text-[11px] min-h-[90px]"
          />
          <Button type="button" size="sm" variant="outline" onClick={handleImport}>
            Validate & Import JSON
          </Button>
        </section>

        {/* Export Sanitized JSON */}
        <section className="rounded-xl border border-border p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Code2 className="h-4 w-4 text-primary" />
              Export Sanitized Configuration
            </h3>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => void navigator.clipboard?.writeText(sanitizedExport)}
              >
                <Copy className="h-3.5 w-3.5" />
                Copy
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={handleDownloadJson}>
                <Download className="h-3.5 w-3.5" />
                Download
              </Button>
            </div>
          </div>
          <pre className="max-h-40 overflow-auto rounded-xl bg-muted/40 p-3 font-mono text-[11px]">
            {sanitizedExport}
          </pre>
        </section>
      </div>
    </Dialog>
  );
}

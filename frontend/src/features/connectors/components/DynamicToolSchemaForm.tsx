import { useState } from 'react';
import { Play } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Button } from '../../../components/ui/Button';
import { Input, Select, Textarea } from '../../../components/ui/FormControls';
import { Switch } from '../../../components/ui/Switch';
import type { ConnectorAccountState, DiscoveredTool } from '../types/connector';

interface DynamicToolSchemaFormProps {
  tool: DiscoveredTool;
  accountState: ConnectorAccountState;
  backendOnline: boolean;
  onExecute?: (tool: DiscoveredTool, args: Record<string, unknown>) => void;
}

export function DynamicToolSchemaForm({
  tool,
  accountState,
  backendOnline,
  onExecute,
}: DynamicToolSchemaFormProps) {
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [open, setOpen] = useState(false);

  const schemaProps = tool.inputSchema?.properties ?? {};
  const requiredFields = new Set(tool.inputSchema?.required ?? []);
  const entries = Object.entries(schemaProps);
  const canExecute = accountState === 'connected' && backendOnline && tool.enabled;

  const setField = (key: string, val: unknown) => {
    setValues((prev) => ({ ...prev, [key]: val }));
  };

  return (
    <div className="rounded-lg border border-border bg-card p-3 space-y-2 text-xs">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-medium text-foreground">{tool.displayName}</span>
            {tool.requiresApproval && <Badge variant="warning">Approval Required</Badge>}
            {!tool.enabled && <Badge variant="secondary">Disabled</Badge>}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">{tool.description}</p>
        </div>
        {entries.length > 0 && (
          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={() => setOpen((v) => !v)}
            className="h-7 px-2 text-[11px] shrink-0"
          >
            {open ? 'Hide Schema' : `Parameters (${entries.length})`}
          </Button>
        )}
      </div>

      {open && entries.length > 0 && (
        <div className="space-y-2.5 border-t border-border pt-2.5">
          {entries.map(([key, prop]) => {
            const isRequired = requiredFields.has(key);
            const val = values[key];
            return (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <label className="font-mono text-[11px] text-foreground">
                    {key}
                    {isRequired && <span className="text-rose-500 ml-0.5">*</span>}
                  </label>
                  <span className="text-[10px] text-muted-foreground">{prop.type ?? 'string'}</span>
                </div>
                {prop.description && (
                  <p className="text-[10px] text-muted-foreground">{prop.description}</p>
                )}

                {prop.enum && prop.enum.length > 0 ? (
                  <Select
                    value={String(val ?? '')}
                    onChange={(e) => setField(key, e.target.value)}
                    className="h-8 text-xs"
                  >
                    <option value="">Select {key}...</option>
                    {prop.enum.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </Select>
                ) : prop.type === 'boolean' ? (
                  <Switch
                    checked={Boolean(val)}
                    onCheckedChange={(v) => setField(key, v)}
                    ariaLabel={key}
                  />
                ) : prop.type === 'number' || prop.type === 'integer' ? (
                  <Input
                    type="number"
                    value={val === undefined ? '' : String(val)}
                    onChange={(e) =>
                      setField(key, e.target.value === '' ? undefined : Number(e.target.value))
                    }
                    className="h-8 text-xs"
                  />
                ) : prop.type === 'object' || prop.type === 'array' ? (
                  <Textarea
                    value={typeof val === 'string' ? val : ''}
                    onChange={(e) => setField(key, e.target.value)}
                    placeholder={prop.type === 'array' ? '["item1", "item2"]' : '{"key": "value"}'}
                    className="min-h-[56px] font-mono text-[11px]"
                  />
                ) : (
                  <Input
                    value={String(val ?? '')}
                    onChange={(e) => setField(key, e.target.value)}
                    placeholder={`Enter ${key}`}
                    className="h-8 text-xs"
                  />
                )}
              </div>
            );
          })}

          <div className="flex items-center justify-between gap-2 pt-1">
            <span className="text-[10px] text-muted-foreground">
              {canExecute
                ? 'Authorized execution runs via backend MCP Connection Manager.'
                : 'Connect backend and verify account to test this action.'}
            </span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!canExecute || !onExecute}
              onClick={() => onExecute?.(tool, values)}
              className="h-7 text-[11px]"
            >
              <Play className="mr-1 h-3 w-3" />
              Run Action
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

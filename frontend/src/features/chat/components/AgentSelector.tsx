import { Bot } from 'lucide-react';
import { Select } from '../../../components/ui/FormControls';
import { Switch } from '../../../components/ui/Switch';
import { useAppDataStore } from '../../../stores/useAppDataStore';
import { useChatStore } from '../stores/useChatStore';

export function AgentSelector() {
  const agents = useAppDataStore((s) => s.agents).filter((a) => a.enabled);
  const { agentMode, selectedAgentId, setAgentMode, setSelectedAgentId } = useChatStore();

  return (
    <div className="inline-flex flex-wrap items-center gap-1.5 shrink-0">
      <label
        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border px-2 sm:px-2.5 text-xs whitespace-nowrap cursor-pointer hover:bg-accent/40"
        title="Agent Mode"
      >
        <Bot className="h-3.5 w-3.5 text-primary shrink-0" />
        <span className="hidden sm:inline font-medium">Agent Mode</span>
        <Switch
          checked={agentMode}
          onCheckedChange={setAgentMode}
          ariaLabel="Toggle Agent Mode"
        />
      </label>

      {agentMode && (
        <Select
          aria-label="Select active agent"
          value={selectedAgentId ?? ''}
          onChange={(e) => setSelectedAgentId(e.target.value || null)}
          className="h-8 text-xs w-36"
        >
          <option value="">Auto Supervisor</option>
          {agents.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name} ({a.category})
            </option>
          ))}
        </Select>
      )}
    </div>
  );
}

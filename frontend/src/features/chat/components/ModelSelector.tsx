import { Sparkles } from 'lucide-react';
import { Badge } from '../../../components/ui/Badge';
import { Select } from '../../../components/ui/FormControls';
import { useAssistantStore } from '../../../stores/useAssistantStore';
import { useDynamicModels } from '../hooks/useDynamicModels';

export function ModelSelector() {
  const { selectedModel, setSelectedModel } = useAssistantStore();
  const { models, isLive, isLoading } = useDynamicModels();

  const activeModel = models.find((m) => m.id === selectedModel);

  if (!isLive) {
    return (
      <div
        className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border border-border bg-card/50 px-2 sm:px-2.5 text-xs text-muted-foreground whitespace-nowrap"
        title={isLoading ? 'Loading models...' : 'Models: Backend Offline'}
      >
        <Sparkles className="h-3.5 w-3.5 text-amber-500 shrink-0" />
        <span className="hidden sm:inline truncate">
          {isLoading ? 'Loading models...' : 'Models: Backend Offline'}
        </span>
        <span className="sm:hidden">{isLoading ? '...' : 'Offline'}</span>
      </div>
    );
  }

  return (
    <div className="inline-flex items-center gap-2">
      <Select
        aria-label="Select AI model"
        value={selectedModel}
        onChange={(e) => setSelectedModel(e.target.value)}
        className="h-8 text-xs min-w-[160px]"
      >
        {models.map((m) => (
          <option key={m.id} value={m.id} disabled={!m.available}>
            {m.name} ({m.provider})
          </option>
        ))}
      </Select>
      {activeModel && activeModel.capabilities.toolCalling && (
        <Badge variant="outline" className="hidden sm:inline-flex text-[10px]">
          Tools
        </Badge>
      )}
      {activeModel && !activeModel.capabilities.toolCalling && (
        <Badge
          variant="warning"
          className="hidden sm:inline-flex text-[10px]"
          title="Selected model does not support MCP tool calling. Connector authorizations remain preserved."
        >
          No Tools
        </Badge>
      )}
    </div>
  );
}

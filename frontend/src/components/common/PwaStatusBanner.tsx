import { Download, RefreshCw, WifiOff } from 'lucide-react';
import { usePwaStatus } from '../../hooks/usePwaStatus';
import { Button } from '../ui/Button';

export function PwaStatusBanner() {
  const { isOnline, isStandalone, updateAvailable, canInstall, applyUpdate, promptInstall } =
    usePwaStatus();

  if (isOnline && !updateAvailable && (!canInstall || isStandalone)) return null;

  return (
    <div className="border-b border-border bg-card/90 px-4 py-2 text-xs backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        {!isOnline ? (
          <div className="flex items-center gap-2 text-amber-500">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>
              You are offline. Local drafts and preferences are preserved; live AI & MCP features will resume automatically when reconnected.
            </span>
          </div>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          {canInstall && !isStandalone ? (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => void promptInstall()}
              className="h-7 px-2.5 text-xs"
            >
              <Download className="mr-1 h-3 w-3" />
              Install App
            </Button>
          ) : null}

          {updateAvailable ? (
            <div className="flex items-center gap-2 text-foreground">
              <span>A new version of Aether is ready.</span>
              <Button size="sm" variant="outline" onClick={applyUpdate} className="h-7 px-2.5 text-xs">
                <RefreshCw className="mr-1 h-3 w-3" />
                Update Now
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

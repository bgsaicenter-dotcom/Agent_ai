import { Download, RefreshCw, Share, WifiOff, X } from 'lucide-react';
import { usePwaStatus } from '../../hooks/usePwaStatus';
import { Button } from '../ui/Button';

export function PwaStatusBanner() {
  const {
    isOnline,
    isStandalone,
    isIosSafari,
    updateAvailable,
    canInstall,
    installDismissed,
    applyUpdate,
    promptInstall,
    dismissInstallPrompt,
  } = usePwaStatus();

  const showInstall = !isStandalone && !installDismissed && (canInstall || isIosSafari);

  if (isOnline && !updateAvailable && !showInstall) return null;

  return (
    <div className="border-b border-border bg-card/90 px-4 py-2 text-xs backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
        {!isOnline ? (
          <div className="flex items-center gap-2 text-amber-500">
            <WifiOff className="h-3.5 w-3.5 shrink-0" />
            <span>
              You are offline. Local drafts and preferences are preserved; live AI &amp; MCP features will resume automatically when reconnected.
            </span>
          </div>
        ) : (
          <div />
        )}

        <div className="flex flex-wrap items-center gap-2">
          {showInstall && canInstall ? (
            <div className="flex items-center gap-1.5">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => void promptInstall()}
                className="h-7 px-2.5 text-xs"
              >
                <Download className="mr-1 h-3 w-3" />
                Install Aether
              </Button>
              <button
                type="button"
                onClick={dismissInstallPrompt}
                aria-label="Dismiss install prompt"
                className="rounded p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : showInstall && isIosSafari ? (
            <div className="flex items-center gap-1.5 text-muted-foreground">
              <Share className="h-3.5 w-3.5 shrink-0 text-primary" />
              <span>Tap Share then &ldquo;Add to Home Screen&rdquo; to install Aether.</span>
              <button
                type="button"
                onClick={dismissInstallPrompt}
                aria-label="Dismiss iOS install hint"
                className="rounded p-1 text-muted-foreground hover:bg-accent"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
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

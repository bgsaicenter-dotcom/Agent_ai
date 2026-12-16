import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, PhoneCall, ShieldAlert, Sparkles, X } from 'lucide-react';
import { useNotificationStore, type AppNotification } from '../../stores/useNotificationStore';

function formatRelativeAge(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 45) return 'now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}

function CategoryGlyph({ category }: { category: AppNotification['category'] }) {
  if (category === 'call') return <PhoneCall className="h-4 w-4 text-primary" />;
  if (category === 'approval') return <ShieldAlert className="h-4 w-4 text-amber-500" />;
  return <Sparkles className="h-4 w-4 text-primary" />;
}

export function NotificationCenter() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const navigate = useNavigate();
  const { items, markRead, markAllRead, dismissNotification, clearAll } = useNotificationStore();

  const unreadCount = items.filter((i) => !i.read).length;

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          const next = !open;
          setOpen(next);
          if (next && unreadCount > 0) {
            markAllRead();
          }
        }}
        aria-label="Open notifications"
        title="Notifications"
        className="relative rounded-lg border border-border p-1.5 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed right-3 top-14 sm:absolute sm:right-0 sm:top-11 z-50 w-[min(22rem,calc(100vw-1.5rem))] rounded-3xl border border-border/70 bg-background/85 p-3 shadow-2xl backdrop-blur-xl space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold tracking-tight text-foreground">
              Notifications
            </span>
            {items.length > 0 && (
              <button
                type="button"
                onClick={clearAll}
                className="inline-flex items-center gap-1 rounded-full border border-border/70 bg-card/70 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="h-3 w-3" />
                Clear all
              </button>
            )}
          </div>

          {items.length === 0 ? (
            <div className="rounded-2xl border border-border/60 bg-card/70 px-4 py-6 text-center text-xs text-muted-foreground backdrop-blur-md">
              No notifications yet.
            </div>
          ) : (
            <div className="max-h-[65dvh] space-y-2 overflow-y-auto pr-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="group relative flex items-start gap-2.5 rounded-2xl border border-border/60 bg-card/85 p-3 shadow-sm backdrop-blur-md transition-all hover:bg-card"
                >
                  <button
                    type="button"
                    onClick={() => {
                      markRead(item.id);
                      setOpen(false);
                      if (item.route) navigate(item.route);
                    }}
                    className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                  >
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-primary/10">
                      <CategoryGlyph category={item.category} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-xs font-semibold text-foreground">
                          {item.title}
                        </p>
                        <span className="shrink-0 text-[10px] text-muted-foreground">
                          {formatRelativeAge(item.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
                        {item.body}
                      </p>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => dismissNotification(item.id)}
                    aria-label="Dismiss notification"
                    className="rounded-full p-1 text-muted-foreground opacity-70 hover:bg-accent hover:text-foreground hover:opacity-100"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  PhoneCall,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import {
  DEFAULT_POPUP_DURATION_MS,
  useNotificationStore,
  type AppNotification,
} from '../../stores/useNotificationStore';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { cn } from '../../utils/cn';

function PopupGlyph({ notification }: { notification: AppNotification }) {
  if (notification.category === 'call') {
    return <PhoneCall className="h-4 w-4 text-primary" />;
  }
  if (notification.category === 'approval' || notification.variant === 'warning') {
    return <ShieldAlert className="h-4 w-4 text-amber-500" />;
  }
  if (notification.variant === 'error') {
    return <AlertTriangle className="h-4 w-4 text-destructive" />;
  }
  if (notification.variant === 'success') {
    return <CheckCircle2 className="h-4 w-4 text-emerald-500" />;
  }
  return <Sparkles className="h-4 w-4 text-primary" />;
}

const VARIANT_STYLES: Record<NonNullable<AppNotification['variant']>, {
  ring: string;
  iconBg: string;
  progress: string;
}> = {
  info: {
    ring: 'border-primary/25 shadow-primary/10',
    iconBg: 'bg-primary/12',
    progress: 'bg-primary',
  },
  success: {
    ring: 'border-emerald-500/30 shadow-emerald-500/10',
    iconBg: 'bg-emerald-500/12',
    progress: 'bg-emerald-500',
  },
  warning: {
    ring: 'border-amber-500/30 shadow-amber-500/10',
    iconBg: 'bg-amber-500/12',
    progress: 'bg-amber-500',
  },
  error: {
    ring: 'border-destructive/30 shadow-destructive/10',
    iconBg: 'bg-destructive/12',
    progress: 'bg-destructive',
  },
};

function NotificationPopupCard({
  notification,
  reducedMotion,
  onDismiss,
  onOpen,
}: {
  notification: AppNotification;
  reducedMotion: boolean;
  onDismiss: (id: string) => void;
  onOpen: (n: AppNotification) => void;
}) {
  const durationMs = notification.durationMs ?? DEFAULT_POPUP_DURATION_MS;
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(durationMs);
  const startedAtRef = useRef<number>(0);
  const styles = VARIANT_STYLES[notification.variant ?? 'info'];

  useEffect(() => {
    if (paused) return;
    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismiss(notification.id);
    }, Math.max(50, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [notification.id, onDismiss, paused]);

  return (
    <motion.div
      layout={!reducedMotion}
      initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -20, scale: 0.95 }}
      animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
      exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -14, scale: 0.96 }}
      transition={
        reducedMotion
          ? { duration: 0.12 }
          : { type: 'spring', stiffness: 420, damping: 28, mass: 0.8 }
      }
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      role="status"
      aria-live="polite"
      className={cn(
        'pointer-events-auto relative overflow-hidden rounded-2xl border bg-card/90 p-3.5 shadow-2xl backdrop-blur-xl',
        styles.ring
      )}
    >
      <div className="flex items-start gap-3">
        <button
          type="button"
          onClick={() => onOpen(notification)}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <div
            className={cn(
              'mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
              styles.iconBg
            )}
          >
            <PopupGlyph notification={notification} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground">
              {notification.title}
            </p>
            <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-muted-foreground">
              {notification.body}
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onDismiss(notification.id)}
          aria-label="Close notification popup"
          className="rounded-full p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* 5-second auto-dismiss progress bar */}
      <div className="mt-2.5 h-0.5 w-full overflow-hidden rounded-full bg-muted/60">
        <motion.div
          initial={{ scaleX: 1 }}
          animate={{ scaleX: paused ? undefined : 0 }}
          transition={{ duration: durationMs / 1000, ease: 'linear' }}
          style={{ transformOrigin: 'left center' }}
          className={cn('h-full w-full rounded-full opacity-85', styles.progress)}
        />
      </div>
    </motion.div>
  );
}

export function NotificationPopupHost() {
  const navigate = useNavigate();
  const { activePopups, dismissPopup, markRead } = useNotificationStore();
  const reducedMotion = useSettingsStore((s) => s.appearance.reducedMotion);

  const handleOpen = (n: AppNotification) => {
    markRead(n.id);
    dismissPopup(n.id);
    if (n.route) {
      navigate(n.route);
    }
  };

  return (
    <div
      aria-label="Notification popups"
      className="pointer-events-none fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-[70] flex flex-col gap-2 sm:inset-x-auto sm:right-4 sm:w-[22.5rem]"
    >
      <AnimatePresence initial={false} mode="popLayout">
        {activePopups.map((popup) => (
          <NotificationPopupCard
            key={popup.id}
            notification={popup}
            reducedMotion={reducedMotion}
            onDismiss={dismissPopup}
            onOpen={handleOpen}
          />
        ))}
      </AnimatePresence>
    </div>
  );
}

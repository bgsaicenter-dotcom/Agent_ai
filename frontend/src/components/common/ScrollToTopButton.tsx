import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUp } from 'lucide-react';
import { useSettingsStore } from '../../stores/useSettingsStore';
import { cn } from '../../utils/cn';

const SCROLL_THRESHOLD_PX = 220;

export function ScrollToTopButton() {
  const { pathname } = useLocation();
  const reducedMotion = useSettingsStore((s) => s.appearance.reducedMotion);
  const [visible, setVisible] = useState(false);
  const scrollTargetRef = useRef<Window | HTMLElement | null>(null);

  const evaluateScroll = useCallback((target?: EventTarget | null) => {
    if (target instanceof HTMLElement && target.scrollTop > SCROLL_THRESHOLD_PX) {
      scrollTargetRef.current = target;
      setVisible(true);
      return;
    }

    const winY = typeof window !== 'undefined' ? window.scrollY || document.documentElement.scrollTop : 0;
    if (winY > SCROLL_THRESHOLD_PX) {
      scrollTargetRef.current = window;
      setVisible(true);
      return;
    }

    scrollTargetRef.current = null;
    setVisible(false);
  }, []);

  useEffect(() => {
    const onScroll = (event: Event) => {
      evaluateScroll(event.target);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    document.addEventListener('scroll', onScroll, { passive: true, capture: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      document.removeEventListener('scroll', onScroll, { capture: true });
    };
  }, [evaluateScroll]);

  useEffect(() => {
    scrollTargetRef.current = null;
    const raf = window.requestAnimationFrame(() => evaluateScroll());
    return () => window.cancelAnimationFrame(raf);
  }, [evaluateScroll, pathname]);

  const handleScrollToTop = () => {
    const behavior: ScrollBehavior = reducedMotion ? 'auto' : 'smooth';
    const target = scrollTargetRef.current;

    if (target && target !== window && target instanceof HTMLElement) {
      target.scrollTo({ top: 0, behavior });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
  };

  return (
    <AnimatePresence>
      {visible && (
        <motion.button
          type="button"
          onClick={handleScrollToTop}
          aria-label="Scroll to top"
          title="Back to top"
          initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.9 }}
          animate={reducedMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 12, scale: 0.9 }}
          transition={
            reducedMotion
              ? { duration: 0.12 }
              : { type: 'spring', stiffness: 420, damping: 28 }
          }
          className={cn(
            'fixed right-4 z-40 flex h-10 w-10 items-center justify-center rounded-full border border-border/80 bg-card/90 text-foreground shadow-lg backdrop-blur-md transition-colors hover:border-primary hover:bg-primary hover:text-primary-foreground focus:outline-none focus:ring-2 focus:ring-primary/40',
            pathname === '/'
              ? 'bottom-[calc(6.5rem+env(safe-area-inset-bottom))]'
              : 'bottom-[calc(1.25rem+env(safe-area-inset-bottom))]'
          )}
        >
          <ArrowUp className="h-4 w-4" />
        </motion.button>
      )}
    </AnimatePresence>
  );
}

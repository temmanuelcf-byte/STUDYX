import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import { Check, Info, AlertTriangle, X } from 'lucide-react';
import { useUI } from '../../core/store';

export function Toasts() {
  const { toasts, dismissToast } = useUI();
  return (
    <div className="pointer-events-none fixed bottom-[70px] left-1/2 z-[90] flex w-full max-w-sm -translate-x-1/2 flex-col gap-2 px-3 md:bottom-4 md:right-4 md:left-auto md:translate-x-0">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.div
            key={toast.id}
            layout
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto flex items-start gap-2.5 rounded-[12px] border border-line bg-surface px-3 py-2.5 shadow-float"
            role="status"
          >
            <div
              className={clsx(
                'mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full',
                toast.tone === 'success' && 'bg-ok-soft text-ok',
                toast.tone === 'error' && 'bg-danger-soft text-danger',
                toast.tone === 'info' && 'bg-primary-soft text-primary-ink',
              )}
            >
              {toast.tone === 'success' ? (
                <Check size={12} />
              ) : toast.tone === 'error' ? (
                <AlertTriangle size={12} />
              ) : (
                <Info size={12} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-medium leading-snug text-ink">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-[11.5px] leading-snug text-ink-3">{toast.description}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="mt-0.5 text-ink-3 hover:text-ink"
              aria-label="Fermer la notification"
            >
              <X size={13} />
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

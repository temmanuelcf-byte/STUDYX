/** Primitives d'interface partagées — cohérentes avec le design system. */
import { AnimatePresence, motion } from 'motion/react';
import clsx from 'clsx';
import {notify} from '../../core/store';
import { X, ChevronRight, Inbox, Loader2 } from 'lucide-react';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type TextareaHTMLAttributes,
} from 'react';
import { createPortal } from 'react-dom';

/* ---------------------------------- Bouton -------------------------------- */

type ButtonVariant = 'primary' | 'soft' | 'ghost' | 'outline' | 'danger';

export function Button({
  variant = 'outline',
  size = 'md',
  icon,
  children,
  className,
  loading,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  loading?: boolean;
}) {
  const [pending,setPending]=useState(false);
  const locked=useRef(false);
  const click=async(event:React.MouseEvent<HTMLButtonElement>)=>{
    if(locked.current)return;
    locked.current=true;
    try{const task=(rest.onClick as any)?.(event);if(task&&typeof task.then==='function'){setPending(true);await task;}}
    catch(error){notify('L’action n’a pas pu être enregistrée',{description:error instanceof Error?error.message:'Réessaie après avoir vérifié ton espace de stockage.',tone:'error'});}
    finally{locked.current=false;setPending(false);}
  };
  return (
    <button
      className={clsx(
        'btn',
        `btn-${variant}`,
        size === 'sm' && 'btn-sm',
        size === 'lg' && 'btn-lg',
        !children && 'btn-icon',
        className,
      )}
      {...rest}
      onClick={click}
      disabled={rest.disabled || loading || pending}
      aria-busy={loading || pending || undefined}
    >
      {loading ? <Loader2 size={15} className="animate-spin" /> : icon}
      {children}
    </button>
  );
}

/* --------------------------------- Champs --------------------------------- */

export function Field({
  label,
  hint,
  error,
  children,
  htmlFor,
  className,
}: {
  label?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  htmlFor?: string;
  className?: string;
}) {
  return (
    <label className={className}>
      {label && (
        <span className="label">
          {label}
        </span>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-[11.5px] text-ink-3">{hint}</p>}
      {error && <p className="mt-1 text-[11.5px] text-danger">{error}</p>}
    </label>
  );
}

export function Input({ className, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  return <input className={clsx('input', className)} {...rest} />;
}

export function Textarea({ className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={clsx('input', className)} {...rest} />;
}

export function Select({
  className,
  children,
  ...rest
}: React.SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <select className={clsx('input', className)} {...rest}>
      {children}
    </select>
  );
}

export function Switch({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  const id = useId();
  return (
    <div className="flex items-start justify-between gap-4 py-2">
      <div className="min-w-0">
        <label htmlFor={id} className="text-[13.5px] font-medium text-ink">
          {label}
        </label>
        {description && <p className="mt-0.5 text-[12px] leading-snug text-ink-3">{description}</p>}
      </div>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={clsx(
          'relative mt-0.5 h-[22px] w-[38px] shrink-0 rounded-full transition-colors',
          checked ? 'bg-primary' : 'bg-line-strong',
          disabled && 'opacity-40',
        )}
      >
        <span
          className={clsx(
            'absolute top-[3px] h-4 w-4 rounded-full bg-white shadow-sm transition-all',
            checked ? 'left-[19px]' : 'left-[3px]',
          )}
        />
      </button>
    </div>
  );
}

/* ---------------------------------- Carte --------------------------------- */

export function Card({
  children,
  className,
  padding = 'md',
  hover,
}: {
  children: ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hover?: boolean;
}) {
  return (
    <div
      className={clsx(
        'card',
        hover && 'card-hover',
        padding === 'sm' && 'p-3',
        padding === 'md' && 'p-4',
        padding === 'lg' && 'p-5 sm:p-6',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="mb-3 flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-start gap-2.5">
        {icon && <div className="mt-0.5 text-primary">{icon}</div>}
        <div className="min-w-0">
          <h2 className="text-[14.5px] font-semibold text-ink">{title}</h2>
          {description && <p className="mt-0.5 text-[12.5px] leading-snug text-ink-3">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <p className="section-title mb-1">{eyebrow}</p>}
        <h1 className="text-[22px] font-semibold leading-tight tracking-tight sm:text-[25px]">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-ink-2">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/* --------------------------------- Divers --------------------------------- */

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-[14px] border border-dashed border-line-strong px-6 py-10 text-center">
      <div className="mb-1 grid h-10 w-10 place-items-center rounded-xl bg-surface-2 text-ink-3">
        {icon ?? <Inbox size={18} />}
      </div>
      <p className="text-[13.5px] font-medium text-ink">{title}</p>
      <p className="max-w-sm text-[12.5px] leading-relaxed text-ink-3">{description}</p>
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

export function Chip({
  children,
  tone = 'default',
  className,
}: {
  children: ReactNode;
  tone?: 'default' | 'primary' | 'ok' | 'warn' | 'danger' | 'violet';
  className?: string;
}) {
  return (
    <span
      className={clsx(
        'chip',
        tone !== 'default' && `chip-${tone}`,
        className,
      )}
    >
      {children}
    </span>
  );
}

export function ProgressBar({
  value,
  max = 100,
  tone = 'primary',
  height = 6,
  label,
}: {
  value: number;
  max?: number;
  tone?: 'primary' | 'ok' | 'warn' | 'danger' | 'violet';
  height?: number;
  label?: string;
}) {
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  return (
    <div
      className="w-full overflow-hidden rounded-full bg-surface-3"
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label ?? 'Progression'}
    >
      <div
        className={clsx(
          'h-full rounded-full transition-[width] duration-500 ease-out',
          tone === 'primary' && 'bg-primary',
          tone === 'ok' && 'bg-ok',
          tone === 'warn' && 'bg-warn',
          tone === 'danger' && 'bg-danger',
          tone === 'violet' && 'bg-violet',
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="flex items-center gap-2 text-[12.5px] text-ink-3">
      <Loader2 size={14} className="animate-spin" />
      {label ?? 'Chargement…'}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={clsx('skeleton', className)} />;
}

/* --------------------------------- Modales -------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && ref.current) {
        const focusable = ref.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])',
        );
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    const previous = document.activeElement as HTMLElement | null;
    const timer = window.setTimeout(() => {
      ref.current?.querySelector<HTMLElement>('input, textarea, button')?.focus();
    }, 40);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      window.clearTimeout(timer);
      previous?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;
  const widths = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl', xl: 'max-w-4xl' };

  return createPortal(
    <AnimatePresence>
      <motion.div
        className="fixed inset-0 z-[80] flex items-end justify-center bg-black/25 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      >
        <motion.div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          className={clsx(
            'flex max-h-[92vh] w-full flex-col overflow-hidden rounded-t-2xl border border-line bg-surface shadow-float sm:rounded-2xl',
            widths[size],
          )}
          initial={{ opacity: 0, y: 18, scale: 0.99 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 12, scale: 0.99 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
            <div>
              <h2 className="text-[15px] font-semibold">{title}</h2>
              {description && <p className="mt-0.5 text-[12.5px] leading-snug text-ink-3">{description}</p>}
            </div>
            <Button variant="ghost" size="sm" onClick={onClose} aria-label="Fermer" icon={<X size={15} />} />
          </div>
          <div className="scroll-area flex-1 px-4 py-4 sm:px-5">{children}</div>
          {footer && (
            <div className="flex items-center justify-end gap-2 border-t border-line bg-surface-2 px-4 py-3 sm:px-5">
              {footer}
            </div>
          )}
        </motion.div>
      </motion.div>
    </AnimatePresence>,
    document.getElementById('arena-portals') || document.body,
  );
}

interface ConfirmOptions {
  title: string;
  description: string;
  confirmLabel?: string;
  danger?: boolean;
}

interface ConfirmContextValue {
  confirm: (options: ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue>({ confirm: async () => false });

export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ options: ConfirmOptions; resolve: (v: boolean) => void } | null>(null);

  const confirm = useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setState({ options, resolve });
      }),
    [],
  );

  const value = useMemo(() => ({ confirm }), [confirm]);

  return (
    <ConfirmContext.Provider value={value}>
      {children}
      <Modal
        open={!!state}
        onClose={() => {
          state?.resolve(false);
          setState(null);
        }}
        title={state?.options.title ?? ''}
        description={state?.options.description}
        size="sm"
        footer={
          <>
            <Button
              variant="outline"
              onClick={() => {
                state?.resolve(false);
                setState(null);
              }}
            >
              Annuler
            </Button>
            <Button
              variant={state?.options.danger ? 'danger' : 'primary'}
              onClick={() => {
                state?.resolve(true);
                setState(null);
              }}
            >
              {state?.options.confirmLabel ?? 'Confirmer'}
            </Button>
          </>
        }
      >
        <p className="text-[13px] leading-relaxed text-ink-2">
          Cette action demande une confirmation explicite. Vérifiez les informations ci-dessus.
        </p>
      </Modal>
    </ConfirmContext.Provider>
  );
}

export function useConfirm(): ConfirmContextValue {
  return useContext(ConfirmContext);
}

/* --------------------------------- Onglets -------------------------------- */

export function Tabs<T extends string>({
  tabs,
  value,
  onChange,
  size = 'md',
}: {
  tabs: Array<{ id: T; label: string; icon?: ReactNode; badge?: number | string }>;
  value: T;
  onChange: (id: any) => void;
  size?: 'sm' | 'md';
}) {
  return (
    <div
      role="tablist"
      aria-label="Sections"
      className="no-scrollbar flex snap-x gap-1 overflow-x-auto rounded-[11px] border border-line bg-surface-2 p-1 scroll-px-1"
    >
      {tabs.map((tab) => {
        const active = tab.id === value;
        return (
          <button
            key={tab.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(tab.id)}
            className={clsx(
              'flex shrink-0 snap-start items-center gap-1.5 rounded-lg font-medium transition-colors',
              size === 'sm' ? 'h-7 px-2.5 text-[12px]' : 'h-8 px-3 text-[12.5px]',
              active
                ? 'bg-surface text-ink shadow-sm'
                : 'text-ink-3 hover:text-ink',
            )}
          >
            {tab.icon}
            {tab.label}
            {tab.badge !== undefined && (
              <span
                className={clsx(
                  'rounded-md px-1.5 py-px text-[10.5px] font-semibold',
                  active ? 'bg-primary-soft text-primary-ink' : 'bg-surface-3 text-ink-3',
                )}
              >
                {tab.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function ListRow({
  children,
  onClick,
  className,
  right,
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  right?: ReactNode;
}) {
  const Comp = onClick ? 'button' : 'div';
  return (
    <Comp
      onClick={onClick}
      className={clsx(
        'flex w-full items-center gap-3 rounded-[11px] border border-transparent px-3 py-2.5 text-left transition-colors',
        onClick && 'hover:border-line hover:bg-surface-2',
        className,
      )}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {right ?? (onClick ? <ChevronRight size={15} className="shrink-0 text-ink-3" /> : null)}
    </Comp>
  );
}

export function Stat({
  label,
  value,
  hint,
  tone = 'default',
}: {
  label: string;
  value: ReactNode;
  hint?: string;
  tone?: 'default' | 'primary' | 'ok' | 'warn' | 'danger' | 'violet';
}) {
  return (
    <div className="rounded-[12px] border border-line bg-surface px-3 py-2.5">
      <p className="text-[11.5px] font-medium text-ink-3">{label}</p>
      <p
        className={clsx(
          'mt-0.5 text-[19px] font-semibold leading-tight tabular-nums',
          tone === 'primary' && 'text-primary-ink',
          tone === 'ok' && 'text-ok',
          tone === 'warn' && 'text-warn',
          tone === 'danger' && 'text-danger',
          tone === 'violet' && 'text-violet',
        )}
      >
        {value}
      </p>
      {hint && <p className="mt-0.5 text-[11px] leading-snug text-ink-3">{hint}</p>}
    </div>
  );
}

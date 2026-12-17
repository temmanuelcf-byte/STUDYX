import React, { useEffect, useId, useRef } from 'react';
import { AlertCircle, Inbox, LoaderCircle, WifiOff } from 'lucide-react';
import './system.css';

type ButtonProps = React.ComponentPropsWithoutRef<'button'> & {
  variant?: 'primary' | 'secondary' | 'quiet' | 'danger';
  loading?: boolean;
};

export function Button({ variant = 'secondary', loading = false, disabled, type = 'button', className = '', children, ...props }: ButtonProps) {
  return (
    <button {...props} type={type} className={`sxui-button ${className}`} data-variant={variant} disabled={disabled || loading} aria-busy={loading || undefined}>
      {loading && <LoaderCircle aria-hidden="true" size={16} className="sxui-spinner" />}
      {children}
    </button>
  );
}

export function IconButton({ label, ...props }: Omit<ButtonProps, 'aria-label'> & { label: string }) {
  return <Button {...props} aria-label={label} title={label} className={`sxui-icon-button ${props.className || ''}`} />;
}

export function Surface({ className = '', ...props }: React.ComponentPropsWithoutRef<'section'>) {
  return <section {...props} className={`sxui-surface ${className}`} />;
}

export function Badge({ children }: { children: React.ReactNode }) {
  return <span className="sxui-badge">{children}</span>;
}

export function ProgressBar({ label, value, max = 100 }: { label: string; value: number; max?: number }) {
  const id = useId();
  return <div className="sxui-progress"><label htmlFor={id}>{label}</label><span aria-hidden="true">{value} / {max}</span><progress id={id} value={value} max={max} /></div>;
}

export function FormField({ label, description, error, children }: {
  label: string;
  description?: string;
  error?: string;
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: boolean }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div className="sxui-field">
      <label htmlFor={id}>{label}</label>
      {children({ id, 'aria-describedby': error || description ? id + '-message' : undefined, 'aria-invalid': error ? true : undefined })}
      {(error || description) && <small id={id + '-message'} data-error={Boolean(error)}>{error || description}</small>}
    </div>
  );
}

export function Input({ className = '', ...props }: React.ComponentPropsWithoutRef<'input'>) {
  return <input {...props} className={`sxui-control ${className}`} />;
}

export function Select({ className = '', ...props }: React.ComponentPropsWithoutRef<'select'>) {
  return <select {...props} className={`sxui-control ${className}`} />;
}

export function Textarea({ className = '', ...props }: React.ComponentPropsWithoutRef<'textarea'>) {
  return <textarea {...props} className={`sxui-control ${className}`} />;
}

export function Feedback({ kind, title, detail, action }: { kind: 'empty' | 'error' | 'offline'; title: string; detail?: string; action?: React.ReactNode }) {
  const Icon = { empty: Inbox, error: AlertCircle, offline: WifiOff }[kind];
  return <Surface className="sxui-feedback" role={kind === 'error' ? 'alert' : 'status'}>
    <Icon aria-hidden="true" size={20} /><div><h2>{title}</h2>{detail && <p>{detail}</p>}</div>{action}
  </Surface>;
}

export function Skeleton({ label = 'Chargement de la page' }: { label?: string }) {
  return <div className="sxui-skeleton" role="status" aria-label={label}><div /><div /><div /></div>;
}

export function Dialog({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const element = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  useEffect(() => {
    const dialog = element.current;
    if (!dialog || !open) return;
    if (!dialog.open) dialog.showModal();
    return () => { if (dialog.open) dialog.close(); };
  }, [open]);
  return <dialog ref={element} aria-labelledby={titleId} className="sxui-dialog" onCancel={event => { event.preventDefault(); onClose(); }}>
    <h2 id={titleId}>{title}</h2>
    <div className="sxui-stack">{children}<Button onClick={onClose}>Fermer</Button></div>
  </dialog>;
}

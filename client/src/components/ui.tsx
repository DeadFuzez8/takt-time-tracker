import { forwardRef, useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes,
  type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Inbox, LoaderCircle, X } from 'lucide-react';
import styles from './ui.module.scss';

export function Button({ children, variant = 'primary', busy, disabled, type = 'button', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'danger'; busy?: boolean }) {
  return <button {...props} type={type} className={`${styles.button} ${styles[variant]}`}
    disabled={disabled || busy} aria-busy={busy}>
    {busy && <LoaderCircle aria-hidden size={16} className={styles.spin} />}{children}
  </button>;
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  return <div className={styles.field}>
    <label htmlFor={id}>{label}</label>{children}
    {error && <span id={id + '-error'} className={styles.fieldError} role="alert">{error}</span>}
  </div>;
}

type FieldProps = { label: string; error?: string };
export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & FieldProps>(
  function Input({ label, error, id, ...props }, ref) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    return <Field id={fieldId} label={label} error={error}>
      <input {...props} id={fieldId} ref={ref} aria-invalid={Boolean(error)} aria-describedby={error ? fieldId + '-error' : undefined} />
    </Field>;
  },
);
export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & FieldProps>(
  function Textarea({ label, error, id, ...props }, ref) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    return <Field id={fieldId} label={label} error={error}>
      <textarea {...props} id={fieldId} ref={ref} aria-invalid={Boolean(error)} aria-describedby={error ? fieldId + '-error' : undefined} />
    </Field>;
  },
);
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement> & FieldProps>(
  function Select({ label, error, children, id, ...props }, ref) {
    const generatedId = useId();
    const fieldId = id ?? generatedId;
    return <Field id={fieldId} label={label} error={error}>
      <select {...props} id={fieldId} ref={ref} aria-invalid={Boolean(error)} aria-describedby={error ? fieldId + '-error' : undefined}>
        {children}
      </select>
    </Field>;
  },
);
export const DatePicker = (props: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & FieldProps) =>
  <Input {...props} type="date" />;

export function Loader({ children = 'Загрузка…' }: { children?: ReactNode }) {
  return <p className={styles.loader} role="status"><LoaderCircle aria-hidden size={17} className={styles.spin} />{children}</p>;
}
export function ErrorMessage({ children, retry }: { children: ReactNode; retry?: () => void }) {
  return <div className={styles.error} role="alert"><AlertCircle aria-hidden size={18} />
    <span>{children}</span>{retry && <Button variant="secondary" onClick={retry}>Повторить</Button>}
  </div>;
}
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return <div className={styles.empty}><Inbox aria-hidden size={26} /><p>{children}</p>{action}</div>;
}

export function Modal({ title, children, close, busy }: {
  title: string; children: ReactNode; close: () => void; busy?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  return <dialog ref={ref} className={styles.dialog} aria-labelledby="modal-title"
    onCancel={event => { event.preventDefault(); if (!busy) close(); }}>
    <div className={styles.dialogTitle}>
      <h2 id="modal-title">{title}</h2>
      <button type="button" aria-label="Закрыть" onClick={close} disabled={busy}><X size={20} /></button>
    </div>
    {children}
  </dialog>;
}

export function Table({ headings, children }: { headings: string[]; children: ReactNode }) {
  return <div className={styles.tableWrap}><table>
    <thead><tr>{headings.map(heading => <th key={heading} scope="col">{heading}</th>)}</tr></thead>
    <tbody>{children}</tbody>
  </table></div>;
}

export function Pagination({ page, pages, onChange, busy }: {
  page: number; pages: number; onChange: (page: number) => void; busy: boolean;
}) {
  if (pages <= 1) return null;
  return <nav className={styles.pagination} aria-label="Страницы записей">
    <Button variant="secondary" aria-label="Предыдущая страница" disabled={busy || page <= 1}
      onClick={() => onChange(page - 1)}><ArrowLeft size={16} /></Button>
    <span>Страница {page} из {pages}</span>
    <Button variant="secondary" aria-label="Следующая страница" disabled={busy || page >= pages}
      onClick={() => onChange(page + 1)}><ArrowRight size={16} /></Button>
  </nav>;
}

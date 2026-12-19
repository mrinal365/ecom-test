import React, { useId } from 'react';

const CONTROL =
  'rounded-md border bg-white px-3 text-sm text-ink placeholder:text-[#B8A898] transition-colors focus:outline-none focus:ring-2 focus:ring-brand/15 focus:border-brand/60 disabled:bg-line-soft disabled:text-subtle';

function controlClass(error?: string, extra = '', width = 'w-full') {
  return `${width} ${CONTROL} ${error ? 'border-danger' : 'border-line-strong'} ${extra}`;
}

interface FieldProps {
  label: string;
  hint?: React.ReactNode;
  error?: string;
  required?: boolean;
  className?: string;
  children: (id: string, describedBy: string | undefined) => React.ReactNode;
}

/** Label + control + hint/error, wired up with ids for screen readers. */
export function Field({ label, hint, error, required, className = '', children }: FieldProps) {
  const id = useId();
  const noteId = `${id}-note`;
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-[13px] font-medium text-ink mb-1.5">
        {label}
        {required && <span className="text-danger"> *</span>}
      </label>
      {children(id, hint || error ? noteId : undefined)}
      {error ? (
        <p id={noteId} className="text-xs text-danger mt-1">
          {error}
        </p>
      ) : hint ? (
        <p id={noteId} className="text-xs text-subtle mt-1">
          {hint}
        </p>
      ) : null}
    </div>
  );
}

type InputProps = React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: React.ReactNode; error?: string; prefix?: string };

export function TextField({ label, hint, error, required, className, prefix, ...rest }: InputProps) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id, describedBy) =>
        prefix ? (
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-subtle pointer-events-none">{prefix}</span>
            <input
              id={id}
              aria-describedby={describedBy}
              aria-invalid={!!error}
              required={required}
              className={controlClass(error, 'h-9 pl-7')}
              {...rest}
            />
          </div>
        ) : (
          <input
            id={id}
            aria-describedby={describedBy}
            aria-invalid={!!error}
            required={required}
            className={controlClass(error, 'h-9')}
            {...rest}
          />
        )
      }
    </Field>
  );
}

type SelectProps = React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; hint?: React.ReactNode; error?: string };

export function SelectField({ label, hint, error, required, className, children, ...rest }: SelectProps) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id, describedBy) => (
        <select
          id={id}
          aria-describedby={describedBy}
          aria-invalid={!!error}
          required={required}
          className={controlClass(error, 'h-9 pr-8 cursor-pointer')}
          {...rest}
        >
          {children}
        </select>
      )}
    </Field>
  );
}

type TextAreaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: React.ReactNode; error?: string };

export function TextAreaField({ label, hint, error, required, className, ...rest }: TextAreaProps) {
  return (
    <Field label={label} hint={hint} error={error} required={required} className={className}>
      {(id, describedBy) => (
        <textarea
          id={id}
          aria-describedby={describedBy}
          aria-invalid={!!error}
          required={required}
          className={controlClass(error, 'py-2 min-h-[88px] resize-y')}
          {...rest}
        />
      )}
    </Field>
  );
}

/** Bare inputs for filter bars, where a visible label would be noise. */
export function FilterInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={controlClass(undefined, `h-9 ${props.className ?? ''}`)} />;
}

export function FilterSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={controlClass(undefined, `h-9 pr-8 cursor-pointer ${props.className ?? ''}`, 'w-auto')} />;
}

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <label className={`flex items-start gap-3 ${disabled ? 'opacity-60' : 'cursor-pointer'}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-5 w-9 shrink-0 rounded-full transition-colors cursor-pointer disabled:cursor-not-allowed ${
          checked ? 'bg-brand' : 'bg-line-strong'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-4' : ''
          }`}
        />
      </button>
      <span>
        <span className="block text-sm font-medium text-ink">{label}</span>
        {description && <span className="block text-xs text-subtle">{description}</span>}
      </span>
    </label>
  );
}

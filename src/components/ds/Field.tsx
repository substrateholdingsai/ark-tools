import type { ReactNode } from 'react';

interface FieldProps {
  children: ReactNode;
  htmlFor: string;
  label: ReactNode;
  help?: ReactNode;
  error?: ReactNode;
}

export function Field({ children, htmlFor, label, help, error }: FieldProps) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-1 block font-sans text-[13px] font-medium leading-normal text-ds-body-strong"
      >
        {label}
      </label>
      {children}
      {help && !error && (
        <div className="mt-1 font-sans text-xs font-medium leading-normal text-muted">{help}</div>
      )}
      {error && (
        <div
          role="alert"
          className="mt-2 font-sans text-[13px] font-medium leading-normal text-ds-error"
        >
          {error}
        </div>
      )}
    </div>
  );
}

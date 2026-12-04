import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: ReactNode;
  help?: ReactNode;
}

export function Checkbox({ label, help, className, id, ...props }: CheckboxProps) {
  return (
    <label htmlFor={id} className={cn('flex cursor-pointer items-start gap-2.5', className)}>
      <input
        {...props}
        id={id}
        type="checkbox"
        className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-ds-primary"
      />
      <span className="min-w-0 font-sans text-sm text-ink">
        <span className="font-medium">{label}</span>
        {help && <span className="mt-0.5 block text-xs leading-normal text-muted">{help}</span>}
      </span>
    </label>
  );
}

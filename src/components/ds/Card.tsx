import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  children: ReactNode;
  title?: ReactNode;
  step?: ReactNode;
}

export function Card({ children, title, step, className, ...props }: CardProps) {
  return (
    <section
      className={cn('rounded-lg border border-ds-hairline bg-surface p-5', className)}
      {...props}
    >
      {title && (
        <h2 className="mb-3 font-sans text-base font-semibold leading-snug text-ink">
          {step ? (
            <>
              {step}. {title}
            </>
          ) : (
            title
          )}
        </h2>
      )}
      {children}
    </section>
  );
}

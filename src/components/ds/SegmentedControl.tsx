import type { ReactNode } from 'react';
import { Button } from './Button';

interface SegmentOption<T extends string> {
  value: T;
  label: ReactNode;
  id?: string;
  testId?: string;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  options: readonly SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  className = 'flex gap-2',
}: SegmentedControlProps<T>) {
  return (
    <div role="group" aria-label={label} className={className}>
      {options.map((option) => (
        <Button
          key={option.value}
          id={option.id}
          data-testid={option.testId}
          aria-label={typeof option.label === 'string' ? option.label : undefined}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={
            value === option.value
              ? 'flex-1 border-ds-primary bg-ds-primary-tint text-ds-primary'
              : 'flex-1'
          }
        >
          {option.label}
        </Button>
      ))}
    </div>
  );
}

import type { ReactNode } from 'react';

interface TotalBlockProps {
  label: ReactNode;
  value: ReactNode;
  formula?: ReactNode;
}

export function TotalBlock({ label, value, formula }: TotalBlockProps) {
  return (
    <div className="mt-5 rounded-lg bg-ds-canvas p-4 text-right">
      <div className="font-sans text-[13px] font-medium text-muted">{label}</div>
      <div className="font-sans text-[40px] font-bold tabular-nums leading-[1.15] tracking-[-0.5px] text-ink">
        {value}
      </div>
      {formula && <div className="font-sans text-xs tabular-nums text-muted">{formula}</div>}
    </div>
  );
}

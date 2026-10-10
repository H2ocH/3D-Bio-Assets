import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export function Kbd({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <kbd
      className={cn(
        'border-border bg-secondary text-muted-foreground inline-flex h-5 min-w-5 items-center justify-center rounded border px-1.5 font-mono text-[10px] font-medium',
        className,
      )}
      {...props}
    />
  );
}

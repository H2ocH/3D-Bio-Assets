'use client';
/**
 * Polished dropzone with keyboard support, invalid-file feedback and
 * live-region announcements. U-042.
 */

import { Upload } from 'lucide-react';
import { useCallback, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

const ACCEPTED_EXTS = ['.pdb', '.cif', '.ent'] as const;
const ACCEPTED_PATTERN = /\.(pdb|cif|ent)$/i;

interface DropzoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
  className?: string;
}

export function Dropzone({ onFile, disabled, className }: DropzoneProps) {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [hover, setHover] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = useCallback(
    (file: File | undefined) => {
      if (!file) return;
      if (!ACCEPTED_PATTERN.test(file.name)) {
        setError(`"${file.name}" isn't a .pdb, .cif or .ent file`);
        return;
      }
      if (file.size > 100 * 1024 * 1024) {
        setError(`"${file.name}" is larger than 100 MB — try a smaller file`);
        return;
      }
      setError(null);
      onFile(file);
    },
    [onFile],
  );

  const onDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setHover(false);
      handleFile(e.dataTransfer.files[0]);
    },
    [handleFile],
  );

  return (
    <div
      role="group"
      aria-labelledby={`${inputId}-label`}
      className={cn(
        'relative flex min-h-[min(60vh,420px)] w-full flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed p-10 text-center transition-colors',
        hover ? 'border-primary bg-primary/5' : 'border-border/60 bg-card/30',
        disabled && 'pointer-events-none opacity-50',
        className,
      )}
      onDragEnter={(e) => {
        e.preventDefault();
        setHover(true);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!hover) setHover(true);
      }}
      onDragLeave={() => setHover(false)}
      onDrop={onDrop}
    >
      <div className="bg-primary/10 rounded-full p-3">
        <Upload className="text-primary size-6" aria-hidden />
      </div>
      <p id={`${inputId}-label`} className="text-base font-medium">
        Drop a molecule file here
      </p>
      <p className="text-muted-foreground text-sm">
        Accepts {ACCEPTED_EXTS.join(', ')} up to 100 MB — never leaves your browser
      </p>
      <Button type="button" onClick={() => inputRef.current?.click()} className="mt-2">
        Choose file…
      </Button>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={ACCEPTED_EXTS.join(',')}
        className="sr-only"
        onChange={(e) => handleFile(e.target.files?.[0])}
      />
      {error && (
        <div role="alert" className="text-destructive mt-2 text-xs">
          {error}
        </div>
      )}
      <p className="text-muted-foreground pointer-events-none mt-4 text-[11px]">
        Need a test file? Try the demo{' '}
        <code className="bg-secondary rounded px-1 py-0.5">1ubq.pdb</code> from{' '}
        <span className="underline-offset-2">rcsb.org</span>.
      </p>
    </div>
  );
}

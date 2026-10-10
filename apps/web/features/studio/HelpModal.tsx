'use client';
/**
 * Help modal — shows keyboard shortcuts. U-047.
 */

import { HelpCircle } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';

const SHORTCUTS: Array<[string[], string]> = [
  [['?'], 'Open this help'],
  [['1', '…', '5'], 'Switch preset'],
  [['R'], 'Reset camera to fit'],
  [['E'], 'Open export dialog (phase 4)'],
  [['Esc'], 'Close modal'],
];

export function HelpModal() {
  return (
    <Dialog>
      <DialogTrigger
        className="text-muted-foreground hover:bg-secondary hover:text-foreground focus-visible:ring-ring rounded-md p-2 transition-colors focus-visible:outline-none focus-visible:ring-2"
        aria-label="Help and shortcuts"
      >
        <HelpCircle className="size-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>
            Everything you can do in Studio without lifting your hands.
          </DialogDescription>
        </DialogHeader>
        <ul className="space-y-2 text-sm">
          {SHORTCUTS.map(([keys, action]) => (
            <li key={action} className="flex items-center justify-between gap-4">
              <span className="text-muted-foreground">{action}</span>
              <span className="flex items-center gap-1">
                {keys.map((k, i) => (
                  <Kbd key={`${action}-${i}`}>{k}</Kbd>
                ))}
              </span>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}

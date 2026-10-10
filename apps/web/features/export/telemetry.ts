'use client';
/**
 * Export event telemetry. E-057 (client side).
 *
 * Fire-and-forget: never block the user's download. Never sends file bytes,
 * file names, or any PII — only kind, numeric resolution, elapsed ms, and
 * their current tier.
 */

import type { Tier } from './entitlements';

export interface ExportEvent {
  kind: 'png' | 'mp4' | 'gif' | 'glb';
  width?: number;
  height?: number;
  seconds?: number;
  fps?: number;
  elapsedMs: number;
  tier: Tier;
}

export function recordExportEvent(evt: ExportEvent): void {
  // Prefer sendBeacon so pending requests survive a page nav.
  const payload = JSON.stringify(evt);
  try {
    if (
      typeof navigator !== 'undefined' &&
      typeof navigator.sendBeacon === 'function' &&
      navigator.sendBeacon('/api/export-event', new Blob([payload], { type: 'application/json' }))
    ) {
      return;
    }
    void fetch('/api/export-event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    /* swallow — telemetry must never break the user flow */
  }
}

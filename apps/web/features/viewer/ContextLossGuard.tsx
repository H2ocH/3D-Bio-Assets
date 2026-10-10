'use client';
/**
 * WebGL context-loss handler. R-031.
 *
 * Attaches `webglcontextlost` and `webglcontextrestored` listeners on the
 * underlying canvas, flips the studio store to safe-mode on loss, and offers
 * the UI a hook into "retry" via a one-shot event bus.
 *
 * This component renders nothing itself; it must live inside <Canvas> to see
 * the gl renderer.
 */

import { useThree } from '@react-three/fiber';
import { useEffect } from 'react';
import { useStudioStore } from '@/features/studio/studioStore';

export function ContextLossGuard({
  onLost,
  onRestored,
}: {
  onLost?: () => void;
  onRestored?: () => void;
}) {
  const gl = useThree((state) => state.gl);
  const setQuality = useStudioStore((s) => s.setQuality);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleLost = (e: Event) => {
      e.preventDefault(); // allows the browser to try restoring
      setQuality('safe');
      // Report to Sentry when O-091 lands.
      // eslint-disable-next-line no-console
      console.warn('[LuminaBio] WebGL context lost');
      onLost?.();
    };
    const handleRestored = () => {
      // eslint-disable-next-line no-console
      console.info('[LuminaBio] WebGL context restored');
      onRestored?.();
    };
    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);
    return () => {
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
    };
  }, [gl, onLost, onRestored, setQuality]);

  return null;
}

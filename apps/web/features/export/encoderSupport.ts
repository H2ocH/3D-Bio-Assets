/**
 * Encoder capability detection. E-055.
 *
 * WebCodecs is our primary MP4 path. Safari < 17 and some locked-down
 * browsers lack it; those fall through to the ffmpeg.wasm path which is
 * scaffolded here but not bundled (it adds ~20 MB wasm). The caller shows
 * a user-visible warning when the fallback is in play.
 */

export type EncoderBackend = 'webcodecs' | 'ffmpeg-wasm' | 'none';

export interface EncoderCapabilities {
  backend: EncoderBackend;
  reason: string;
}

export function detectEncoder(): EncoderCapabilities {
  if (typeof window === 'undefined') {
    return { backend: 'none', reason: 'Not running in a browser' };
  }

  // VideoEncoder + VideoFrame are the WebCodecs primitives we need.
  const hasWebCodecs =
    typeof (window as unknown as { VideoEncoder?: unknown }).VideoEncoder === 'function' &&
    typeof (window as unknown as { VideoFrame?: unknown }).VideoFrame === 'function';

  if (hasWebCodecs) {
    return { backend: 'webcodecs', reason: 'Hardware-accelerated path available' };
  }
  // ffmpeg.wasm is not bundled for MVP. The UI uses this reason verbatim.
  return {
    backend: 'ffmpeg-wasm',
    reason: 'WebCodecs not available in this browser. MP4 export is temporarily unavailable.',
  };
}

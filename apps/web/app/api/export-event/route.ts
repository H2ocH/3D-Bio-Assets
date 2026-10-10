/**
 * Export telemetry sink. E-057 (server side).
 *
 * Node runtime so we can later use the Supabase service-role client to insert
 * into `public.export_events` once B-071 ships. For now we validate the shape
 * with Zod and log — stops bad clients from poisoning the pipeline.
 *
 * Rate-limiting happens at the Edge via Vercel's built-in protection; a
 * per-user Upstash RL lands in O-098 along with Sentry wiring.
 */

import { NextResponse } from 'next/server';
import { z } from 'zod';

export const runtime = 'nodejs';

const EventSchema = z.object({
  kind: z.enum(['png', 'mp4', 'gif', 'glb']),
  width: z.number().int().min(1).max(16_384).optional(),
  height: z.number().int().min(1).max(16_384).optional(),
  seconds: z.number().min(0).max(300).optional(),
  fps: z.number().int().min(1).max(120).optional(),
  elapsedMs: z.number().min(0).max(600_000),
  tier: z.enum(['free', 'pro', 'business']),
});

export async function POST(req: Request): Promise<NextResponse> {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
  const parsed = EventSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ ok: false }, { status: 400 });
  }

  // When Supabase is wired (B-071 → B-073), replace this console with an
  // RPC-style insert using the service role key.
  // eslint-disable-next-line no-console
  console.info('[export_event]', parsed.data);

  return NextResponse.json({ ok: true });
}

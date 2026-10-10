import dynamic from 'next/dynamic';

// R3F ships ESM-first and uses browser-only APIs; load it client-side only.
const StudioClient = dynamic(() => import('./StudioClient').then((m) => m.StudioClient), {
  ssr: false,
});

export default function StudioPage() {
  return <StudioClient />;
}

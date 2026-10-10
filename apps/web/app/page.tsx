import Link from 'next/link';
import { Lock, Sparkles, Zap } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function LandingPage() {
  return (
    <main className="min-h-dvh">
      {/* Nav */}
      <header className="border-border/50 border-b backdrop-blur">
        <div className="container flex h-14 items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            LuminaBio
          </Link>
          <nav className="flex items-center gap-2 text-sm">
            <Link href="/pricing" className="text-muted-foreground hover:text-foreground">
              Pricing
            </Link>
            <Button asChild size="sm">
              <Link href="/studio">Open Studio</Link>
            </Button>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="container py-20 md:py-32">
        <div className="mx-auto max-w-3xl text-center">
          <Badge variant="outline" className="mb-6 gap-1.5">
            <span className="relative flex size-1.5">
              <span className="bg-primary absolute inline-flex size-full animate-ping rounded-full opacity-75" />
              <span className="bg-primary relative inline-flex size-1.5 rounded-full" />
            </span>
            100% client-side — your data never leaves your browser
          </Badge>
          <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl md:text-6xl">
            Cinematic 3D visuals of your molecules — in a click.
          </h1>
          <p className="text-muted-foreground mt-6 text-balance text-lg">
            Drop a PDB or AlphaFold file, pick a style, and export a 4K image, a looping video, or a
            3D model your website can embed. Rendering happens entirely in your browser.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/studio">Open Studio</Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/pricing">See pricing</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="container pb-20">
        <div className="grid gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <article
              key={f.title}
              className="border-border/60 bg-card hover:border-primary/40 rounded-lg border p-6 transition-colors"
            >
              <f.icon className="text-primary mb-3 size-5" />
              <h3 className="text-base font-semibold">{f.title}</h3>
              <p className="text-muted-foreground mt-1 text-sm leading-relaxed">{f.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Before / After placeholder */}
      <section className="container pb-20">
        <div className="border-border/60 bg-card/40 rounded-lg border border-dashed p-10 text-center">
          <h2 className="text-xl font-semibold">Before / After</h2>
          <p className="text-muted-foreground mt-2 text-sm">
            Side-by-side renders of standard PDB entries ship with the first launch tweet.
            Placeholder until the design team provides the hero stills (task L-140).
          </p>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            <div className="shimmer aspect-video rounded-md" aria-hidden />
            <div className="shimmer aspect-video rounded-md" aria-hidden />
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-border/50 border-t">
        <div className="text-muted-foreground container flex h-14 items-center justify-between text-xs">
          <span>© {new Date().getFullYear()} LuminaBio</span>
          <nav className="flex gap-4">
            <Link href="/legal/privacy" className="hover:text-foreground">
              Privacy
            </Link>
            <Link href="/legal/terms" className="hover:text-foreground">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}

const FEATURES = [
  {
    icon: Lock,
    title: 'IP-safe by design',
    body: 'Parsing and rendering happen in your browser. PDB bytes never cross the network, so unpatented structures stay yours.',
  },
  {
    icon: Sparkles,
    title: 'Five cinematic styles',
    body: 'Clinical, metallic, frosted glass, deep-sea neon, organic tissue — each a tuned bundle of materials, HDRI and post-FX.',
  },
  {
    icon: Zap,
    title: 'Export where you need it',
    body: 'Transparent PNG up to 4K, looping MP4 turntables via WebCodecs, and GLB for your website or Notion workspace.',
  },
];

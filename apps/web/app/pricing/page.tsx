import Link from 'next/link';
import { Check } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/cn';

const TIERS = [
  {
    id: 'free',
    name: 'Free',
    price: '$0',
    cadence: 'forever',
    cta: 'Open Studio',
    href: '/studio',
    features: [
      'All 5 cinematic styles',
      'Low-resolution image exports',
      'Watermark on exports',
      '100% in-browser rendering',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: '$29',
    cadence: '/month',
    highlight: true,
    cta: 'Start trial',
    href: '/login?returnTo=/account?upgrade=pro',
    features: [
      'Unlimited 4K image exports',
      'No watermark',
      'Commercial license',
      'Looping MP4 turntables',
    ],
  },
  {
    id: 'business',
    name: 'Business',
    price: '$99',
    cadence: '/month',
    cta: 'Start trial',
    href: '/login?returnTo=/account?upgrade=business',
    features: [
      'Everything in Pro',
      '3D GLB exports',
      'Embeddable web widgets',
      'Custom brand palette',
    ],
  },
];

export default function PricingPage() {
  return (
    <main className="min-h-dvh">
      <header className="border-border/50 border-b">
        <div className="container flex h-14 items-center justify-between">
          <Link href="/" className="font-semibold tracking-tight">
            LuminaBio
          </Link>
          <Button asChild size="sm" variant="ghost">
            <Link href="/studio">Open Studio</Link>
          </Button>
        </div>
      </header>

      <section className="container py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            Simple pricing. Powerful renders.
          </h1>
          <p className="text-muted-foreground mt-3">
            Billed monthly, cancel anytime. The free tier is enough to decide.
          </p>
        </div>

        <div className="mt-12 grid gap-4 md:grid-cols-3">
          {TIERS.map((t) => (
            <article
              key={t.id}
              className={cn(
                'border-border/60 bg-card relative flex flex-col rounded-lg border p-6',
                t.highlight && 'border-primary/60 ring-primary/40 ring-1',
              )}
            >
              {t.highlight && (
                <Badge className="absolute right-4 top-4" variant="default">
                  Most popular
                </Badge>
              )}
              <h2 className="text-base font-semibold">{t.name}</h2>
              <div className="mt-2 flex items-baseline gap-1">
                <span className="text-3xl font-semibold tracking-tight">{t.price}</span>
                <span className="text-muted-foreground text-sm">{t.cadence}</span>
              </div>
              <ul className="mt-6 space-y-2 text-sm">
                {t.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <Check className="text-primary mt-0.5 size-4 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button asChild variant={t.highlight ? 'default' : 'outline'} className="mt-6">
                <Link href={t.href}>{t.cta}</Link>
              </Button>
            </article>
          ))}
        </div>

        <p className="text-muted-foreground mt-10 text-center text-xs">
          Prices in USD. VAT / sales tax calculated at checkout.
        </p>
      </section>
    </main>
  );
}

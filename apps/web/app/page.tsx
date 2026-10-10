import Link from 'next/link';
import { PARSER_VERSION } from '@luminabio/pdb-parser';
import { SCENE_SCHEMA_VERSION } from '@luminabio/scene-schema';

export default function LandingPage() {
  return (
    <main className="landing">
      <section className="hero">
        <h1>LuminaBio</h1>
        <p className="tagline">
          Cinematic 3D visuals of your molecules — in a click, 100% in your browser.
        </p>
        <Link className="cta" href="/studio">
          Open Studio
        </Link>
      </section>
      <footer className="footer">
        <small>
          pdb-parser v{PARSER_VERSION} · scene-schema v{SCENE_SCHEMA_VERSION}
        </small>
      </footer>
    </main>
  );
}

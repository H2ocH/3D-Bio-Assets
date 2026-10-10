# LuminaBio: The "Canva" for Cinematic 3D Bio-Assets

## 1. Executive Summary

**The Concept:** A web-based SaaS application that allows users to upload raw biological data files (PDB, AlphaFold structures) and instantly transform them into stunning, cinematic, high-resolution 3D models and animations ready for marketing, pitch decks, and web embedding.
**The Unique Selling Proposition (USP):** 100% Client-Side Processing. No data is ever uploaded to a server, guaranteeing absolute zero-risk Intellectual Property (IP) protection for biotech companies.
**The Goal:** To replace expensive 3D freelance artists and complex, ugly scientific software with a one-click, aesthetic-first generator.

---

## 2. Market Analysis: Problem & Solution

**The Problem:**

- Biotech startups, VCs, and marketing agencies need high-quality visuals of proteins/drugs to explain their value to non-scientists.
- Existing scientific software (PyMOL, Chimera) produces flat, visually unappealing outputs.
- Hiring 3D technical artists (Blender/Maya experts) is expensive and slow.
- Companies are terrified of uploading unpatented protein structures to online converters.

**The Solution:**

- **Frictionless UI:** Drag and drop a file, pick a "Cinematic Style" (e.g., Glowing Neon, Frosted Glass, Organic Tissue), and export.
- **IP-Safe:** The entire rendering process happens inside the user's browser using WebGL.
- **Export Ready:** Outputs standard formats (.GLB/.GLTF for 3D web, .PNG for slides, .MP4 for video).

---

## 3. Target Audience

1. **Biotech Founders & CEOs:** Need visual assets for Venture Capital pitch decks.
2. **Science Communicators & Medical Illustrators:** Need base assets to speed up their workflow.
3. **Pharma Marketing Agencies:** Need high-end visuals for drug websites and press releases.
4. **Academics/Professors:** Looking to make their journal publications and lectures stand out.

---

## 4. Feature Roadmap

### Phase 1: The MVP (Minimum Viable Product)

- **Local File Parser:** Drag-and-drop support for `.pdb` and `.cif` files.
- **Cinematic Presets (The "Magic"):** 3 to 5 pre-configured lighting and material setups (e.g., "Deep Sea Glowing", "Clinical Clean", "Microscope Gold").
- **Post-Processing Effects:** Depth of Field (blurring the background), Bloom (glowing edges), and Ambient Occlusion (realistic shadows).
- **High-Res Export:** Export transparent PNGs up to 4K resolution.
- **3D Export:** Export to `.glb` file format for use in 3D viewers or game engines.

### Phase 2: Growth Features (V1.5)

- **Turntable Animations:** One-click generation of a seamlessly looping 360-degree spinning MP4 or GIF.
- **Brand Customization:** Allow users to input their company's exact HEX color codes to brand the protein.
- **Embeddable Widgets:** Provide an iframe code so users can embed the interactive 3D model directly into their company website or Notion workspace.

---

## 5. Technical Architecture (The Stack)

To keep costs low and ensure IP safety, the architecture is heavily frontend-focused.

- **Frontend Framework:** Next.js (React) or Vite + React.
- **3D Rendering Engine:** **Three.js** via **React Three Fiber (R3F)**. This is the industry standard for 3D in the browser.
- **Biological Data Parser:** Use an existing open-source library like `3dmol.js` or `molstar` _only_ to read the spatial coordinates of the atoms. You will hide their rendering and map your own Three.js meshes (spheres/cylinders) to those coordinates.
- **Authentication & Database:** Supabase or Firebase. You only need a backend to store user accounts, manage subscription tiers, and save payment history. **Do not store user PDB files.**
- **Payments:** Stripe Checkout (Subscriptions).
- **Hosting:** Vercel or Netlify (Extremely cheap, highly scalable for frontend apps).

---

## 6. Step-by-Step Development Plan

### Week 1: Core 3D Rendering (Proof of Concept)

- Set up a React Three Fiber environment.
- Write a JavaScript parser that reads a sample `.pdb` file and extracts the X, Y, Z coordinates of atoms.
- Render simple 3D spheres at those coordinates using Three.js.

### Week 2: The "Wow" Factor (Aesthetics)

- Implement custom materials (PBR - Physically Based Rendering). Experiment with `MeshPhysicalMaterial` in Three.js (adjusting roughness, metalness, and transmission for glass-like effects).
- Add HDRI environment lighting (free HDRIs from Poly Haven).
- Add React Postprocessing (Bloom, Depth of field).

### Week 3: UI & Export Logic

- Build the drag-and-drop interface.
- Create a side panel with buttons to switch between the visual presets.
- Implement a function that captures the HTML5 Canvas state to download a `.png`.
- Implement the `GLTFExporter` from Three.js examples to allow users to download the 3D model.

### Week 4: SaaS Wrapper & Payments

- Integrate authentication (Sign up / Log in).
- Add Stripe to lock high-res exports and `.glb` exports behind a paywall.
- Build the landing page explaining the "100% IP Safe" feature.

---

## 7. Go-to-Market Strategy & Marketing

How to get your first 100 paying customers with zero marketing budget:

1. **The "Before & After" Strategy (LinkedIn & X):**
   - Download popular, public protein structures (like CRISPR or the latest viral proteins) from the public Protein Data Bank (PDB).
   - Render them in standard scientific software (ugly) and render them in your SaaS (beautiful).
   - Post side-by-side comparisons on LinkedIn. Biotech founders love aesthetics.
2. **Direct Cold Outreach:**
   - Find recently funded Biotech startups on Crunchbase.
   - Email the founders: _"Hey [Name], congratulations on the seed round. I noticed your website has some low-res graphics of your target molecule. I ran your public patent data through a cinematic renderer I built. Here is a free 4K image you can use for your next pitch deck. If you want to generate more like this internally (100% IP safe), check out my tool."_
3. **Product Hunt Launch:**
   - Launch as a tool for "Science Communication and Biotech Marketing".

---

## 8. Monetization (Pricing Model)

**Tier 1: Free (The Hook)**

- Upload files.
- View all cinematic styles.
- Export low-resolution images with a watermark.
- _Goal: Show them the magic and prove it works._

**Tier 2: Pro ($29 - $49 / month)**

- Unlimited 4K image exports.
- No watermarks.
- Commercial license for the images.
- Basic video loops.
- _Target: Freelance illustrators, small startups._

**Tier 3: Business/Agency ($99 - $149 / month)**

- 3D `.glb` exports (massive value for websites).
- Embeddable web widgets.
- Custom brand color palettes.
- _Target: Marketing agencies, funded biotechs._

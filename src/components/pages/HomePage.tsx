import React, { useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, useMotionValue, useScroll, useSpring, useTransform } from 'framer-motion';
import { usePrefersReducedMotion } from '../../hooks/usePrefersReducedMotion';
import { composeLooks } from '../../lib/styledna/compose';
import { EDITORIAL_LOOKS } from '../../lib/styledna/catalog';
import { AESTHETIC_LABEL, TONE_HEX, TONE_LABEL, inr } from '../../lib/styledna/format';
import { SUGGESTED_PROMPTS } from '../../lib/styledna/intent';
import { AESTHETICS, BUDGET_MAX, BUDGET_MIN, BUDGET_STEP, DEFAULT_DNA, TONES, type StyleDNA, type Tone } from '../../lib/styledna/types';
import { useStudioStore } from '../../store/studioStore';
import { focusRing } from '../studio/primitives';

/** Destination of every "Enter Studio" CTA. */
export const STUDIO_PATH = '/atelier';

const ROSE = '#E9C9CF';

/* ------------------------------------------------------------------ hero */

const Hero: React.FC = () => {
  const navigate = useNavigate();
  const reduce = usePrefersReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const [text, setText] = useState('');
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const imgY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '14%']);
  const imgScale = useTransform(scrollYProgress, [0, 1], [1, reduce ? 1 : 1.08]);
  const copyY = useTransform(scrollYProgress, [0, 1], ['0%', reduce ? '0%' : '-8%']);

  // Pointer tilt for the floating flat-lay: fine pointers only, never with reduced motion.
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const rx = useSpring(useTransform(my, [-0.5, 0.5], [7, -7]), { stiffness: 120, damping: 18 });
  const ry = useSpring(useTransform(mx, [-0.5, 0.5], [-9, 9]), { stiffness: 120, damping: 18 });
  const onMove = (e: React.PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== 'mouse') return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set((e.clientX - r.left) / r.width - 0.5);
    my.set((e.clientY - r.top) / r.height - 0.5);
  };

  const go = (prompt?: string) => navigate(STUDIO_PATH, { state: prompt ? { prompt } : undefined });

  return (
    <section ref={ref} onPointerMove={onMove} aria-labelledby="hero-title" className="relative isolate overflow-hidden min-h-[100svh] flex items-end bg-[#0A0A0A]">
      <motion.img
        src="/images/hero-background.jpg"
        alt="A model in an oversized burgundy wool coat over black, lit against dark red concrete."
        width={1920}
        height={1080}
        {...({ fetchpriority: 'high' } as Record<string, string>)}
        style={{ y: imgY, scale: imgScale }}
        className="absolute inset-0 -z-10 h-full w-full object-cover object-[76%_14%] lg:object-center"
      />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/70 to-transparent lg:bg-gradient-to-r lg:from-[#0A0A0A] lg:via-[#0A0A0A]/60 lg:to-transparent" />

      <motion.div style={{ y: copyY }} className="w-full max-w-[1500px] mx-auto px-5 lg:px-12 pb-10 lg:pb-20 pt-40">
        <h1 id="hero-title" className="font-serif font-medium text-[#F7F6F2] text-[clamp(2.75rem,11.5vw,6.75rem)] leading-[0.98] tracking-[-0.025em] max-w-[9ch]">
          A stylist that shows its working.
        </h1>
        <p className="mt-5 text-[17px] lg:text-[19px] leading-relaxed text-[#E4E2DC] max-w-[46ch]">
          Tell Linguistics the occasion and a budget in ₹. It builds a look from real pieces, explains every choice, and tells you whether a rule or Claude made it.
        </p>

        <form
          className="mt-7 flex flex-col sm:flex-row gap-3 max-w-[640px]"
          onSubmit={(e) => { e.preventDefault(); go(text.trim() || undefined); }}
        >
          <label htmlFor="hero-prompt" className="sr-only">Describe your occasion and budget</label>
          <input
            id="hero-prompt"
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={500}
            placeholder="Dinner on Saturday, under ₹10,000"
            className={`flex-1 min-h-[56px] rounded-full bg-[#0A0A0A]/70 backdrop-blur border border-[#8a8a8a] px-6 text-[16px] text-[#F7F6F2] placeholder:text-[#b3b1ab] ${focusRing}`}
          />
          <button type="submit" className={`min-h-[56px] px-8 rounded-full bg-[#F7F6F2] text-[#0A0A0A] text-[16px] font-medium hover:bg-white transition-colors ${focusRing}`}>
            Style me
          </button>
        </form>
        <ul className="mt-4 flex flex-wrap gap-x-2 gap-y-1" aria-label="Example requests">
          {SUGGESTED_PROMPTS.slice(0, 3).map((p) => (
            <li key={p}>
              <button type="button" onClick={() => go(p)} className={`min-h-[44px] px-3 rounded-full text-[14px] text-[#E4E2DC] underline underline-offset-4 decoration-[#8a8a8a] hover:text-white ${focusRing}`}>
                {p}
              </button>
            </li>
          ))}
        </ul>
      </motion.div>

      <div className="hidden lg:block absolute right-[7%] bottom-14 w-[190px] [perspective:900px]" aria-hidden="true">
        <motion.img
          src="/images/outfit-evening.jpg"
          alt=""
          width={600}
          height={800}
          style={{ rotateX: rx, rotateY: ry, transformStyle: 'preserve-3d' }}
          className="w-full rounded-sm shadow-[0_30px_60px_-20px_rgba(0,0,0,0.9)] border border-[#F7F6F2]/20"
        />
      </div>
    </section>
  );
};

/* ------------------------------------------------------- live Style DNA */

const DnaDemo: React.FC = () => {
  const navigate = useNavigate();
  const setDna = useStudioStore((s) => s.setDna);
  const [dna, setLocal] = useState<StyleDNA>({ ...DEFAULT_DNA, palette: ['ivory', 'noir'], aesthetics: ['quiet-luxury'], budgetInr: 8000 });
  const result = useMemo(() => composeLooks({ dna, limit: 3 }), [dna]);
  const top = result.looks[0];
  const toggleTone = (t: Tone) => setLocal((d) => ({ ...d, palette: d.palette.includes(t) ? d.palette.filter((x) => x !== t) : [...d.palette, t] }));

  const open = () => {
    setDna(dna);
    navigate(STUDIO_PATH);
  };

  return (
    <section aria-labelledby="dna-title" className="bg-[#F7F6F2] text-[#0A0A0A]">
      <div className="max-w-[1500px] mx-auto px-5 lg:px-12 py-20 lg:py-32 grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <h2 id="dna-title" className="font-serif text-[clamp(2rem,5vw,3.75rem)] leading-[1.02] tracking-[-0.02em]">
            Your taste, made visible and editable.
          </h2>
          <p className="mt-5 text-[17px] leading-relaxed max-w-[44ch]">
            Style DNA is only what you tell it: colours, silhouettes, occasions, fit, aesthetic and budget. There’s no personality quiz and no hidden profile. Change a choice here and watch the look it produces.
          </p>

          <fieldset className="mt-8">
            <legend className="font-serif text-xl">Palette</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {TONES.map((t) => {
                const on = dna.palette.includes(t);
                return (
                  <button key={t} type="button" aria-pressed={on} onClick={() => toggleTone(t)}
                    className={`inline-flex items-center gap-2 min-h-[44px] pl-2 pr-4 rounded-full border text-[14px] ${on ? 'bg-[#0A0A0A] text-[#F7F6F2] border-[#0A0A0A]' : 'border-[#8a8579] hover:border-[#0A0A0A]'} ${focusRing.replace(ROSE, '#58252D')}`}>
                    <span className="h-6 w-6 rounded-full border border-[#8a8579]" style={{ background: TONE_HEX[t] }} aria-hidden="true" />
                    {TONE_LABEL[t]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <fieldset className="mt-6">
            <legend className="font-serif text-xl">Aesthetic</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {AESTHETICS.map((a) => {
                const on = dna.aesthetics.includes(a);
                return (
                  <button key={a} type="button" aria-pressed={on}
                    onClick={() => setLocal((d) => ({ ...d, aesthetics: on ? d.aesthetics.filter((x) => x !== a) : [...d.aesthetics, a] }))}
                    className={`min-h-[44px] px-4 rounded-full border text-[14px] ${on ? 'bg-[#0A0A0A] text-[#F7F6F2] border-[#0A0A0A]' : 'border-[#8a8579] hover:border-[#0A0A0A]'} ${focusRing.replace(ROSE, '#58252D')}`}>
                    {AESTHETIC_LABEL[a]}
                  </button>
                );
              })}
            </div>
          </fieldset>

          <div className="mt-6">
            <label htmlFor="home-budget" className="font-serif text-xl block">Budget: {inr(dna.budgetInr)}</label>
            <input id="home-budget" type="range" min={BUDGET_MIN} max={BUDGET_MAX} step={BUDGET_STEP} value={dna.budgetInr}
              onChange={(e) => setLocal((d) => ({ ...d, budgetInr: Number(e.target.value) }))}
              aria-valuetext={inr(dna.budgetInr)}
              style={{ height: 44 }} className={`mt-1 w-full accent-[#58252D] ${focusRing.replace(ROSE, '#58252D')}`} />
          </div>
        </div>

        <div className="lg:col-span-7 lg:pl-10" aria-live="polite" data-testid="home-dna-result">
          {top ? (
            <>
              <p className="text-[14px]"><span className="font-medium">Top look for this profile</span>, ranked by rule points out of 100.</p>
              <h3 className="mt-1 font-serif text-[clamp(1.6rem,3.5vw,2.5rem)] leading-tight">{top.title}</h3>
              <p className="text-[15px] mt-1">{inr(top.totalInr)} of {inr(dna.budgetInr)} · score {top.score}</p>
              <ul className="mt-5 grid grid-cols-3 sm:grid-cols-4 gap-3" aria-label="Pieces">
                {top.items.map((i, idx) => (
                  <li key={i.garment.id} className={idx % 2 ? 'sm:mt-8' : ''}>
                    <img src={i.garment.image} alt={`${i.garment.name}, ${i.garment.colorName}`} width={250} height={300} loading="lazy" className="w-full aspect-[5/6] object-cover bg-[#e8e2d4]" />
                    <p className="mt-1.5 text-[14px] leading-snug">{i.garment.name}</p>
                    <p className="text-[14px] text-[#4a463f]">{inr(i.garment.priceInr)}</p>
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-[15px] max-w-[60ch]">{top.rationale}</p>
            </>
          ) : (
            <div>
              <h3 className="font-serif text-3xl">Nothing complete fits {inr(dna.budgetInr)}.</h3>
              <p className="mt-2 text-[16px] max-w-[48ch]">{result.empty?.message}</p>
              {result.empty?.minimumInr && (
                <button type="button" onClick={() => setLocal((d) => ({ ...d, budgetInr: Math.min(BUDGET_MAX, Math.ceil(result.empty!.minimumInr! / BUDGET_STEP) * BUDGET_STEP) }))}
                  className={`mt-4 min-h-[48px] px-6 rounded-full border border-[#0A0A0A] ${focusRing.replace(ROSE, '#58252D')}`}>
                  Raise budget to {inr(Math.ceil(result.empty.minimumInr / BUDGET_STEP) * BUDGET_STEP)}
                </button>
              )}
            </div>
          )}
          <button type="button" onClick={open} className={`mt-7 min-h-[52px] px-7 rounded-full bg-[#58252D] text-[#F7F6F2] text-[16px] font-medium ${focusRing.replace(ROSE, '#58252D')}`}>
            Continue with this profile in the studio
          </button>
        </div>
      </div>
    </section>
  );
};

/* ----------------------------------------------------- who decided what */

const Provenance: React.FC = () => (
  <section aria-labelledby="prov-title" className="bg-[#58252D] text-[#F7F6F2]">
    <div className="max-w-[1500px] mx-auto px-5 lg:px-12 py-20 lg:py-28 grid gap-10 lg:grid-cols-12">
      <h2 id="prov-title" className="lg:col-span-5 font-serif text-[clamp(2rem,5vw,3.5rem)] leading-[1.04] tracking-[-0.02em]">
        You always know who made the decision.
      </h2>
      <div className="lg:col-span-7 divide-y divide-[#F7F6F2]/25">
        <div className="pb-6">
          <h3 className="font-serif text-2xl">Rule-based</h3>
          <p className="mt-2 text-[16px] leading-relaxed max-w-[58ch] text-[#F1EDE6]">
            A scoring engine ranks every piece on palette (25 points), occasion (25), aesthetic (15), silhouette (15), fit (10) and your saved looks (10). It skips anything you haven’t chosen and re-weights the rest. It enforces your budget and locks, and every point is shown.
          </p>
        </div>
        <div className="py-6">
          <h3 className="font-serif text-2xl">Claude-assisted</h3>
          <p className="mt-2 text-[16px] leading-relaxed max-w-[58ch] text-[#F1EDE6]">
            When a Claude key is configured, Claude interprets phrasing the rules don’t know and chooses from the engine’s shortlist. The app re-checks the pick against your budget and locks, and falls back to rules, with a note, if it doesn’t pass. Without a key, nothing is labelled AI.
          </p>
        </div>
        <div className="pt-6">
          <h3 className="font-serif text-2xl">Yours</h3>
          <p className="mt-2 text-[16px] leading-relaxed max-w-[58ch] text-[#F1EDE6]">
            Lock a piece, swap it, compare two looks and save the ones you like. Your profile and saved looks stay on this device.
          </p>
        </div>
      </div>
    </div>
  </section>
);

/* ------------------------------------------------------------ gallery */

const GALLERY: { id: string; prompt: string; caption: string; cls: string; ratio: string }[] = [
  { id: 'evening', prompt: 'Dinner on Saturday, under ₹10,000', caption: 'Dinner on Saturday', cls: 'lg:col-span-5 lg:row-span-2', ratio: 'aspect-[3/4]' },
  { id: 'business-casual', prompt: 'Office week, minimal, under ₹8k', caption: 'The office week', cls: 'lg:col-span-4 lg:mt-24', ratio: 'aspect-[3/4]' },
  { id: 'layered', prompt: 'Wedding guest in burgundy', caption: 'A wedding in burgundy', cls: 'lg:col-span-3', ratio: 'aspect-[3/4]' },
  { id: 'weekend', prompt: 'Weekend trip, relaxed fit, ₹6,000', caption: 'A weekend away', cls: 'lg:col-span-7 lg:col-start-6', ratio: 'aspect-square' },
];

const GalleryItem: React.FC<{ g: (typeof GALLERY)[number] }> = ({ g }) => {
  const look = EDITORIAL_LOOKS.find((l) => l.id === g.id)!;
  const reduce = usePrefersReducedMotion();
  const ref = useRef<HTMLAnchorElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const y = useTransform(scrollYProgress, [0, 1], reduce ? ['0%', '0%'] : ['-6%', '6%']);
  return (
    <li className={g.cls}>
      <Link ref={ref} to={STUDIO_PATH} state={{ prompt: g.prompt }} className={`group block ${focusRing}`}>
        <div className={`relative overflow-hidden ${g.ratio.split(' ')[0]} bg-[#1a1a1a]`}>
          <motion.img src={look.image} alt={`${look.title} flat lay of a complete outfit`} width={600} height={800} loading="lazy" style={{ y, scale: 1.14 }} className="absolute inset-0 h-full w-full object-cover" />
        </div>
        <p className="mt-3 font-serif text-2xl text-[#F7F6F2] group-hover:underline underline-offset-4">{g.caption}</p>
        <p className="text-[14px] text-[#b9b7b2]">Try: “{g.prompt}”</p>
      </Link>
    </li>
  );
};

const Gallery: React.FC = () => (
  <section aria-labelledby="gal-title" className="bg-[#0A0A0A]">
    <div className="max-w-[1500px] mx-auto px-5 lg:px-12 py-20 lg:py-32">
      <h2 id="gal-title" className="font-serif text-[clamp(2rem,5vw,3.75rem)] leading-[1.02] tracking-[-0.02em] text-[#F7F6F2] max-w-[16ch]">
        Start from an occasion.
      </h2>
      <ul className="mt-12 grid gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-12">
        {GALLERY.map((g) => <GalleryItem key={g.id} g={g} />)}
      </ul>
    </div>
  </section>
);

/* ------------------------------------------------------------- closing */

const Closing: React.FC = () => (
  <section aria-labelledby="close-title" className="bg-[#0A0A0A] border-t border-[#2a2a2a]">
    <div className="max-w-[1500px] mx-auto px-5 lg:px-12 py-20 lg:py-28 grid gap-8 lg:grid-cols-12 items-end">
      <div className="lg:col-span-7">
        <h2 id="close-title" className="font-serif text-[clamp(2rem,5vw,3.75rem)] leading-[1.02] tracking-[-0.02em] text-[#F7F6F2]">
          Bring your own wardrobe.
        </h2>
        <p className="mt-4 text-[17px] text-[#d6d4cf] max-w-[46ch]">Add photos of what you already own and build looks around them at ₹0.</p>
        <Link to={STUDIO_PATH} className={`mt-7 inline-flex items-center min-h-[56px] px-8 rounded-full bg-[#F7F6F2] text-[#0A0A0A] text-[16px] font-medium ${focusRing}`}>
          Open the studio
        </Link>
      </div>
      <p className="lg:col-span-5 text-[14px] text-[#b9b7b2] max-w-[52ch]">
        Linguistics is a design case study. The catalogue is a sample of 20 pieces with illustrative prices in ₹, and nothing here can be bought.
      </p>
    </div>
  </section>
);

export const HomePage: React.FC = () => (
  <div className="bg-[#0A0A0A] text-[#F7F6F2]">
    <main id="main" role="main">
      <Hero />
      <DnaDemo />
      <Provenance />
      <Gallery />
      <Closing />
    </main>
  </div>
);

export default HomePage;

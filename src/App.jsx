import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { ScrambleTextPlugin } from 'gsap/ScrambleTextPlugin';
import { ArrowRight, ArrowUpRight, CheckCircle2, Mail } from 'lucide-react';
import Navbar from './components/Navbar';
import BlurReveal from './components/BlurReveal';
import SignalLab from './components/SignalLab';
import AxionShowcase from './components/AxionShowcase';
import VisionShowcase from './components/VisionShowcase';
import RadiantTransition from './components/RadiantTransition';
import LumenNeuralScene from './components/LumenNeuralScene';
import ColophonModal from './components/ColophonModal';
import HeroHoloStage from './components/hero/HeroHoloStage';
import WebGLErrorBoundary from './components/webgl/WebGLErrorBoundary';
import { useGpuTier } from './hooks/useGpuTier';
import { withViewTransition } from './utils/viewTransition';
import {
  AXION_FAMILIES,
  AXION_PIPELINE,
  BACKING_ITEMS,
  IP_PORTFOLIO,
  MORPH_STAGES,
  ROADMAP_STAGES,
  SITE_META,
  TEAM,
  TSC1N_PILLARS,
} from './data/content';

// Lazy-load unified ogl shader backdrop
const ShaderBackdrop = lazy(() => import('./components/webgl/ShaderBackdrop'));

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const MORPH_PILL_PROGRESS = [0.06, 0.5, 0.94];

export default function App() {
  const { effectiveQuality, isReducedMotion, isLowPower, reportSlowFrames } = useGpuTier();
  const [pipelineMode, setPipelineMode] = useState('axion');
  const [activeMorphStage, setActiveMorphStage] = useState(0);
  const [colophonOpen, setColophonOpen] = useState(false);
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    topic: 'Investor / Fundraising',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  // Shared mutable state driven by GSAP ScrollTrigger -> persistent Lumen 3D scene
  const glStateRef = useRef({
    hero: 0,
    morph: 0,
    morphIn: 0,
    cta: 0,
    intro: 1,
    active: true,
  });

  const rootRef = useRef(null);
  const lenisRef = useRef(null);
  const morphStRef = useRef(null);
  const morphRailFillRef = useRef(null);

  // Single Lenis + GSAP ScrollTrigger engine + Lumen 3D choreography
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const S = glStateRef.current;

    // Intro ramp for persistent 3D core
    if (!reduce) {
      S.intro = 0;
      const start = performance.now();
      const stepIntro = (now) => {
        S.intro = Math.min(1, (now - start) / 1600);
        if (S.intro < 1) requestAnimationFrame(stepIntro);
      };
      requestAnimationFrame(stepIntro);
    } else {
      S.intro = 1;
    }

    let lenis = null;
    let tickerFn = null;
    if (!reduce) {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.95,
      });
      lenisRef.current = lenis;
      lenis.on('scroll', ScrollTrigger.update);
      tickerFn = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
    }

    // Pause persistent WebGL scene when no [data-gl] section is near the viewport
    const visibleGl = new Set();
    const glObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((en) => {
          if (en.isIntersecting) visibleGl.add(en.target);
          else visibleGl.delete(en.target);
        });
        S.active = visibleGl.size > 0;
      },
      { rootMargin: '12% 0px' }
    );
    document.querySelectorAll('[data-gl]').forEach((el) => glObserver.observe(el));

    const ctx = gsap.context(() => {
      // Hero -> morph -> CTA scroll choreography
      ScrollTrigger.create({
        trigger: '.hero',
        start: 'top top',
        endTrigger: '#neural-story',
        end: 'top center',
        scrub: true,
        onUpdate: (s) => {
          S.hero = s.progress;
        },
      });

      ScrollTrigger.create({
        trigger: '#neural-story',
        start: 'top bottom',
        end: 'top top',
        scrub: true,
        onUpdate: (s) => {
          S.morphIn = s.progress;
        },
      });

      // Piecewise hold/travel morph curve:
      // Stage 0 (Neural Signal Formation) -> Stage 1 (Connectivity) -> Stage 2 (Adaptive Intelligence)
      const mapMorph = (p) => {
        if (p < 0.14) return 0;
        if (p < 0.42) return (p - 0.14) / 0.28;
        if (p < 0.58) return 1;
        if (p < 0.86) return 1 + (p - 0.58) / 0.28;
        return 2;
      };

      morphStRef.current = ScrollTrigger.create({
        id: 'neural-story-pin',
        trigger: '#neural-story',
        start: 'top top',
        end: () => `+=${window.innerHeight * 2.4}`,
        pin: !reduce,
        scrub: true,
        onUpdate: (s) => {
          const m = mapMorph(s.progress);
          S.morph = m;
          if (morphRailFillRef.current) {
            morphRailFillRef.current.style.transform = `scaleX(${Math.max(0.06, s.progress)})`;
          }
          const stageIdx = m < 0.5 ? 0 : m < 1.5 ? 1 : 2;
          setActiveMorphStage((prev) => (prev === stageIdx ? prev : stageIdx));
        },
      });

      ScrollTrigger.create({
        trigger: '#contact',
        start: 'top bottom',
        end: 'top 25%',
        scrub: true,
        onUpdate: (s) => {
          S.cta = s.progress;
        },
      });

      if (!reduce) {
        let splitInstance = null;
        const heroHeading = rootRef.current?.querySelector('.hero-headline');
        if (heroHeading) {
          splitInstance = SplitText.create(heroHeading, {
            type: 'lines',
            mask: 'lines',
            aria: 'auto',
          });
          gsap.from(splitInstance.lines, {
            yPercent: 105,
            opacity: 0,
            duration: 0.92,
            stagger: 0.08,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          });
        }

        const heroTagline = rootRef.current?.querySelector('.hero-scramble-tagline');
        if (heroTagline) {
          gsap.to(heroTagline, {
            duration: 0.95,
            delay: 0.12,
            scrambleText: {
              text: SITE_META.tagline,
              chars: '·/01AXION',
              speed: 0.6,
            },
          });
        }

        gsap.from('.hero-stagger', {
          y: 22,
          opacity: 0,
          duration: 0.9,
          stagger: 0.08,
          ease: 'power3.out',
          clearProps: 'transform,opacity',
        });

        // Subtle console 3D tilt-in adapted from Lumen
        gsap.fromTo(
          '.signal-console-frame',
          { rotateX: 16, scale: 0.94, y: 36 },
          {
            rotateX: 0,
            scale: 1,
            y: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: '.signal-console-stage',
              start: 'top 92%',
              end: 'top 35%',
              scrub: 0.5,
            },
          }
        );

        // Stacking cards scale/darken polish adapted from Lumen
        const stackCards = gsap.utils.toArray('.family-card-stack');
        stackCards.forEach((card, i) => {
          gsap.fromTo(
            card,
            { y: 32, opacity: 0.25 },
            {
              y: 0,
              opacity: 1,
              duration: 0.85,
              delay: i * 0.07,
              ease: 'power3.out',
              scrollTrigger: { trigger: card, start: 'top 88%' },
            }
          );
        });
      }
    }, rootRef);

    const onLoadRefresh = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoadRefresh);

    return () => {
      window.removeEventListener('load', onLoadRefresh);
      glObserver.disconnect();
      ctx.revert();
      if (tickerFn) gsap.ticker.remove(tickerFn);
      if (lenis) lenis.destroy();
    };
  }, []);

  const scrollToMorphStage = (idx) => {
    const st = morphStRef.current || ScrollTrigger.getById('neural-story-pin');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!st) {
      withViewTransition(() => setActiveMorphStage(idx));
      return;
    }
    const progress = MORPH_PILL_PROGRESS[idx] ?? 0;
    const targetY = st.start + progress * (st.end - st.start);
    if (lenisRef.current && !reduce) {
      lenisRef.current.scrollTo(targetY, { duration: 1.0 });
    } else {
      window.scrollTo({ top: targetY, behavior: reduce ? 'auto' : 'smooth' });
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    withViewTransition(() => setSubmitted(true));
  };

  return (
    <div id="top" ref={rootRef}>
      <div className="grain-overlay" aria-hidden="true" />
      <Navbar />

      {/* Single Persistent Lumen-Adapted 3D Neural Scene */}
      <WebGLErrorBoundary>
        <LumenNeuralScene
          stateRef={glStateRef}
          effectiveQuality={effectiveQuality}
          onSlowFrames={reportSlowFrames}
        />
      </WebGLErrorBoundary>

      <main>
        {/* ======================== HERO (HOLOGRAPHIC STAGE + LOGO + LUMEN 3D) ======================== */}
        <section className="hero" data-gl="hero" aria-label="NeuroPixelPeak introduction">
          <div className="hero-video-scrim" aria-hidden="true" />
          <div className="hero-vignette" aria-hidden="true" />

          <div className="container">
            <div className="hero-grid">
              <div className="hero-content">
                <div className="hero-stagger hero-brand-badge">
                  <picture>
                    <source srcSet="/images/neuropixelpeak-mark.avif" type="image/avif" />
                    <source srcSet="/images/neuropixelpeak-mark.webp" type="image/webp" />
                    <img
                      src="/images/neuropixelpeak-mark.webp"
                      alt="NeuroPixelPeak neural peak emblem"
                      width={28}
                      height={28}
                      loading="eager"
                      decoding="async"
                      className="hero-brand-mark"
                    />
                  </picture>
                  <span className="hero-scramble-tagline">{SITE_META.tagline}</span>
                </div>

                <h1 className="heading-xl hero-headline">
                  Restoring action
                  <br />
                  through neural intent.
                </h1>

                <p className="hero-sub hero-stagger">
                  We build adaptive, non-invasive neural interface software paired with
                  exploratory neural silicon research — designed to bridge human intention
                  and purposeful action.
                </p>

                <div className="btn-row hero-stagger">
                  <a href="#axion" className="btn btn-primary">
                    Explore AXION <ArrowRight size={16} />
                  </a>
                  <a href="#neural-story" className="btn btn-ghost">
                    See 3-Stage Architecture
                  </a>
                </div>
              </div>

              <HeroHoloStage
                effectiveQuality={effectiveQuality}
                disableAutoplay={isReducedMotion || isLowPower}
              />
            </div>

            <div className="hero-meta-bar hero-stagger">
              <span>
                Software Platform &nbsp;·&nbsp; <strong>AXION</strong>
              </span>
              <span>
                Parallel Silicon R&amp;D &nbsp;·&nbsp; <strong>TSC-1n</strong>
              </span>
              <span>
                Stage &nbsp;·&nbsp; <strong>Pre-Clinical</strong>
              </span>
              <span>
                Origin &nbsp;·&nbsp; <strong>India</strong>
              </span>
            </div>
          </div>
        </section>

        {/* ======================== PINNED 3-STAGE 3D NEURAL STORY ======================== */}
        <section id="neural-story" className="morph-section" data-gl="morph" aria-label="Three-stage neural architecture">
          <div className="container morph-inner">
            <div className="morph-copy-col">
              <div className="eyebrow">
                <span className="copper-rule" />
                <span>Scroll-Linked Neural Model</span>
              </div>

              <div className="morph-stage-card">
                <div className="morph-stage-meta">
                  <span className="morph-stage-num">
                    {MORPH_STAGES[activeMorphStage].index} / 03
                  </span>
                  <span className="morph-stage-eyebrow">
                    {MORPH_STAGES[activeMorphStage].eyebrow}
                  </span>
                </div>

                <h2 className="heading-lg morph-title">
                  {MORPH_STAGES[activeMorphStage].title}
                </h2>
                <p className="lead morph-desc">
                  {MORPH_STAGES[activeMorphStage].description}
                </p>

                <div className="morph-tags">
                  {MORPH_STAGES[activeMorphStage].tags.map((tag) => (
                    <span key={tag} className="morph-tag">{tag}</span>
                  ))}
                </div>

                <div className="morph-rail" aria-hidden="true">
                  <div
                    ref={morphRailFillRef}
                    className="morph-rail-fill"
                    style={{ transform: 'scaleX(0.06)' }}
                  />
                </div>

                <div className="morph-step-pills" role="tablist" aria-label="Neural stages">
                  {MORPH_STAGES.map((st, idx) => (
                    <button
                      key={st.index}
                      type="button"
                      role="tab"
                      aria-selected={activeMorphStage === idx}
                      aria-current={activeMorphStage === idx ? 'step' : undefined}
                      className={activeMorphStage === idx ? 'active' : ''}
                      onClick={() => scrollToMorphStage(idx)}
                    >
                      {st.index} · {idx === 0 ? 'Signal' : idx === 1 ? 'Connect' : 'Adapt'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right column intentionally open for persistent 3D morph subject */}
            <div className="morph-visual-spacer" aria-hidden="true" />
          </div>
        </section>

        {/* ======================== VISION FILM & MOTION GALLERY (NEON CINEMA) ======================== */}
        <section id="vision-film" className="section section-neon-cinema">
          <div className="neon-section-glow" aria-hidden="true" />
          <div className="container section-z">
            <BlurReveal>
              <div className="eyebrow neon-eyebrow">
                <span className="copper-rule" />
                <span>01 · Cinematic Showcase &amp; Motion Studies</span>
              </div>
              <div className="split-intro">
                <div>
                  <h2 className="heading-lg neon-heading">Neural Intelligence in Motion.</h2>
                  <p className="lead" style={{ marginTop: '1rem' }}>
                    A precision-graded visual reel and curated sequence of atmospheric motion
                    plates illustrating NeuroPixelPeak&apos;s non-invasive architecture,
                    adaptive feedback loops, and spatial system language.
                  </p>
                </div>
                <p className="split-intro-note">
                  Every frame is cleanly cropped, color-graded for high-contrast obsidian
                  displays, and optimized for silky playback across desktop and mobile.
                </p>
              </div>
            </BlurReveal>

            <BlurReveal delay={0.08}>
              <VisionShowcase isReducedMotion={isReducedMotion} />
            </BlurReveal>
          </div>
        </section>

        {/* ======================== AXION (RADIANT LUMINOUS SILT + REAL BLUEPRINT/RENDER) ======================== */}
        <section id="axion" className="section section-dark section-layered">
          <WebGLErrorBoundary>
            <Suspense fallback={null}>
              <ShaderBackdrop variant="silt" className="opacity-silt" />
            </Suspense>
          </WebGLErrorBoundary>

          <div className="container section-z">
            <BlurReveal>
              <div className="eyebrow">
                <span className="copper-rule" />
                <span>02 · Neural Intelligence Platform</span>
              </div>
              <div className="split-intro">
                <div>
                  <h2 className="heading-lg">Meet AXION.</h2>
                  <p className="lead" style={{ marginTop: '1rem' }}>
                    <em>Adaptive eXperience &amp; Intelligence for Optimized Neurofeedback.</em>{' '}
                    Rather than treating neural decoding as a brittle one-shot trigger, AXION
                    sits above decoders as an intelligence layer that interprets intent context,
                    rejects noise, and preserves human agency.
                  </p>
                </div>
                <p className="split-intro-note">
                  Sensor-agnostic and non-invasive by design, AXION runs on multi-channel
                  surface EEG streams without surgical barriers. Current progress represents
                  recorded-data software validation; live clinical evaluation remains ahead.
                </p>
              </div>
            </BlurReveal>

            {/* Real Supplied AXION Blueprint vs. Clinical Render Showcase */}
            <BlurReveal delay={0.08} className="showcase-wrap">
              <AxionShowcase />
            </BlurReveal>

            {/* Interactive Architecture Pipeline (Lumen-style Bento surface) */}
            <BlurReveal className="pipeline-wrap" delay={0.08}>
              <div className="pipeline-header">
                <div>
                  <h3 className="heading-md">Beyond a decoded output</h3>
                  <p style={{ color: 'var(--ink-muted)', fontSize: '0.92rem', marginTop: '0.25rem' }}>
                    Compare direct signal-to-action decoding against AXION&apos;s adaptive control loop.
                  </p>
                </div>

                <div className="pipeline-toggle" role="tablist" aria-label="Architecture mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pipelineMode === 'conventional'}
                    className={pipelineMode === 'conventional' ? 'active' : ''}
                    onClick={() => withViewTransition(() => setPipelineMode('conventional'))}
                  >
                    Conventional BCI
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pipelineMode === 'axion'}
                    className={pipelineMode === 'axion' ? 'active' : ''}
                    onClick={() => withViewTransition(() => setPipelineMode('axion'))}
                  >
                    AXION Loop
                  </button>
                </div>
              </div>

              <div className="pipeline-steps">
                {AXION_PIPELINE.map((item, idx) => {
                  const isAxionOnly = idx === 1 || idx === 3;
                  const dimmed = pipelineMode === 'conventional' && isAxionOnly;
                  const highlighted = pipelineMode === 'axion' && isAxionOnly;
                  return (
                    <div
                      key={item.step}
                      className={`pipeline-step ${dimmed ? 'dimmed' : ''} ${highlighted ? 'highlighted' : ''}`}
                    >
                      <div className="pipeline-step-num">{item.step}</div>
                      <h4>{item.title}</h4>
                      <p>{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </BlurReveal>

            {/* Three Application Families — Bento Grid */}
            <div className="families-grid">
              {AXION_FAMILIES.map((fam) => (
                <article key={fam.id} className="family-card family-card-stack">
                  <div>
                    <div className="family-top">
                      <span className="family-index">{fam.index} · {fam.category}</span>
                      <span className={`stage-label ${fam.stageTone}`}>{fam.stage}</span>
                    </div>
                    <h3 className="heading-md">{fam.name}</h3>
                    <p>{fam.description}</p>
                  </div>
                  <div className="family-foot">{fam.detail}</div>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ======================== SIGNAL LAB (RADIANT PHASE TRANSITION + CONSOLE MOCKUP) ======================== */}
        <section id="signal-lab" className="section section-navy section-layered">
          <WebGLErrorBoundary>
            <Suspense fallback={null}>
              <ShaderBackdrop variant="phase" className="opacity-phase" />
            </Suspense>
          </WebGLErrorBoundary>

          <div className="container section-z">
            <BlurReveal>
              <div className="eyebrow">
                <span className="copper-rule" />
                <span>03 · Adaptive Intelligence &amp; Signal Lab</span>
              </div>
              <h2 className="heading-lg">Interaction should adapt to the individual.</h2>
              <p className="lead" style={{ marginTop: '1rem' }}>
                Biological signals drift continuously between ordered baseline and high-entropy
                fatigue. Switch modes below to inspect how shared-control arbitration stabilizes
                uncertain input while keeping the user central in the loop.
              </p>
            </BlurReveal>

            <div className="signal-console-stage">
              <div className="signal-console-frame">
                <div className="console-chrome-bar" aria-hidden="true">
                  <span className="console-dots"><i /><i /><i /></span>
                  <span className="console-title">AXION // Signal Arbitration Monitor · Simulation</span>
                  <span className="console-status">Pre-Clinical Demo</span>
                </div>
                <SignalLab />
              </div>
            </div>
          </div>
        </section>

        {/* ======================== SELECTIVE RADIANT NAVIER-STOKES TRANSITION ======================== */}
        <section className="fluid-divider-band" aria-hidden="true">
          <WebGLErrorBoundary>
            <Suspense fallback={null}>
              <ShaderBackdrop variant="fluid" />
            </Suspense>
          </WebGLErrorBoundary>
          <div className="fluid-divider-overlay">
            <div className="container fluid-divider-copy">
              <span>Parallel Deep-Tech Track</span>
              <strong>From Adaptive Software to Dedicated Neural Silicon</strong>
            </div>
          </div>
        </section>

        {/* ======================== TSC-1n (OGl MAGNETIC FIELD) ======================== */}
        <section id="tsc1n" className="section section-dark section-layered">
          <WebGLErrorBoundary>
            <Suspense fallback={null}>
              <ShaderBackdrop variant="magnetic" className="opacity-mag" />
            </Suspense>
          </WebGLErrorBoundary>

          <div className="container section-z">
            <div className="split-grid">
              <BlurReveal delay={0.08}>
                <div className="visual-frame">
                  <picture>
                    <source srcSet="/images/tsc1n-chip.avif" type="image/avif" />
                    <source srcSet="/images/tsc1n-chip.webp" type="image/webp" />
                    <img
                      src="/images/tsc1n-chip.webp"
                      alt="Conceptual macro render of a neuromorphic semiconductor wafer representing TSC-1n R&D"
                      width={1344}
                      height={756}
                      loading="lazy"
                      decoding="async"
                    />
                  </picture>
                  <div className="visual-caption">
                    {SITE_META.subBrand} · Conceptual silicon visualization
                  </div>
                </div>
              </BlurReveal>

              <BlurReveal>
                <div className="eyebrow">
                  <span className="copper-rule" />
                  <span>04 · Dedicated Neural Processing</span>
                </div>
                <h2 className="heading-lg">TSC-1n Silicon Research.</h2>
                <p className="lead" style={{ marginTop: '1.15rem' }}>
                  Developed in parallel under {SITE_META.subBrand}, TSC-1n explores a
                  sparse, event-driven processing architecture tailored for low-latency
                  biosignal computation at the edge.
                </p>
                <p style={{ color: 'var(--ink-subtle)', marginTop: '1rem', fontSize: '0.94rem' }}>
                  TSC-1n has progressed through digital design, formal verification, and
                  initial FPGA synthesis workflows. It is not yet integrated into AXION,
                  and no fabricated silicon exists at this stage.
                </p>
              </BlurReveal>
            </div>

            <div className="tsc-pillars">
              {TSC1N_PILLARS.map((pillar, i) => (
                <BlurReveal key={pillar.title} delay={i * 0.08} className="tsc-pillar">
                  <div className="tsc-pillar-label">{pillar.label}</div>
                  <h3 className="heading-md">{pillar.title}</h3>
                  <p>{pillar.desc}</p>
                </BlurReveal>
              ))}
            </div>
          </div>
        </section>

        <RadiantTransition variant="to-cream" />

        {/* ======================== RESEARCH, APIC & IP (CREAM BAND) ======================== */}
        <section id="research-ip" className="section section-cream">
          <div className="container">
            <BlurReveal>
              <div className="eyebrow">
                <span className="copper-rule" />
                <span>05 · Research, APIC &amp; Intellectual Property</span>
              </div>
              <h2 className="heading-lg">Building durable defensibility.</h2>
              <p className="lead" style={{ marginTop: '1rem' }}>
                Our foundation pairs original neural-interaction software with disciplined
                hardware verification and filed patent applications.
              </p>
            </BlurReveal>

            <div className="ip-grid">
              {IP_PORTFOLIO.map((ip, i) => (
                <BlurReveal key={ip.number} delay={i * 0.08}>
                  <article className="ip-card">
                    <div>
                      <div className="ip-num">
                        {ip.programme} · Application {ip.number}
                      </div>
                      <h3>{ip.title}</h3>
                    </div>
                    <div className="ip-meta">
                      <span>{ip.status}</span>
                      <span>{ip.date}</span>
                    </div>
                  </article>
                </BlurReveal>
              ))}
            </div>

            <BlurReveal delay={0.1}>
              <div className="apic-band">
                <div>
                  <div className="eyebrow" style={{ marginBottom: '0.7rem' }}>
                    <span>Exploratory Portfolio</span>
                  </div>
                  <h3 className="heading-md" style={{ color: 'var(--ink-dark)' }}>
                    APIC &amp; Long-Horizon Research
                  </h3>
                </div>
                <p style={{ color: 'var(--ink-dark-muted)', fontSize: '0.96rem', lineHeight: 1.7 }}>
                  Beyond AXION and TSC-1n, our internal research roadmap tracks exploratory
                  architecture concepts including <strong>APIC</strong> (formerly Reaction Horizon),
                  <strong> TSC-1i</strong>, and <strong>MAWG</strong>. These initiatives remain
                  concept- and evaluation-stage studies kept separate from our near-term
                  software deployment path.
                </p>
              </div>
            </BlurReveal>

            <div className="roadmap-row">
              {ROADMAP_STAGES.map((stage, i) => (
                <BlurReveal key={stage.phase} delay={i * 0.08} className="roadmap-item">
                  <div className="roadmap-phase">
                    {stage.phase} · {stage.state}
                  </div>
                  <h3 className="heading-md" style={{ color: 'var(--ink-dark)' }}>
                    {stage.title}
                  </h3>
                  <p>{stage.desc}</p>
                </BlurReveal>
              ))}
            </div>
          </div>
        </section>

        <RadiantTransition variant="to-dark" />

        {/* ======================== TEAM & BACKING ======================== */}
        <section id="team" className="section section-dark">
          <div className="container">
            <BlurReveal>
              <div className="eyebrow">
                <span className="copper-rule" />
                <span>06 · Leadership &amp; Governance</span>
              </div>
              <h2 className="heading-lg">The people building it.</h2>
              <p className="lead" style={{ marginTop: '1rem' }}>
                Executive leadership and advisory guidance spanning neural-interaction
                architecture, operations, clinical research, and ecosystem governance.
              </p>
            </BlurReveal>

            <div className="team-grid">
              {TEAM.map((person, i) => (
                <BlurReveal key={person.name} delay={i * 0.07}>
                  <article className="team-card">
                    <div className="team-photo-wrap">
                      <img
                        src={person.photo}
                        alt={person.name}
                        width={112}
                        height={112}
                        loading="lazy"
                        decoding="async"
                      />
                    </div>
                    <span className="team-track">{person.track}</span>
                    <h3>{person.name}</h3>
                    <div className="team-role">{person.role}</div>
                    <p className="team-bio">{person.bio}</p>
                  </article>
                </BlurReveal>
              ))}
            </div>

            <div className="backing-grid">
              {BACKING_ITEMS.map((item, i) => (
                <BlurReveal key={item.label} delay={i * 0.08} className="backing-item">
                  <div className="backing-label">{item.label}</div>
                  <div className="backing-val">{item.value}</div>
                  <p>{item.note}</p>
                </BlurReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ======================== CONTACT & SEED ROUND ======================== */}
        <section id="contact" className="section section-navy section-cta" data-gl="cta">
          <div className="container section-z">
            <div className="contact-grid">
              <BlurReveal>
                <div className="eyebrow">
                  <span className="copper-rule" />
                  <span>07 · Next Chapter</span>
                </div>
                <h2 className="heading-lg">
                  Advance from software proof to clinical reality.
                </h2>
                <p className="lead" style={{ marginTop: '1.15rem' }}>
                  We are opening conversations with deep-tech investors, clinical
                  rehabilitation partners, and research laboratories for our upcoming
                  seed phase focused on live integration, independent validation, and
                  physical FPGA verification.
                </p>

                <div className="contact-meta">
                  <div className="contact-phase-label">
                    Primary Seed Phase · Open for Discussion
                  </div>
                  <p style={{ fontSize: '0.94rem', color: 'var(--ink-muted)' }}>
                    Dedicated capital allocation across two independent tracks:
                    <strong style={{ color: 'var(--ink-light)' }}> AXION</strong> live
                    integration &amp; clinical evaluation, and{' '}
                    <strong style={{ color: 'var(--ink-light)' }}>TSC-1n</strong> FPGA
                    validation.
                  </p>
                  <a href={`mailto:${SITE_META.email}`} className="contact-email-link">
                    <Mail size={16} color="#38bdf8" />
                    <span>{SITE_META.email}</span>
                    <ArrowUpRight size={14} color="#64748b" />
                  </a>
                </div>
              </BlurReveal>

              <BlurReveal delay={0.1}>
                <form className="contact-form" onSubmit={handleSubmit}>
                  {submitted ? (
                    <div className="form-success">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.6rem' }}>
                        <CheckCircle2 size={20} color="#2dd4bf" />
                        <strong>Message recorded locally</strong>
                      </div>
                      <p style={{ fontSize: '0.92rem', color: 'var(--ink-muted)' }}>
                        Thank you, {formState.name || 'partner'}. Because this site runs on
                        static free-tier hosting, please also send a quick note to{' '}
                        <a href={`mailto:${SITE_META.email}`} style={{ color: '#38bdf8' }}>
                          {SITE_META.email}
                        </a>{' '}
                        so our team receives your inquiry directly.
                      </p>
                    </div>
                  ) : (
                    <>
                      <div className="field-group">
                        <label htmlFor="name">Name</label>
                        <input
                          id="name"
                          type="text"
                          required
                          placeholder="Dr. / Name"
                          value={formState.name}
                          onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="email">Email</label>
                        <input
                          id="email"
                          type="email"
                          required
                          placeholder="name@organization.com"
                          value={formState.email}
                          onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                        />
                      </div>

                      <div className="field-group">
                        <label htmlFor="topic">Inquiry Focus</label>
                        <select
                          id="topic"
                          value={formState.topic}
                          onChange={(e) => setFormState({ ...formState, topic: e.target.value })}
                        >
                          <option>Investor / Fundraising</option>
                          <option>Clinical / Research Collaboration</option>
                          <option>Hardware / Silicon Advisory</option>
                          <option>Careers &amp; General</option>
                        </select>
                      </div>

                      <div className="field-group">
                        <label htmlFor="message">Message</label>
                        <textarea
                          id="message"
                          rows={4}
                          required
                          placeholder="Tell us how you would like to collaborate."
                          value={formState.message}
                          onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                        />
                      </div>

                      <button type="submit" className="btn btn-primary" style={{ justifyContent: 'center', marginTop: '0.4rem' }}>
                        Prepare Inquiry <ArrowRight size={16} />
                      </button>
                    </>
                  )}
                </form>
              </BlurReveal>
            </div>
          </div>
        </section>
      </main>

      {/* ======================== FOOTER (WITH OFFICIAL LOGO) ======================== */}
      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <a href="#top" className="brand-logo-link" aria-label="NeuroPixelPeak home">
              <picture>
                <source srcSet="/images/neuropixelpeak-logo-crop.avif" type="image/avif" />
                <source srcSet="/images/neuropixelpeak-logo-crop.webp" type="image/webp" />
                <img
                  src="/images/neuropixelpeak-logo-crop.webp"
                  alt="NeuroPixelPeak Private Limited"
                  width={926}
                  height={746}
                  loading="lazy"
                  decoding="async"
                  className="footer-brand-logo"
                />
              </picture>
            </a>
            <div className="footer-links">
              <a href="#neural-story">Neural Story</a>
              <a href="#axion">AXION</a>
              <a href="#tsc1n">TSC-1n</a>
              <a href="#research-ip">Research &amp; IP</a>
              <a href="#team">Team</a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} NeuroPixelPeak Private Limited · From India to the World.</span>
            <span>
              Pre-clinical R&amp;D disclosures: software benchmarks are not clinical claims;
              patent applications are not granted patents.{' '}
              <button
                type="button"
                className="footer-colophon-btn"
                onClick={() => setColophonOpen(true)}
              >
                Colophon / Credits
              </button>
            </span>
          </div>
        </div>
      </footer>

      <ColophonModal open={colophonOpen} onClose={() => setColophonOpen(false)} />
    </div>
  );
}

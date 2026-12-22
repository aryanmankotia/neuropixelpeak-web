import { useEffect, useState } from 'react';
import Lenis from 'lenis';
import { motion } from 'framer-motion';
import { ArrowRight, ArrowUpRight, CheckCircle2, Mail } from 'lucide-react';
import Navbar from './components/Navbar';
import NeuralHeroCanvas from './components/NeuralHeroCanvas';
import BlurReveal from './components/BlurReveal';
import SignalLab from './components/SignalLab';
import FluidNeuralCanvas from './components/FluidNeuralCanvas';
import ComputeGalaxyCanvas from './components/ComputeGalaxyCanvas';
import RadiantTransition from './components/RadiantTransition';
import {
  AXION_FAMILIES,
  AXION_PIPELINE,
  BACKING_ITEMS,
  IP_PORTFOLIO,
  ROADMAP_STAGES,
  SITE_META,
  TEAM,
  TSC1N_PILLARS,
} from './data/content';

export default function App() {
  const [pipelineMode, setPipelineMode] = useState('axion');
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    topic: 'Investor / Fundraising',
    message: '',
  });
  const [submitted, setSubmitted] = useState(false);

  // Smooth elastic scrolling with Lenis (respects reduced motion)
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });

    let rafId;
    const raf = (time) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);

    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div id="top">
      <div className="grain-overlay" aria-hidden="true" />
      <Navbar />

      <main>
        {/* ======================== HERO ======================== */}
        <section className="hero" aria-label="NeuroPixelPeak introduction">
          <NeuralHeroCanvas />
          <div className="hero-vignette" aria-hidden="true" />

          <div className="container">
            <motion.div
              className="hero-content"
              initial={{ opacity: 0, y: 26 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            >
              <div className="eyebrow">
                <span className="copper-rule" />
                <span>{SITE_META.tagline}</span>
              </div>
              <h1 className="heading-xl">
                Restoring action
                <br />
                through neural intent.
              </h1>
              <p className="hero-sub">
                We build adaptive, non-invasive neural interface software paired with
                exploratory neural silicon research — designed to bridge human intention
                and purposeful action.
              </p>
              <div className="btn-row">
                <a href="#axion" className="btn btn-primary">
                  Explore AXION <ArrowRight size={16} />
                </a>
                <a href="#contact" className="btn btn-ghost">
                  Partner &amp; Seed Inquiry
                </a>
              </div>
            </motion.div>

            <div className="hero-meta-bar">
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

        {/* ======================== AXION ======================== */}
        <section id="axion" className="section section-dark" style={{ overflow: 'hidden' }}>
          <FluidNeuralCanvas />
          <div className="container" style={{ position: 'relative', zIndex: 2 }}>
            <div className="split-grid">
              <BlurReveal>
                <div className="eyebrow">
                  <span className="copper-rule" />
                  <span>01 · Neural Intelligence Platform</span>
                </div>
                <h2 className="heading-lg">Meet AXION.</h2>
                <p className="lead" style={{ marginTop: '1.25rem' }}>
                  <em>Adaptive eXperience &amp; Intelligence for Optimized Neurofeedback.</em>{' '}
                  Rather than treating neural decoding as a brittle one-shot trigger, AXION
                  sits above decoders as an intelligence layer that interprets intent context,
                  rejects noise, and preserves human agency.
                </p>
                <p style={{ color: 'var(--ink-subtle)', marginTop: '1rem', maxWidth: '56ch', fontSize: '0.94rem' }}>
                  Sensor-agnostic and non-invasive by design, AXION runs on multi-channel
                  surface EEG streams without surgical barriers. Current progress represents
                  recorded-data software validation; live clinical evaluation remains ahead.
                </p>
              </BlurReveal>

              <BlurReveal delay={0.12}>
                <div className="visual-frame">
                  <img
                    src="/images/axion-sensor.jpg"
                    alt="Conceptual industrial design of a minimalist non-invasive EEG headset"
                    />
                  <div className="visual-caption">
                    Conceptual sensor-agnostic interface · Pre-clinical stage
                  </div>
                </div>
              </BlurReveal>
            </div>

            {/* Interactive Architecture Pipeline */}
            <BlurReveal className="pipeline-wrap" delay={0.08}>
              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: '1rem',
                  marginBottom: '1rem',
                }}
              >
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
                    onClick={() => setPipelineMode('conventional')}
                  >
                    Conventional BCI
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={pipelineMode === 'axion'}
                    className={pipelineMode === 'axion' ? 'active' : ''}
                    onClick={() => setPipelineMode('axion')}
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

            {/* Three Application Families */}
            <div className="families-grid">
              {AXION_FAMILIES.map((fam, i) => (
                <BlurReveal key={fam.id} delay={i * 0.08}>
                  <article className="family-card">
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
                </BlurReveal>
              ))}
            </div>
          </div>
        </section>

        {/* ======================== SIGNAL LAB ======================== */}
        <section id="signal-lab" className="section section-navy">
          <div className="container">
            <BlurReveal>
              <div className="eyebrow">
                <span className="copper-rule" />
                <span>02 · Interactive Simulation</span>
              </div>
              <h2 className="heading-lg">Interaction should adapt to the individual.</h2>
              <p className="lead" style={{ marginTop: '1rem' }}>
                Biological signals drift continuously with fatigue and cognitive load.
                Switch modes below to see how shared-control arbitration stabilizes
                uncertain input while keeping the user central in the loop.
              </p>
            </BlurReveal>

            <BlurReveal delay={0.1}>
              <SignalLab />
            </BlurReveal>
          </div>
        </section>

        {/* ======================== TSC-1n ======================== */}
        <section id="tsc1n" className="section section-dark" style={{ overflow: 'hidden' }}>
          <ComputeGalaxyCanvas />
          <div className="container" style={{ position: 'relative', zIndex: 2 }}>
            <div className="split-grid">
              <BlurReveal delay={0.08}>
                <div className="visual-frame">
                  <img
                    src="/images/tsc1n-chip.jpg"
                    alt="Conceptual macro render of a neuromorphic semiconductor wafer representing TSC-1n R&D"
                    />
                  <div className="visual-caption">
                    {SITE_META.subBrand} · Conceptual silicon visualization
                  </div>
                </div>
              </BlurReveal>

              <BlurReveal>
                <div className="eyebrow">
                  <span className="copper-rule" />
                  <span>03 · Dedicated Neural Processing</span>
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
                <span>04 · Research, APIC &amp; Intellectual Property</span>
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
                <span>05 · Leadership &amp; Governance</span>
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
                      <img src={person.photo} alt={person.name} />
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
        <section id="contact" className="section section-navy">
          <div className="container">
            <div className="contact-grid">
              <BlurReveal>
                <div className="eyebrow">
                  <span className="copper-rule" />
                  <span>06 · Next Chapter</span>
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

                <div
                  style={{
                    marginTop: '2.25rem',
                    paddingTop: '1.5rem',
                    borderTop: '1px solid var(--border-dark)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.85rem',
                  }}
                >
                  <div style={{ fontFamily: 'var(--font-mono)', fontSize: '0.74rem', letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--accent-teal)' }}>
                    Primary Seed Phase · Open for Discussion
                  </div>
                  <p style={{ fontSize: '0.94rem', color: 'var(--ink-muted)' }}>
                    Dedicated capital allocation across two independent tracks:
                    <strong style={{ color: 'var(--ink-light)' }}> AXION</strong> live
                    integration &amp; clinical evaluation, and{' '}
                    <strong style={{ color: 'var(--ink-light)' }}>TSC-1n</strong> FPGA
                    validation.
                  </p>
                  <a
                    href={`mailto:${SITE_META.email}`}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                      color: 'var(--ink-light)',
                      textDecoration: 'none',
                      marginTop: '0.5rem',
                      fontSize: '0.95rem',
                    }}
                  >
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

      {/* ======================== FOOTER ======================== */}
      <footer className="footer">
        <div className="container">
          <div className="footer-top">
            <div className="brand">
              <span className="brand-mark" aria-hidden="true">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path
                    d="M3 17L8.5 6.5L13 13.5L16.5 9L21 17"
                    stroke="#38BDF8"
                    strokeWidth="2.1"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
              <span>NeuroPixelPeak Private Limited</span>
            </div>
            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
              <a href="#axion" style={{ color: 'inherit', textDecoration: 'none' }}>AXION</a>
              <a href="#tsc1n" style={{ color: 'inherit', textDecoration: 'none' }}>TSC-1n</a>
              <a href="#research-ip" style={{ color: 'inherit', textDecoration: 'none' }}>Research &amp; IP</a>
              <a href="#team" style={{ color: 'inherit', textDecoration: 'none' }}>Team</a>
            </div>
          </div>

          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} NeuroPixelPeak Private Limited · From India to the World.</span>
            <span>
              Pre-clinical R&amp;D disclosures: software benchmarks are not clinical claims;
              patent applications are not granted patents.
            </span>
          </div>
        </div>
      </footer>
    </div>
  );
}

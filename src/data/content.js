export const SITE_META = {
  brand: 'NeuroPixelPeak',
  tagline: 'Move · Speak · Heal',
  location: 'India',
  email: 'contact@neuropixelpeak.com',
  subBrand: 'Tenjiku Semiconductor',
};

export const NAV_LINKS = [
  { label: 'Neural Story', href: '#neural-story' },
  { label: 'Vision Film', href: '#vision-film' },
  { label: 'AXION', href: '#axion' },
  { label: 'Signal Lab', href: '#signal-lab' },
  { label: 'TSC-1n', href: '#tsc1n' },
  { label: 'Research & IP', href: '#research-ip' },
  { label: 'Team', href: '#team' },
];

export const MORPH_STAGES = [
  {
    index: '01',
    eyebrow: 'Phase 01 · Signal Formation',
    title: 'Neural signal formation',
    description:
      'Non-invasive surface EEG captures continuous, multi-channel cortical rhythms from noisy real-world environments without surgical implants.',
    tags: ['Surface EEG', 'Noise-Aware', 'Non-Invasive'],
  },
  {
    index: '02',
    eyebrow: 'Phase 02 · Connectivity & Processing',
    title: 'Neural connectivity & processing',
    description:
      'Multi-paradigm decoders map distributed intent patterns across cortical regions while filtering physiological drift and transient artifacts.',
    tags: ['Connectome Map', 'Intent Decoders', 'Uncertainty Filter'],
  },
  {
    index: '03',
    eyebrow: 'Phase 03 · Adaptive Intelligence',
    title: 'Adaptive intelligence & feedback',
    description:
      'AXION arbitrates persistent intent in real time, closing the loop between human intention, assistive action, and neurorehabilitative feedback.',
    tags: ['Closed-Loop', 'Shared Control', 'Human Agency'],
  },
];

export const AXION_FAMILIES = [
  {
    id: 'peak-assist',
    index: '01',
    name: 'Peak Assist',
    category: 'Assistive Interaction',
    stage: 'Software Prototype',
    stageTone: 'active',
    description:
      'Translates calibrated neural intent into digital cursor navigation, smart-home environmental control, and assistive communication interfaces.',
    detail: 'Evaluated on recorded and synthetic EEG streams.',
  },
  {
    id: 'peak-movement',
    index: '02',
    name: 'Peak Movement',
    category: 'Closed-Loop Rehab',
    stage: 'Hardware Integration R&D',
    stageTone: 'research',
    description:
      'Couples motor-imagery intent decoding with immersive virtual environments and rehabilitation workflows designed to support neuroplastic recovery.',
    detail: 'Algorithmic modeling complete; live hardware loop in R&D.',
  },
  {
    id: 'peak-speech',
    index: '03',
    name: 'Peak Speech',
    category: 'Silent Communication',
    stage: 'Exploratory Research',
    stageTone: 'planned',
    description:
      'Investigates covert articulatory intent and inner-speech electrophysiological signatures to expand communicative agency without vocalization.',
    detail: 'Early conceptual research and biomarker identification.',
  },
];

export const AXION_PIPELINE = [
  { step: '01', title: 'Surface EEG', desc: 'Non-invasive, sensor-agnostic neural streams' },
  { step: '02', title: 'Intel Layer', desc: 'Context awareness & uncertainty filtering' },
  { step: '03', title: 'Decoders', desc: 'Multi-paradigm intent feature extraction' },
  { step: '04', title: 'Neurocoder', desc: 'Persistent intent & shared-control arbitration' },
  { step: '05', title: 'Action', desc: 'Adaptive digital & rehabilitative output' },
];

export const TSC1N_PILLARS = [
  {
    label: 'Architecture',
    title: 'Sparse Event-Driven Compute',
    desc: 'Purpose-built LIF and fixed-point datapaths targeting real-time edge biosignal workloads rather than dense general-purpose inference.',
  },
  {
    label: 'Verification',
    title: 'Formal & Gate-Level Rigor',
    desc: 'Built through structured verification workflows including formal property proofs, deterministic replay matching, and FPGA timing analysis.',
  },
  {
    label: 'Boundary',
    title: 'Parallel, Non-Blocking R&D',
    desc: 'TSC-1n operates independently from AXION. Physical FPGA validation and conditional silicon prototyping remain future milestone gates.',
  },
];

export const IP_PORTFOLIO = [
  {
    programme: 'AXION',
    number: '202511109737 A',
    title: 'Adaptive Closed-Loop Neurofeedback System for Neurorehabilitation and a Method Thereof',
    status: 'Published Application · Not Granted',
    date: 'Filed Nov 2025 · Published Dec 2025',
  },
  {
    programme: 'TSC-1n',
    number: '202611066996',
    title: 'Dedicated Neural & Biosignal Processing Architecture',
    status: 'Filed Application · Not Granted',
    date: 'Pending Examination',
  },
];

export const TEAM = [
  {
    name: 'Aryan Dev Singh Mankotia',
    role: 'Founder & CEO',
    track: 'Leadership',
    photo: '/images/aryan-mankotia.jpg',
    bio: 'Directs company vision, AXION architecture development, and strategic capital allocation.',
  },
  {
    name: 'Divyansh Singh Pathania',
    role: 'Chief Operating Officer',
    track: 'Operations',
    photo: '/images/divyansh-pathania.jpg',
    bio: 'Oversees operational execution, supply-chain coordination, and partner deployment workflows.',
  },
  {
    name: 'Dr. Barkha Khurana',
    role: 'Neuroscientist & Medical Advisor',
    track: 'Clinical Advisory',
    photo: '/images/barkha-khurana.jpg',
    bio: 'Advises on neurorehabilitation protocols, neural signal interpretation, and clinical study design.',
  },
  {
    name: 'Dr. Ati Priye',
    role: 'Mentor & CEO, VentureNest Mohali',
    track: 'Incubation & Governance',
    photo: '/images/ati-priye.jpg',
    bio: 'Provides institutional governance guidance, ecosystem mentorship, and strategic growth advisory.',
  },
];

export const BACKING_ITEMS = [
  {
    label: 'Government Program',
    value: 'Startup India Seed Fund Scheme',
    note: 'Selected with agreement signed via IIT Mandi iHub & HCI Foundation',
  },
  {
    label: 'Clinical Interest',
    value: '20+ Academic & Clinical Centers',
    note: 'Pre-clinical research dialogue and evaluation interest',
  },
  {
    label: 'Partner Intent',
    value: '5 Rehabilitation Clinic LOIs',
    note: 'Non-binding letters of intent pending hardware integration',
  },
];

export const ROADMAP_STAGES = [
  {
    phase: 'Now',
    state: 'Available',
    title: 'Software & Architecture',
    desc: 'AXION recorded-data platform benchmarks, persistent-intent models, and TSC-1n digital FPGA design & verification.',
  },
  {
    phase: 'Next',
    state: 'In Progress',
    title: 'Live Integration & Validation',
    desc: 'Physical EEG acquisition, live closed-loop system integration, independent replication, and physical FPGA board measurements.',
  },
  {
    phase: 'Ahead',
    state: 'Planned',
    title: 'Clinical Pilots & Deployment',
    desc: 'Structured multi-site rehabilitation studies, institutional procurement readiness, and conditional silicon prototyping.',
  },
];

import React, { useState } from 'react';
import {
  ArrowRight,
  Code2,
  TrendingUp,
  Briefcase,
  GraduationCap,
  Lock,
  KeyRound,
  Link2,
  Play,
  ChevronDown,
  Terminal,
  ShieldAlert,
  Activity,
  Radar,
  Cpu,
  Volume2
} from 'lucide-react';
import { ApiService } from '../services/api';
import { User } from '../types';

interface LandingPageProps {
  onLoginSuccess: (
    user: User,
    targetRole: 'candidate' | 'recruiter' | 'reviewer' | 'admin',
    targetTrack?: 'tech' | 'sales'
  ) => void;
  onStartCustomInterviewByCode?: (inviteCode: string) => void;
}

const BracketWord: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <span className="relative inline-block px-1.5 mx-0.5 font-semibold text-neutral-950">
    <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-neutral-900" />
    <span className="absolute top-0 right-0 w-2 h-2 border-t-2 border-r-2 border-neutral-900" />
    <span className="absolute bottom-0 left-0 w-2 h-2 border-b-2 border-l-2 border-neutral-900" />
    <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-neutral-900" />
    {children}
  </span>
);

export const LandingPage: React.FC<LandingPageProps> = ({
  onLoginSuccess,
  onStartCustomInterviewByCode,
}) => {
  const [inviteCodeInput, setInviteCodeInput] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [showCustomLogin, setShowCustomLogin] = useState<boolean>(false);
  const [email, setEmail] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [activeLoginRole, setActiveLoginRole] = useState<'candidate' | 'recruiter'>('candidate');
  const [authError, setAuthError] = useState<string | null>(null);

  const handleLaunchRole = async (
    role: 'candidate' | 'recruiter' | 'reviewer',
    track: 'tech' | 'sales' = 'tech'
  ) => {
    setIsLoading(true);
    setAuthError(null);
    try {
      const targetEmail =
        role === 'candidate'
          ? 'candidate@ai-interview.com'
          : role === 'recruiter'
          ? 'recruiter@ai-interview.com'
          : 'reviewer@ai-interview.com';
      const res = await ApiService.login({
        email: targetEmail,
        password: 'DemoPass123!',
      });
      onLoginSuccess(res.user, role, track);
    } catch {
      const fallbackUser: User = {
        id: `demo_${role}_1`,
        email:
          role === 'candidate'
            ? 'candidate@ai-interview.com'
            : role === 'recruiter'
            ? 'recruiter@ai-interview.com'
            : 'reviewer@ai-interview.com',
        display_name:
          role === 'candidate'
            ? 'Alex Chen'
            : role === 'recruiter'
            ? 'Sarah Jenkins'
            : 'Dr. Marcus Vance',
        role,
        consent_recording: true,
        account_status: 'active',
        created_at: new Date().toISOString(),
      };
      onLoginSuccess(fallbackUser, role, track);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInviteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCodeInput.trim()) return;
    onStartCustomInterviewByCode?.(inviteCodeInput.trim());
  };

  const handleCustomSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;
    setIsLoading(true);
    setAuthError(null);
    try {
      const res = await ApiService.login({ email, password });
      onLoginSuccess(res.user, activeLoginRole);
    } catch (err: any) {
      setAuthError(err?.message || 'Authentication failed. Please check credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col font-sans text-neutral-950 overflow-x-hidden">
      {/* Minimal Architectural Header */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 bg-neutral-950 text-white flex items-center justify-center rounded-xs">
              <span className="font-mono text-[11px] font-bold">P</span>
            </div>
            <span className="font-display font-bold text-base tracking-tight text-neutral-950">
              prism
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] text-neutral-500 border border-neutral-200 px-1.5 py-0.5 bg-neutral-50">
              v2.0
            </span>
          </div>

          <nav className="hidden md:flex items-center gap-7 text-xs font-medium text-neutral-600">
            <a href="#architecture" className="hover:text-neutral-950 transition-colors flex items-center gap-1">
              <span>Architecture</span>
              <ChevronDown className="w-3 h-3 text-neutral-400" />
            </a>
            <a href="#capabilities" className="hover:text-neutral-950 transition-colors flex items-center gap-1">
              <span>Capabilities</span>
              <ChevronDown className="w-3 h-3 text-neutral-400" />
            </a>
            <a href="#portals" className="hover:text-neutral-950 transition-colors">
              Portals
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                setShowCustomLogin(true);
                document.getElementById('portals')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-3.5 py-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-950 border border-neutral-200 bg-white rounded-xs transition-colors"
            >
              Log in
            </button>
            <button
              onClick={() => handleLaunchRole('candidate', 'tech')}
              disabled={isLoading}
              className="px-3.5 py-1.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium rounded-xs transition-colors"
            >
              Start Interview
            </button>
          </div>
        </div>
      </header>

      {/* Hero Frame — Zettafleet Halftone Dithered Border + Crisp Swiss Sheet */}
      <section id="architecture" className="py-8 sm:py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto halftone-frame p-4 sm:p-8 lg:p-12 relative shadow-2xl">
          {/* Registration corner crosshairs */}
          <span className="absolute top-2.5 left-3 font-mono text-[11px] text-neutral-500 select-none">+</span>
          <span className="absolute top-2.5 right-3 font-mono text-[11px] text-neutral-500 select-none">+</span>
          <span className="absolute bottom-2.5 left-3 font-mono text-[11px] text-neutral-500 select-none">+</span>
          <span className="absolute bottom-2.5 right-3 font-mono text-[11px] text-neutral-500 select-none">+</span>

          {/* Inner Crisp Alabaster Editorial Sheet */}
          <div className="bg-[#FAFAFA] border border-neutral-800/20 shadow-xl">
            {/* Inner Mini Window Header */}
            <div className="px-6 py-3.5 border-b border-neutral-200 flex items-center justify-between text-[11px] font-mono text-neutral-500 bg-white">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 bg-neutral-950 inline-block" />
                <span className="font-semibold text-neutral-900">PRISM_EPISTEMIC_ENGINE</span>
              </div>
              <div className="hidden sm:flex items-center gap-6">
                <span>S-BERT (384-D)</span>
                <span>5-HEAD ENSEMBLE</span>
                <span>SHANNON H(θ)</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                <span>ONLINE</span>
              </div>
            </div>

            {/* Split Hero Header */}
            <div className="px-6 sm:px-10 lg:px-12 pt-10 pb-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7">
                <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-medium text-neutral-950 leading-[1.15]">
                  Turn <BracketWord>every interview</BracketWord> into
                  <br className="hidden sm:block" /> a calibrated <BracketWord>epistemic signal</BracketWord>
                </h1>
              </div>

              <div className="lg:col-span-5 space-y-5">
                <p className="text-xs sm:text-sm text-neutral-600 leading-relaxed">
                  PRISM conducts live multimodal interviews using a 3D WebGL TalkingHead, local Whisper + Groq dual-ASR,
                  Shannon-entropy probing, and real-time teleprompter detection—without black-box guesses.
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    onClick={() => handleLaunchRole('candidate', 'tech')}
                    disabled={isLoading}
                    className="px-4 py-2 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium rounded-xs transition-colors flex items-center gap-2"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Begin live interview</span>
                  </button>
                  <button
                    onClick={() => handleLaunchRole('recruiter', 'tech')}
                    disabled={isLoading}
                    className="px-4 py-2 bg-white hover:bg-neutral-100 text-neutral-900 border border-neutral-300 text-xs font-medium rounded-xs transition-colors"
                  >
                    Recruiter studio
                  </button>
                </div>

                {/* Minimal Invite Code Bar */}
                <form onSubmit={handleInviteSubmit} className="flex items-center border border-neutral-300 bg-white rounded-xs overflow-hidden">
                  <span className="pl-3 text-neutral-400">
                    <Link2 className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    value={inviteCodeInput}
                    onChange={(e) => setInviteCodeInput(e.target.value)}
                    placeholder="Invite code (e.g. TECH-4821)"
                    className="flex-1 px-2.5 py-2 text-xs font-mono text-neutral-900 placeholder-neutral-400 focus:outline-none bg-transparent"
                  />
                  <button
                    type="submit"
                    disabled={!inviteCodeInput.trim() || isLoading}
                    className="px-3.5 py-2 bg-neutral-100 hover:bg-neutral-950 hover:text-white text-neutral-800 text-[11px] font-mono font-semibold border-l border-neutral-300 transition-colors disabled:opacity-40"
                  >
                    JOIN
                  </button>
                </form>
              </div>
            </div>

            {/* Isometric Technical Wireframe SVG Illustration (Zettafleet-style) */}
            <div className="px-6 sm:px-10 pb-10 pt-2">
              <div className="border border-neutral-200 bg-white p-4 sm:p-6 relative overflow-hidden">
                <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 mb-2">
                  <span>FIG 01. MULTIMODAL EPISTEMIC PIPELINE</span>
                  <span>LATENCY: &lt; 250ms ASR  •  60 FPS 3D VISEMES</span>
                </div>

                <svg viewBox="0 0 920 260" className="w-full h-auto max-h-[250px] select-none">
                  {/* Subtle Isometric Floor Grid */}
                  <g stroke="#E5E5E5" strokeWidth="1" fill="none">
                    <path d="M120 210 L460 110 L800 210 L460 250 Z" />
                    <path d="M230 222 L570 122" />
                    <path d="M350 236 L690 136" />
                    <path d="M240 175 L580 235" />
                    <path d="M350 142 L690 202" />
                  </g>

                  {/* Block 1: Isometric Multimodal Input Planes (Audio / Video / C++) */}
                  <g transform="translate(150, 75)" stroke="#171717" strokeWidth="1.2" fill="#FAFAFA">
                    {/* Layer 3 */}
                    <polygon points="0,35 55,10 55,105 0,130" />
                    <line x1="12" y1="52" x2="42" y2="38" stroke="#A3A3A3" />
                    <line x1="12" y1="68" x2="42" y2="54" stroke="#A3A3A3" />
                    {/* Layer 2 */}
                    <polygon points="30,45 85,20 85,115 30,140" />
                    <line x1="42" y1="62" x2="72" y2="48" stroke="#A3A3A3" />
                    <line x1="42" y1="78" x2="72" y2="64" stroke="#A3A3A3" />
                    {/* Layer 1 */}
                    <polygon points="60,55 115,30 115,125 60,150" fill="#FFFFFF" />
                    <line x1="72" y1="75" x2="102" y2="61" stroke="#171717" />
                    <line x1="72" y1="90" x2="102" y2="76" stroke="#A3A3A3" />
                    <line x1="72" y1="105" x2="96" y2="94" stroke="#A3A3A3" />
                  </g>
                  <text x="205" y="242" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#525252" textAnchor="middle">
                    01. WHISPER + GAZE + C++
                  </text>

                  {/* Connector 1 -> 2 */}
                  <path d="M280 145 L355 130" stroke="#171717" strokeWidth="1.2" strokeDasharray="3 3" />
                  <circle cx="355" cy="130" r="3" fill="#0A0A0A" />

                  {/* Block 2: Semantic & Ensemble Matrix */}
                  <g transform="translate(360, 72)" fontFamily="JetBrains Mono, monospace" fontSize="11" fill="#171717">
                    <rect x="0" y="0" width="120" height="106" fill="#FFFFFF" stroke="#171717" strokeWidth="1.2" />
                    <text x="14" y="24" fontSize="9" fill="#737373">S-BERT / 5-HEAD</text>
                    <text x="16" y="48">384</text>
                    <text x="54" y="48">0.91</text>
                    <text x="90" y="48">μ</text>
                    <text x="16" y="72">165</text>
                    <text x="54" y="72">0.15</text>
                    <text x="90" y="72">σ</text>
                    <text x="16" y="94">90%</text>
                    <text x="54" y="94">CI</text>
                    <text x="90" y="94">H(θ)</text>
                  </g>
                  <text x="420" y="200" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#525252" textAnchor="middle">
                    02. ENSEMBLE + H(θ)
                  </text>

                  {/* Connector 2 -> 3 */}
                  <path d="M485 125 L545 125" stroke="#171717" strokeWidth="1.2" />
                  <polygon points="545,121 553,125 545,129" fill="#0A0A0A" />

                  {/* Block 3: Neural / Epistemic Graph Nodes */}
                  <g transform="translate(555, 65)" stroke="#171717" strokeWidth="1.2" fill="#FFFFFF">
                    {/* Edges */}
                    <line x1="20" y1="25" x2="75" y2="45" stroke="#A3A3A3" />
                    <line x1="20" y1="60" x2="75" y2="45" stroke="#A3A3A3" />
                    <line x1="20" y1="95" x2="75" y2="45" stroke="#A3A3A3" />
                    <line x1="20" y1="25" x2="75" y2="85" stroke="#A3A3A3" />
                    <line x1="20" y1="60" x2="75" y2="85" stroke="#A3A3A3" />
                    <line x1="20" y1="95" x2="75" y2="85" stroke="#A3A3A3" />
                    <line x1="75" y1="45" x2="128" y2="65" stroke="#171717" />
                    <line x1="75" y1="85" x2="128" y2="65" stroke="#171717" />
                    {/* Nodes */}
                    <circle cx="20" cy="25" r="7" />
                    <circle cx="20" cy="60" r="7" />
                    <circle cx="20" cy="95" r="7" />
                    <circle cx="75" cy="45" r="7" />
                    <circle cx="75" cy="85" r="7" />
                    <circle cx="128" cy="65" r="9" fill="#0A0A0A" />
                  </g>
                  <text x="625" y="195" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#525252" textAnchor="middle">
                    03. AIGP PROBING
                  </text>

                  {/* Connector 3 -> 4 */}
                  <path d="M695 130 L740 130" stroke="#171717" strokeWidth="1.2" strokeDasharray="3 3" />

                  {/* Block 4: Final Calibrated Output Plane */}
                  <g transform="translate(745, 72)" stroke="#171717" strokeWidth="1.3" fill="#FFFFFF">
                    <polygon points="0,25 65,0 65,92 0,117" />
                    <text x="32" y="56" fontSize="11" fontFamily="JetBrains Mono, monospace" fontWeight="bold" fill="#0A0A0A" stroke="none" textAnchor="middle">
                      CI
                    </text>
                    <text x="32" y="74" fontSize="9" fontFamily="JetBrains Mono, monospace" fill="#525252" stroke="none" textAnchor="middle">
                      [0.91]
                    </text>
                  </g>
                  <text x="778" y="212" fontSize="10" fontFamily="JetBrains Mono, monospace" fill="#525252" textAnchor="middle">
                    04. SCORECARD
                  </text>
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities Blueprint Grid */}
      <section id="capabilities" className="py-12 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-neutral-200 pb-5">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">
                System Capabilities
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-neutral-950 mt-1">
                Engineered for Epistemic Rigor
              </h2>
            </div>
            <p className="text-xs sm:text-sm text-neutral-600 max-w-md">
              Every score is backed by verbatim transcript quotes, acoustic telemetry, and mathematical uncertainty bands.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 border-t border-l border-neutral-200 bg-white">
            {[
              {
                idx: '01',
                icon: <Cpu className="w-4 h-4 text-neutral-900" />,
                title: 'Active Information-Gain Probing',
                desc: 'Computes Shannon differential entropy H(θ) across rubric dimensions and fires surgical follow-ups where uncertainty is highest.',
                tag: 'BAYESIAN ENTROPY'
              },
              {
                idx: '02',
                icon: <ShieldAlert className="w-4 h-4 text-neutral-900" />,
                title: 'Adversarial Teleprompter Guard',
                desc: 'Detects 2.8s+ silent generation delays followed by monotone 165+ WPM reading bursts and fires mid-sentence constraint traps.',
                tag: 'ANTI-CHEAT'
              },
              {
                idx: '03',
                icon: <Activity className="w-4 h-4 text-neutral-900" />,
                title: 'Multimodal Replay Scrub Bar',
                desc: 'Interactive video + audio timeline plotting live eye-contact vectors, WPM curves, and orange AIGP probe milestones.',
                tag: 'DIAGNOSTICS'
              },
              {
                idx: '04',
                icon: <Radar className="w-4 h-4 text-neutral-900" />,
                title: 'JD-to-Rubric & Competency Radar',
                desc: 'Synthesizes bespoke verbal + C++20 coding suites from any raw Job Description and overlays target vs. actual polygons.',
                tag: 'RECRUITER'
              },
              {
                idx: '05',
                icon: <Terminal className="w-4 h-4 text-neutral-900" />,
                title: 'Sandboxed Live C++20 IDE',
                desc: 'Compiles and executes candidate C++ debugging and algorithmic solutions against automated stdin/stdout unit tests.',
                tag: 'GCC EXECUTION'
              },
              {
                idx: '06',
                icon: <Volume2 className="w-4 h-4 text-neutral-900" />,
                title: '3D WebGL TalkingHead & Dual-ASR',
                desc: '60 FPS browser-rendered female interviewer synced to WebAudio visemes with 1s auto-speak and Groq + Whisper dual-transcript cleanup.',
                tag: 'ZERO-COST 3D'
              },
            ].map((item) => (
              <div key={item.idx} className="p-6 border-r border-b border-neutral-200 flex flex-col justify-between space-y-5 hover:bg-neutral-50/80 transition-colors">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-neutral-400">{item.idx}</span>
                    <span className="font-mono text-[10px] px-2 py-0.5 border border-neutral-200 bg-neutral-50 text-neutral-600">
                      {item.tag}
                    </span>
                  </div>
                  <div className="flex items-center gap-2.5">
                    {item.icon}
                    <h3 className="text-sm font-semibold text-neutral-950">{item.title}</h3>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Instant 1-Click Portals */}
      <section id="portals" className="py-12 px-4 sm:px-6 lg:px-8 pb-20">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="border-b border-neutral-200 pb-4 flex items-center justify-between">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-widest text-neutral-500">
                Workspace Gateway
              </span>
              <h2 className="font-display text-2xl font-medium text-neutral-950 mt-1">
                Select Role Portal
              </h2>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <button
              onClick={() => handleLaunchRole('candidate', 'tech')}
              disabled={isLoading}
              className="prism-card prism-card-hover p-5 text-left flex flex-col justify-between space-y-6 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Code2 className="w-4 h-4 text-neutral-950" />
                  <span className="font-mono text-[10px] text-neutral-500">CANDIDATE</span>
                </div>
                <h3 className="text-sm font-semibold text-neutral-950">Software Engineering</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Distributed systems, live C++20 debugging, and adaptive AIGP probing.
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono font-medium text-neutral-950 pt-3 border-t border-neutral-100">
                <span>LAUNCH_TECH</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              onClick={() => handleLaunchRole('candidate', 'sales')}
              disabled={isLoading}
              className="prism-card prism-card-hover p-5 text-left flex flex-col justify-between space-y-6 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <TrendingUp className="w-4 h-4 text-neutral-950" />
                  <span className="font-mono text-[10px] text-neutral-500">CANDIDATE</span>
                </div>
                <h3 className="text-sm font-semibold text-neutral-950">Enterprise Sales</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Discovery, ROI framing, price objection handling & stakeholder closing.
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono font-medium text-neutral-950 pt-3 border-t border-neutral-100">
                <span>LAUNCH_SALES</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              onClick={() => handleLaunchRole('recruiter', 'tech')}
              disabled={isLoading}
              className="p-5 text-left flex flex-col justify-between space-y-6 group bg-neutral-950 text-white border border-neutral-950 hover:bg-neutral-900 transition-colors rounded-xs"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <Briefcase className="w-4 h-4 text-white" />
                  <span className="font-mono text-[10px] text-neutral-400">RECRUITER</span>
                </div>
                <h3 className="text-sm font-semibold text-white">Interviewer Studio</h3>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  JD-to-Rubric synthesis, invite links, competency radar & scorecards.
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono font-medium text-white pt-3 border-t border-neutral-800">
                <span>OPEN_STUDIO</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            <button
              onClick={() => handleLaunchRole('reviewer', 'tech')}
              disabled={isLoading}
              className="prism-card prism-card-hover p-5 text-left flex flex-col justify-between space-y-6 group"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <GraduationCap className="w-4 h-4 text-neutral-950" />
                  <span className="font-mono text-[10px] text-neutral-500">AUDITOR</span>
                </div>
                <h3 className="text-sm font-semibold text-neutral-950">Human Review Queue</h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Inspect contested scores (D9), teleprompter flags & ICC audits.
                </p>
              </div>
              <div className="flex items-center justify-between text-xs font-mono font-medium text-neutral-950 pt-3 border-t border-neutral-100">
                <span>OPEN_QUEUE</span>
                <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>

          {/* Collapsible Credential Sign-In */}
          <div className="max-w-md mx-auto pt-2">
            <button
              type="button"
              onClick={() => setShowCustomLogin(!showCustomLogin)}
              className="w-full py-2 text-xs font-mono text-neutral-500 hover:text-neutral-950 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{showCustomLogin ? 'HIDE CREDENTIAL SIGN-IN' : 'SIGN IN WITH CREDENTIALS'}</span>
            </button>

            {showCustomLogin && (
              <form onSubmit={handleCustomSubmit} className="mt-3 prism-card p-6 space-y-3.5">
                <div className="grid grid-cols-2 border border-neutral-200 bg-neutral-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setActiveLoginRole('candidate')}
                    className={`py-1.5 text-xs font-medium transition-all ${
                      activeLoginRole === 'candidate' ? 'bg-white text-neutral-950 shadow-2xs' : 'text-neutral-600'
                    }`}
                  >
                    Candidate
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLoginRole('recruiter')}
                    className={`py-1.5 text-xs font-medium transition-all ${
                      activeLoginRole === 'recruiter' ? 'bg-white text-neutral-950 shadow-2xs' : 'text-neutral-600'
                    }`}
                  >
                    Recruiter
                  </button>
                </div>

                {authError && (
                  <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2">
                    {authError}
                  </p>
                )}

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-3 py-2 border border-neutral-300 text-xs focus:border-neutral-950 focus:outline-none bg-white"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3 py-2 border border-neutral-300 text-xs focus:border-neutral-950 focus:outline-none bg-white"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 bg-neutral-950 hover:bg-neutral-800 text-white text-xs font-medium transition-colors flex items-center justify-center gap-2"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Sign In</span>
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};

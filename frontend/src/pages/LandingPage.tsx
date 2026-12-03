import React, { useState } from 'react';
import {
  Sparkles,
  ArrowRight,
  Video,
  Mic,
  ShieldCheck,
  ShieldAlert,
  Play,
  CheckCircle2,
  Code2,
  TrendingUp,
  Radar,
  KeyRound,
  Link2,
  Eye,
  Volume2,
  MessageSquare,
  MoreHorizontal,
  PhoneOff,
  Calendar,
  Search,
  Bell,
  ChevronDown,
  Lock,
  GraduationCap,
  Briefcase,
  Activity,
  Cpu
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
  const [activeMockTab, setActiveMockTab] = useState<'questions' | 'timeline' | 'clips'>('questions');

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
    <div className="min-h-screen flex flex-col font-sans text-slate-900 overflow-x-hidden">
      {/* Floating Glassmorphic Launch Header */}
      <header className="sticky top-0 z-40 glass-nav">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <Sparkles className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg tracking-tight text-slate-900">PRISM</span>
              <span className="hidden sm:inline-flex text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200/70">
                v2.0
              </span>
            </div>
          </div>

          <nav className="hidden md:flex items-center gap-1 bg-slate-100/80 p-1 rounded-full border border-slate-200/70">
            <a href="#showcase" className="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-white transition-all">
              Live Workspace
            </a>
            <a href="#capabilities" className="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-white transition-all">
              Capabilities
            </a>
            <a href="#portals" className="px-4 py-1.5 rounded-full text-xs font-semibold text-slate-700 hover:text-indigo-600 hover:bg-white transition-all">
              Launch Portals
            </a>
          </nav>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => {
                setShowCustomLogin(true);
                document.getElementById('portals')?.scrollIntoView({ behavior: 'smooth' });
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            >
              Sign In
            </button>
            <button
              onClick={() => handleLaunchRole('candidate', 'tech')}
              disabled={isLoading}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-xs font-semibold shadow-sm shadow-indigo-500/25 transition-all flex items-center gap-1.5"
            >
              <span>Launch App</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="pt-12 pb-16 sm:pt-16 sm:pb-20 px-4 sm:px-6 lg:px-8 relative">
        <div className="max-w-5xl mx-auto text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 border border-indigo-200/80 shadow-xs text-xs font-semibold text-indigo-700">
            <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
            <span>Epistemic AIGP Probing • Real-Time Teleprompter Guard • Multimodal Replay</span>
          </div>

          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
            Technical & Sales Interviews,{' '}
            <span className="bg-gradient-to-r from-indigo-600 via-violet-600 to-blue-600 bg-clip-text text-transparent">
              Calibrated by Multimodal AI.
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed">
            Conduct live spoken interviews with real-time eye-contact telemetry, sandboxed C++ execution,
            adversarial anti-cheat detection, and evidence-grounded competency scorecards.
          </p>

          {/* Primary CTAs */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              onClick={() => handleLaunchRole('candidate', 'tech')}
              disabled={isLoading}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-700 hover:to-violet-700 text-white text-sm font-semibold shadow-lg shadow-indigo-500/25 transition-all flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Candidate Interview</span>
            </button>
            <button
              onClick={() => handleLaunchRole('recruiter', 'tech')}
              disabled={isLoading}
              className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-200/90 text-sm font-semibold shadow-xs transition-all flex items-center justify-center gap-2"
            >
              <Briefcase className="w-4 h-4 text-indigo-600" />
              <span>Open Recruiter Studio</span>
            </button>
          </div>

          {/* Invite Code Quick-Launch Bar */}
          <form
            onSubmit={handleInviteSubmit}
            className="max-w-lg mx-auto mt-4 flex items-center gap-2 bg-white/95 p-1.5 rounded-2xl border border-slate-200/90 shadow-sm"
          >
            <div className="pl-3 text-indigo-500">
              <Link2 className="w-4 h-4" />
            </div>
            <input
              type="text"
              value={inviteCodeInput}
              onChange={(e) => setInviteCodeInput(e.target.value)}
              placeholder="Have an invite code? (e.g. TECH-4821)"
              className="flex-1 bg-transparent text-xs sm:text-sm font-medium text-slate-800 placeholder-slate-400 focus:outline-none px-2 py-2"
            />
            <button
              type="submit"
              disabled={!inviteCodeInput.trim() || isLoading}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-indigo-600 disabled:opacity-40 text-white text-xs font-semibold transition-colors"
            >
              Join Session
            </button>
          </form>
        </div>

        {/* Product Showcase Mockup — Modeled directly on the Hirebyte UI Reference */}
        <div id="showcase" className="max-w-6xl mx-auto mt-14">
          <div className="rounded-3xl bg-white/95 border border-slate-200/90 shadow-2xl shadow-indigo-950/10 overflow-hidden backdrop-blur-sm">
            {/* Mockup Top Bar */}
            <div className="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between gap-4 bg-white">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 flex items-center justify-center text-white">
                  <Sparkles className="w-3.5 h-3.5" />
                </div>
                <span className="font-bold text-sm tracking-tight text-slate-900">PRISM</span>
              </div>

              <div className="hidden lg:flex items-center gap-5 text-xs font-medium text-slate-500">
                <span className="text-indigo-600 font-semibold">Overview</span>
                <span className="flex items-center gap-1">Interview Studio <ChevronDown className="w-3 h-3" /></span>
                <span>Candidates</span>
                <span>Replay Timeline</span>
                <span>Reports</span>
              </div>

              <div className="flex items-center gap-2.5">
                <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-400 w-44">
                  <Search className="w-3.5 h-3.5" />
                  <span>Search sessions...</span>
                </div>
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-slate-50 border border-slate-200/80 text-xs font-semibold text-slate-700">
                  <Bell className="w-3.5 h-3.5 text-indigo-500" />
                  <span>99+</span>
                </div>
              </div>
            </div>

            {/* Mockup Interview Header */}
            <div className="px-6 py-4 flex flex-wrap items-center justify-between gap-4 border-b border-slate-100/80">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-xl border border-slate-200 bg-white flex items-center justify-center text-slate-600">
                  <ArrowRight className="w-4 h-4 rotate-180" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-tight">
                    Hiring — Senior Distributed Systems Engineer
                  </h3>
                  <p className="text-xs text-slate-500">
                    Multimodal assessment with AIGP epistemic probing & live C++ diagnostics.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <span className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full border-2 border-slate-500" />
                  Stop Recording
                </span>
                <span className="px-3.5 py-2 rounded-xl bg-rose-500 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm shadow-rose-500/25">
                  <Video className="w-3.5 h-3.5" />
                  Live Recording
                </span>
              </div>
            </div>

            {/* Mockup Body: 8/4 Split */}
            <div className="p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 bg-[#F8FAFC]/60">
              {/* Left 8 Cols: Video Stage + Key Meeting Notes */}
              <div className="lg:col-span-8 space-y-5">
                {/* Video Stage */}
                <div className="relative rounded-2xl overflow-hidden bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 aspect-[16/9] shadow-md flex items-center justify-center">
                  {/* Subtle ambient studio lighting */}
                  <div className="absolute inset-0 bg-[radial-gradient(circle_at_35%_30%,rgba(99,102,241,0.22),transparent_60%)]" />

                  {/* Top-left frosted name pill */}
                  <div className="absolute top-3.5 left-3.5 px-3 py-1.5 rounded-full bg-slate-900/45 backdrop-blur-md border border-white/15 flex items-center gap-2 text-white text-xs font-medium">
                    <span className="w-5 h-5 rounded-full bg-indigo-500 flex items-center justify-center text-[10px] font-bold">
                      AC
                    </span>
                    <span>Alex Chen (Candidate)</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  </div>

                  {/* Center Candidate/Gaze Visual */}
                  <div className="text-center space-y-2 z-10 px-6">
                    <div className="w-20 h-20 rounded-full bg-gradient-to-br from-indigo-500/30 to-violet-500/30 border border-white/20 flex items-center justify-center mx-auto backdrop-blur-md">
                      <Eye className="w-8 h-8 text-indigo-200" />
                    </div>
                    <p className="text-white/90 text-sm font-semibold">Live Webcam & Gaze Vector Active (92% Eye Contact)</p>
                    <p className="text-indigo-200/75 text-xs">Teleprompter Guard: Natural Cognitive Cadence Verified</p>
                  </div>

                  {/* Top-right PiP AI Interviewer Card */}
                  <div className="absolute top-3.5 right-3.5 w-36 sm:w-44 aspect-video rounded-xl overflow-hidden border-2 border-white/80 shadow-xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 flex flex-col justify-between p-2.5">
                    <div className="flex justify-end">
                      <div className="w-6 h-6 rounded-full bg-white/90 flex items-center justify-center text-indigo-600 shadow-xs">
                        <Volume2 className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <div className="px-2 py-0.5 rounded-full bg-slate-900/55 backdrop-blur-md text-white text-[10px] font-medium flex items-center gap-1.5 w-fit">
                      <span className="w-3.5 h-3.5 rounded-full bg-violet-400 flex items-center justify-center text-[8px] font-bold">AI</span>
                      <span>PRISM Voice</span>
                    </div>
                  </div>

                  {/* Bottom Floating Control Bar */}
                  <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2.5 px-3 py-2 rounded-full bg-slate-900/50 backdrop-blur-md border border-white/15">
                    <span className="w-9 h-9 rounded-full bg-white text-slate-800 flex items-center justify-center shadow-xs">
                      <Mic className="w-4 h-4" />
                    </span>
                    <span className="w-9 h-9 rounded-full bg-white text-slate-800 flex items-center justify-center shadow-xs">
                      <Video className="w-4 h-4" />
                    </span>
                    <span className="w-9 h-9 rounded-full bg-white text-slate-800 flex items-center justify-center shadow-xs">
                      <MessageSquare className="w-4 h-4" />
                    </span>
                    <span className="w-9 h-9 rounded-full bg-slate-800/80 text-white flex items-center justify-center">
                      <MoreHorizontal className="w-4 h-4" />
                    </span>
                    <span className="px-4 h-9 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-sm">
                      <PhoneOff className="w-4 h-4" />
                    </span>
                  </div>
                </div>

                {/* Key Meeting Notes & AI Summary Card */}
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3.5 shadow-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-slate-900">
                      Key Session Notes — Distributed Systems & C++
                    </h4>
                    <MoreHorizontal className="w-4 h-4 text-slate-400" />
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      Live Session
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                      <Search className="w-3.5 h-3.5 text-slate-500" />
                      AIGP Epistemic Mode
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-medium">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                      Teleprompter Risk: 11%
                    </span>
                  </div>

                  <div className="prism-ai-surface rounded-xl p-4 space-y-1.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-700">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI Summary & Epistemic Probe Insight</span>
                    </div>
                    <p className="text-xs text-slate-700 leading-relaxed">
                      Candidate articulated Redis SETNX idempotency keys and jittered TTLs to prevent cache stampedes.
                      AIGP triggered a dynamic constraint probe on 16MB memory caps; candidate responded in 1.1s with a zero-allocation ring buffer design.
                    </p>
                  </div>
                </div>
              </div>

              {/* Right 4 Cols: Question List / Timeline / Highlight Clips */}
              <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-col gap-3.5 shadow-xs">
                <div className="grid grid-cols-3 gap-1 bg-slate-100/80 p-1 rounded-xl text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setActiveMockTab('questions')}
                    className={`py-1.5 rounded-lg transition-all ${activeMockTab === 'questions' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    Question List
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMockTab('timeline')}
                    className={`py-1.5 rounded-lg transition-all ${activeMockTab === 'timeline' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    Timeline
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveMockTab('clips')}
                    className={`py-1.5 rounded-lg transition-all ${activeMockTab === 'clips' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500'}`}
                  >
                    Highlights
                  </button>
                </div>

                <div className="space-y-3">
                  {[
                    {
                      num: '01',
                      q: 'How would you prevent cache stampedes under 50k RPS?',
                      a: 'Implemented singleflight Redis mutex leases, probabilistic XFetch early refresh, and TTL jitter.',
                      done: true,
                    },
                    {
                      num: '02',
                      q: 'Fix the C++ iterator invalidation bug in the order queue.',
                      a: 'Replaced unsafe forward erase loop with erase-remove idiom and O(N) single-pass vector.',
                      done: true,
                    },
                    {
                      num: '03',
                      q: 'How do you guarantee idempotency during retry storms?',
                      a: 'Propagating client-side idempotency tokens with atomic DB deduplication.',
                      done: false,
                      active: true,
                    },
                    {
                      num: '04',
                      q: 'Optimize the LeetCode C++ sliding window to O(1) space.',
                      a: '',
                      done: false,
                    },
                  ].map((item) => (
                    <div
                      key={item.num}
                      className={`p-3.5 rounded-xl border transition-all ${
                        item.active
                          ? 'bg-indigo-50/40 border-indigo-300 shadow-xs'
                          : 'bg-white border-slate-200/80'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="w-7 h-7 rounded-lg bg-gradient-to-br from-indigo-500 to-violet-500 text-white text-xs font-bold flex items-center justify-center shadow-xs">
                          {item.num}
                        </span>
                        {item.done && (
                          <span className="w-5 h-5 rounded-full bg-emerald-500 text-white flex items-center justify-center">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          </span>
                        )}
                      </div>
                      <h5 className="text-xs font-bold text-slate-900 leading-snug">{item.q}</h5>
                      {item.a && (
                        <p className="text-[11px] text-slate-500 mt-1.5 leading-relaxed line-clamp-2">
                          {item.a}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Bento Grid */}
      <section id="capabilities" className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Research-Grade Architecture
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
              Built for Zero-Fluff Technical & Sales Evaluation
            </h2>
            <p className="text-sm text-slate-600">
              Every score is backed by verbatim transcript quotes, acoustic telemetry, and mathematical uncertainty bounds.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: <Cpu className="w-5 h-5 text-indigo-600" />,
                title: 'Active Information-Gain Probing (AIGP)',
                desc: 'Computes Shannon entropy across rubric dimensions in real time and targets follow-ups where model uncertainty is highest.',
                badge: 'Bayesian Entropy'
              },
              {
                icon: <ShieldAlert className="w-5 h-5 text-rose-600" />,
                title: 'Adversarial Teleprompter Guard',
                desc: 'Detects 2.5–4.5s LLM generation latency bursts + monotone 175+ WPM reading cadences and fires mid-sentence constraint traps.',
                badge: 'Anti-Cheat'
              },
              {
                icon: <Activity className="w-5 h-5 text-indigo-600" />,
                title: 'Multimodal Replay Scrub Bar',
                desc: 'Interactive timeline plotting live eye-contact vectors, WPM curves, and orange AIGP probe milestones for instant inspection.',
                badge: 'Video + Audio'
              },
              {
                icon: <Radar className="w-5 h-5 text-violet-600" />,
                title: 'JD-to-Rubric & Competency Radar',
                desc: 'Paste any Job Description to synthesize bespoke verbal + C++ coding stages and overlay candidate actuals against target polygons.',
                badge: 'Recruiter Studio'
              },
              {
                icon: <Code2 className="w-5 h-5 text-emerald-600" />,
                title: 'Live Sandboxed C++20 IDE',
                desc: 'Candidates debug real memory/concurrency defects and solve algorithmic challenges with automated unit test execution.',
                badge: 'GCC Execution'
              },
              {
                icon: <Volume2 className="w-5 h-5 text-indigo-600" />,
                title: 'Dual-Voice AI Coach & Exemplars',
                desc: 'Compare spoken answers side-by-side against model exemplars with neural TTS playback and personalized pacing drills.',
                badge: 'Speech Coaching'
              },
            ].map((feat) => (
              <div key={feat.title} className="prism-card prism-card-hover p-6 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                    {feat.icon}
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600">
                    {feat.badge}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{feat.title}</h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{feat.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Instant Role Gateway Section */}
      <section id="portals" className="py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
              Instant 1-Click Access
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              Choose Your Workspace Portal
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Candidate Tech */}
            <button
              onClick={() => handleLaunchRole('candidate', 'tech')}
              disabled={isLoading}
              className="prism-card prism-card-hover p-6 text-left flex flex-col justify-between space-y-6 group"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-500 text-white flex items-center justify-center shadow-sm">
                  <Code2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Candidate</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">Software Engineering</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Distributed systems, live C++ debugging, and AIGP adaptive probing.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-indigo-600 pt-2 border-t border-slate-100">
                <span>Launch Tech Practice</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* Candidate Sales */}
            <button
              onClick={() => handleLaunchRole('candidate', 'sales')}
              disabled={isLoading}
              className="prism-card prism-card-hover p-6 text-left flex flex-col justify-between space-y-6 group"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-500 text-white flex items-center justify-center shadow-sm">
                  <TrendingUp className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Candidate</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">Enterprise Sales</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Discovery, ROI framing, price objection handling & executive closing.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-blue-600 pt-2 border-t border-slate-100">
                <span>Launch Sales Practice</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* Recruiter Studio */}
            <button
              onClick={() => handleLaunchRole('recruiter', 'tech')}
              disabled={isLoading}
              className="prism-card prism-card-hover p-6 text-left flex flex-col justify-between space-y-6 group bg-gradient-to-b from-white to-indigo-50/40"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-sm">
                  <Briefcase className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">Recruiter</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">Interviewer Studio</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    JD-to-Rubric generator, invite links, competency radar & scorecards.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-900 pt-2 border-t border-slate-100">
                <span>Open Recruiter Studio</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>

            {/* Reviewer Queue */}
            <button
              onClick={() => handleLaunchRole('reviewer', 'tech')}
              disabled={isLoading}
              className="prism-card prism-card-hover p-6 text-left flex flex-col justify-between space-y-6 group"
            >
              <div className="space-y-3">
                <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Auditor</span>
                  <h3 className="text-base font-bold text-slate-900 mt-0.5">Human Review Queue</h3>
                  <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                    Inspect contested moments, teleprompter flags & calibration audits.
                  </p>
                </div>
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-emerald-700 pt-2 border-t border-slate-100">
                <span>Open Review Queue</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </div>
            </button>
          </div>

          {/* Collapsible Custom Sign-In */}
          <div className="max-w-md mx-auto pt-4">
            <button
              type="button"
              onClick={() => setShowCustomLogin(!showCustomLogin)}
              className="w-full py-2.5 text-xs font-semibold text-slate-500 hover:text-indigo-600 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{showCustomLogin ? 'Hide Credential Sign-In' : 'Sign in with existing account credentials'}</span>
            </button>

            {showCustomLogin && (
              <form onSubmit={handleCustomSubmit} className="mt-3 prism-card p-6 space-y-4">
                <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setActiveLoginRole('candidate')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeLoginRole === 'candidate' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Candidate
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveLoginRole('recruiter')}
                    className={`flex-1 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                      activeLoginRole === 'recruiter' ? 'bg-white text-indigo-600 shadow-xs' : 'text-slate-600'
                    }`}
                  >
                    Recruiter
                  </button>
                </div>

                {authError && (
                  <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 font-medium">
                    {authError}
                  </p>
                )}

                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none"
                />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:border-indigo-500 focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-2"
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

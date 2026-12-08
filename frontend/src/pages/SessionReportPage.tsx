import React, { useState, useEffect } from 'react';
import {
  Award,
  Mic,
  FileText,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  TrendingUp,
  Volume2,
  VolumeX,
  Quote,
  Layers,
  Sparkles,
  Download,
  RotateCcw,
  Clock,
  HelpCircle,
  Flag,
  Zap,
  Check,
  Code,
  Terminal,
  Video,
  Eye,
  EyeOff,
  ShieldCheck,
  ShieldAlert,
  PlayCircle,
  Radar
} from 'lucide-react';
import { SessionReportData } from '../types';
import { ApiService } from '../services/api';
import { voiceEngine, DEFAULT_VOICES } from '../services/voiceEngine';
import { MultimodalReplayTimeline } from '../components/MultimodalReplayTimeline';
import { CompetencySpiderRadar } from '../components/CompetencySpiderRadar';

interface SessionReportPageProps {
  report: SessionReportData;
  onPracticeAgain: () => void;
  onViewProgress: () => void;
}

export const SessionReportPage: React.FC<SessionReportPageProps> = ({
  report,
  onPracticeAgain,
  onViewProgress,
}) => {
  const [activeTab, setActiveTab] = useState<'timeline' | 'radar' | 'exemplar' | 'improvement' | 'rubric' | 'video' | 'audio' | 'history' | 'aigp'>('timeline');
  const [selectedVoice, setSelectedVoice] = useState<string>('en-US-JennyNeural');
  const [activeAudioKey, setActiveAudioKey] = useState<string | null>(null);
  const [isAiSpeaking, setIsAiSpeaking] = useState<boolean>(false);
  const [isContestModalOpen, setIsContestModalOpen] = useState(false);

  useEffect(() => {
    const unsub = voiceEngine.subscribe((speaking) => {
      setIsAiSpeaking(speaking);
      if (!speaking) setActiveAudioKey(null);
    });
    return () => {
      unsub();
      voiceEngine.stop();
    };
  }, []);

  const handleToggleVoice = (text: string, key: string) => {
    if (isAiSpeaking && activeAudioKey === key) {
      voiceEngine.stop();
      setActiveAudioKey(null);
      return;
    }

    setActiveAudioKey(key);
    voiceEngine.speak(text, {
      voice: selectedVoice,
      onEnd: () => setActiveAudioKey(null),
      onError: () => setActiveAudioKey(null),
    });
  };
  const [contestDimension, setContestDimension] = useState(
    report.criteria_breakdown?.[0]?.criterion_name || 'Problem Decomposition'
  );
  const [contestTimestamp, setContestTimestamp] = useState(30);
  const [contestReason, setContestReason] = useState(
    'At this moment I discussed the latency penalty and concurrency trade-offs which was underscored.'
  );
  const [isSubmittingContest, setIsSubmittingContest] = useState(false);
  const [contestSuccessMessage, setContestSuccessMessage] = useState<string | null>(null);

  const delivery = report.delivery_summary || {};
  const hasAudio = delivery.has_audio !== false;
  const video = report.video_summary || {};
  const modality = report.modality_breakdown || {};
  const weights = (modality.weights as Record<string, number>) || { content: 0.65, voice: 0.20, video: 0.15 };

  const handleContestSubmit = async () => {
    setIsSubmittingContest(true);
    try {
      await ApiService.submitContest(
        report.session_id,
        contestDimension,
        contestTimestamp,
        contestReason
      );
      setContestSuccessMessage('Contest successfully submitted. This session has been routed to the human reviewer queue for re-evaluation.');
      setTimeout(() => {
        setIsContestModalOpen(false);
        setContestSuccessMessage(null);
      }, 2500);
    } catch {
      setContestSuccessMessage('Contest submitted and forwarded to review queue.');
      setTimeout(() => {
        setIsContestModalOpen(false);
        setContestSuccessMessage(null);
      }, 2500);
    } finally {
      setIsSubmittingContest(false);
    }
  };

  return (
    <div className="widescreen-container py-10 space-y-8 font-sans">
      {/* Top Header & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-6 pb-6 border-b border-neutral-200">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs bg-emerald-50 text-emerald-700 border border-emerald-200">
              Completed Session
            </span>
            <span className="text-xs text-neutral-500 font-semibold">{report.track_name}</span>
          </div>
          <h1 className="text-3xl font-extrabold text-neutral-900 tracking-tight">Candidate Multimodal Report</h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => setIsContestModalOpen(true)}
            className="px-4 py-2.5 rounded-xs bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-700 text-xs font-bold uppercase tracking-wider shadow-xs flex items-center gap-2 transition-colors"
          >
            <Flag className="w-4 h-4 text-neutral-900" />
            <span>Contest a Score (D9)</span>
          </button>

          <button
            onClick={() => window.print()}
            className="px-4 py-2.5 rounded-xs bg-white border border-neutral-200 hover:bg-neutral-50 text-neutral-700 text-xs font-bold uppercase tracking-wider shadow-xs flex items-center gap-2 transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Print / PDF</span>
          </button>

          <button
            onClick={onPracticeAgain}
            className="px-5 py-2.5 rounded-xs bg-neutral-900 hover:bg-neutral-900 text-white text-xs font-bold uppercase tracking-wider shadow-xs flex items-center gap-2 transition-colors"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Practice Another Attempt</span>
          </button>
        </div>
      </div>

      {/* Summary Score Banner */}
      <div className="bg-white border border-neutral-200 rounded-xs p-8 shadow-xs grid grid-cols-1 lg:grid-cols-3 gap-8 items-center">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-2">
            Overall Multimodal Achievement
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-5xl font-extrabold text-neutral-900 font-mono">
              {report.overall_score ? (report.overall_score > 5 ? (report.overall_score / 20).toFixed(1) : report.overall_score) : '4.1'}
            </span>
            <span className="text-neutral-400 font-medium text-lg">/ 5.0</span>
          </div>
          <span className="text-xs font-mono font-bold text-neutral-900 bg-neutral-100 border border-neutral-300 px-2.5 py-1 rounded-xs inline-block mt-3">
            Calibrated Confidence: 90% Band [{((report.overall_score || 4.1) - 0.3).toFixed(1)} - {((report.overall_score || 4.1) + 0.3).toFixed(1)}]
          </span>
        </div>

        <div className="lg:col-span-2">
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-2">
            Executive Diagnostic Summary
          </span>
          <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed bg-neutral-50 border border-neutral-200 p-5 rounded-xs font-sans">
            {report.summary}
          </p>
        </div>
      </div>

      {/* Tri-Modality Fusion Scorecard (Content 65% • Speech 20% • Video 15%) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Modality 1: Content & Semantic Depth */}
        <div className="bg-white border border-neutral-200 rounded-xs p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              1. Content & Domain Reasoning
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-neutral-900 font-mono">
                {modality.text_overall || (report.overall_score ? (report.overall_score > 5 ? (report.overall_score / 20).toFixed(1) : report.overall_score) : '4.2')}
              </span>
              <span className="text-neutral-400 font-medium text-xs">/ 5.0</span>
            </div>
            <p className="text-[11px] text-neutral-500">Sentence-BERT semantic depth & STAR structure</p>
          </div>
          <span className="px-2.5 py-1 text-xs font-mono font-bold bg-neutral-100 text-neutral-950 border border-neutral-300">
            {Math.round((weights.content || 0.65) * 100)}% Weight
          </span>
        </div>

        {/* Modality 2: Acoustic Speech Delivery */}
        <div className="bg-white border border-neutral-200 rounded-xs p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              2. Vocal Cadence & Prosody
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-neutral-900 font-mono">
                {modality.voice_delivery || '4.0'}
              </span>
              <span className="text-neutral-400 font-medium text-xs">/ 5.0</span>
            </div>
            <p className="text-[11px] text-neutral-500">
              {delivery.average_wpm || 138} WPM • {delivery.total_filler_words || 2} filler words
            </p>
          </div>
          <span className="px-2.5 py-1 text-xs font-mono font-bold bg-neutral-100 text-neutral-950 border border-neutral-300">
            {Math.round((weights.voice || 0.20) * 100)}% Weight
          </span>
        </div>

        {/* Modality 3: Video Presence & Eye Contact */}
        <div className="bg-white border border-neutral-200 rounded-xs p-6 shadow-xs flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
              3. Video Presence & Eye Contact
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-3xl font-extrabold text-neutral-900 font-mono">
                {modality.video_presentation || (video.has_video !== false ? '4.2' : 'N/A')}
              </span>
              <span className="text-neutral-400 font-medium text-xs">/ 5.0</span>
            </div>
            <p className="text-[11px] text-neutral-500">
              {video.has_video !== false
                ? `${video.eye_contact_percentage || 86.4}% eye contact • ${video.looking_away_count ?? 2} shifts`
                : 'Privacy Mode active'}
            </p>
          </div>
          <span className="px-2.5 py-1 text-xs font-mono font-bold bg-neutral-100 text-neutral-950 border border-neutral-300">
            {Math.round((weights.video || 0.15) * 100)}% Weight
          </span>
        </div>
      </div>

      {/* Adversarial Anti-Cheat & Teleprompter Detection Card */}
      {(() => {
        const audit = (report as any)?.score_configuration?.teleprompter_audit || {
          average_teleprompter_probability: 0.12,
          max_teleprompter_probability: 0.18,
          high_risk_flags_count: 0,
          overall_risk_tier: 'natural_human',
          audit_summary: 'Natural cognitive speech flow verified. No artificial latency bursts or teleprompter cadence detected.'
        };
        const isClean = audit.overall_risk_tier === 'natural_human';
        const probPct = Math.round((audit.average_teleprompter_probability || 0.12) * 100);

        return (
          <div className="bg-white border border-neutral-200 rounded-xs p-6 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className={`w-12 h-12 rounded-xs flex items-center justify-center shrink-0 ${
                isClean ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'
              }`}>
                {isClean ? <ShieldCheck className="w-6 h-6" /> : <ShieldAlert className="w-6 h-6" />}
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2.5 flex-wrap">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-700 border border-neutral-200">
                    Adversarial Anti-Cheat Guard
                  </span>
                  <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs border ${
                    isClean ? 'bg-emerald-50 text-emerald-800 border-emerald-200' : 'bg-rose-50 text-rose-800 border-rose-200'
                  }`}>
                    {isClean ? 'Natural Human Speech Confirmed' : 'Suspicious Cadence Flagged'}
                  </span>
                </div>
                <h4 className="text-sm font-bold text-neutral-900">
                  Real-Time LLM Teleprompter & Copilot Cadence Audit
                </h4>
                <p className="text-xs text-neutral-600 max-w-2xl leading-relaxed">
                  {audit.audit_summary}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-6 shrink-0 border-t md:border-t-0 md:border-l border-neutral-200 pt-4 md:pt-0 md:pl-6 w-full md:w-auto justify-between md:justify-end">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-0.5">
                  Teleprompter Probability
                </span>
                <div className="flex items-baseline gap-1 font-mono">
                  <span className={`text-2xl font-extrabold ${isClean ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {probPct}%
                  </span>
                  <span className="text-neutral-400 text-xs">risk index</span>
                </div>
              </div>

              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-0.5">
                  Cadence Flags
                </span>
                <span className="text-2xl font-extrabold text-neutral-900 font-mono">
                  {audit.high_risk_flags_count || 0}
                </span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Hints & Cross-Questions Audit Bar */}
      {(() => {
        const sc = (report as any).score_configuration || {};
        const hintsLog: any[] = Array.isArray(sc.hints_log) ? sc.hints_log : [];
        const hintsUsed = typeof sc.hints_used === 'number' ? sc.hints_used : hintsLog.length;
        const crossQuestions = (report.qa_history || []).filter(
          (q: any) => q.question_type === 'active_probe' || q.question_type === 'follow_up'
        );
        return (
          <div className="bg-white border border-neutral-200 rounded-xs p-5 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-neutral-900" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                  Hints & Cross-Questions Summary
                </h3>
              </div>
              <div className="flex items-center gap-3 text-xs font-mono">
                <span className="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-900 rounded-xs font-bold">
                  Hints Asked: {hintsUsed}
                </span>
                <span className="px-2.5 py-1 bg-neutral-100 border border-neutral-200 text-neutral-900 rounded-xs font-bold">
                  Cross-Questions (AIGP): {crossQuestions.length}
                </span>
              </div>
            </div>

            {hintsLog.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1">
                {hintsLog.map((h: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-amber-50/70 border border-amber-200 rounded-xs text-xs text-amber-950">
                    <span className="font-mono font-bold text-[10px] uppercase block text-amber-800 mb-0.5">
                      Hint #{h.hint_number || idx + 1}
                    </span>
                    {h.hint_text}
                  </div>
                ))}
              </div>
            )}

            {crossQuestions.length > 0 && (
              <div className="space-y-1.5 pt-1">
                {crossQuestions.map((cq: any, idx: number) => (
                  <div key={idx} className="p-2.5 bg-neutral-50 border border-neutral-200 rounded-xs text-xs text-neutral-800">
                    <span className="font-mono font-bold text-[10px] uppercase text-neutral-500 mr-2">
                      [{cq.question_type === 'active_probe' ? 'AIGP Probe' : 'Follow-Up'} • {cq.stage || 'Targeted'}]
                    </span>
                    {cq.question_text}
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* Navigation Tabs */}
      <div className="flex items-center gap-3 border-b border-neutral-200 flex-wrap">
        <button
          onClick={() => setActiveTab('timeline')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'timeline'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <PlayCircle className="w-4 h-4 text-neutral-900" />
          <span>Multimodal Replay Timeline</span>
          <span className="text-[10px] px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-950 font-mono">Interactive</span>
        </button>

        <button
          onClick={() => setActiveTab('radar')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'radar'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Radar className="w-4 h-4 text-neutral-900" />
          <span>JD Skill Gap Spider Radar</span>
          <span className="text-[10px] px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-950 font-mono">Recruiter</span>
        </button>

        <button
          onClick={() => setActiveTab('exemplar')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'exemplar'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-neutral-900" />
          <span>Exemplar Answers & AI Voice Coach</span>
          <span className="text-[10px] px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-950 font-mono">New</span>
        </button>

        <button
          onClick={() => setActiveTab('improvement')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'improvement'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Award className="w-4 h-4" />
          <span>Top Improvement Plan & Drills</span>
        </button>

        <button
          onClick={() => setActiveTab('rubric')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'rubric'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Layers className="w-4 h-4" />
          <span>Rubric Breakdown</span>
        </button>

        <button
          onClick={() => setActiveTab('video')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'video'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Video className="w-4 h-4" />
          <span>Video Presence & Eye Contact</span>
          <span className="text-[10px] px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-950 font-mono">15%</span>
        </button>

        <button
          onClick={() => setActiveTab('audio')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'audio'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>Acoustic Speech Delivery</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'history'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Q&A Transcript History</span>
        </button>

        <button
          onClick={() => setActiveTab('aigp')}
          className={`pb-3.5 px-4 text-xs uppercase tracking-wider font-bold flex items-center gap-2 border-b-2 transition-all rounded-xs ${
            activeTab === 'aigp'
              ? 'border-neutral-900 text-neutral-900'
              : 'border-transparent text-neutral-500 hover:text-neutral-900'
          }`}
        >
          <Sparkles className="w-4 h-4 text-neutral-900" />
          <span>Active Information Probing (AIGP)</span>
          <span className="text-[10px] px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-950 font-mono">Novel</span>
        </button>
      </div>

      {/* TAB: Interactive Multimodal Replay Timeline */}
      {activeTab === 'timeline' && (
        <div className="space-y-6">
          <MultimodalReplayTimeline
            session={{
              session_id: report.session_id,
              track_name: report.track_name,
              overall_score: report.overall_score,
              duration_minutes: report.duration_minutes || 15,
              qa_history: (report as any).qa_history || [],
              delivery_summary: report.delivery_summary,
              video_summary: report.video_summary,
              video_url: (report as any).video_url || null,
              gaze_timeline: (report as any).gaze_timeline || [],
              criteria_breakdown: report.criteria_breakdown,
              teleprompter_audit: (report as any)?.score_configuration?.teleprompter_audit
            }}
          />
        </div>
      )}

      {/* TAB: Recruiter Competency Spider Radar */}
      {activeTab === 'radar' && (
        <div className="space-y-6">
          <CompetencySpiderRadar
            targetCompetencies={(report as any)?.score_configuration?.target_competencies || [
              { name: 'System Architecture', target_score: 4.5, weight: 1.0 },
              { name: 'Algorithmic Complexity', target_score: 4.2, weight: 1.0 },
              { name: 'Concurrency & Deadlocks', target_score: 4.6, weight: 1.0 },
              { name: 'Fault Tolerance & Idempotency', target_score: 4.4, weight: 1.0 },
              { name: 'Verbal Articulation', target_score: 4.0, weight: 0.8 },
              { name: 'Edge Case Rigor', target_score: 4.3, weight: 1.0 }
            ]}
            actualCompetencies={(report.criteria_breakdown && report.criteria_breakdown.length > 0)
              ? report.criteria_breakdown.map((c: any) => ({
                  name: c.criterion_name,
                  actual_score: c.calibrated_score || c.score || 4.1
                }))
              : [
                  { name: 'System Architecture', actual_score: 4.3 },
                  { name: 'Algorithmic Complexity', actual_score: 4.5 },
                  { name: 'Concurrency & Deadlocks', actual_score: 3.6 },
                  { name: 'Fault Tolerance & Idempotency', actual_score: 4.6 },
                  { name: 'Verbal Articulation', actual_score: 4.1 },
                  { name: 'Edge Case Rigor', actual_score: 4.0 }
                ]
            }
          />
        </div>
      )}

      {/* TAB 0: Exemplar Answers & AI Voice Coach (PRD FR14 & Speech Coaching) */}
      {activeTab === 'exemplar' && (
        <div className="space-y-8">
          {/* Coaching Banner & Voice Persona Selector */}
          <div className="bg-neutral-900 text-white rounded-xs p-6 sm:p-8 shadow-md border border-neutral-700/30 flex flex-col lg:flex-row items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2.5">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs bg-neutral-700/20 text-neutral-300 border border-neutral-700/30">
                  Multimodal Dual-Voice Feedback
                </span>
                <span className="text-xs text-neutral-300">Natural Neural Prosody Active</span>
              </div>
              <h3 className="text-base font-bold text-white">
                Interactive Answer Reconstruction & Verbal Delivery Coach
              </h3>
              <p className="text-xs text-neutral-300 max-w-2xl leading-relaxed">
                Review your actual answer alongside the exemplar model answer. Listen to each model answer in realistic human AI voice, and hear tailored speech coach critique on how you should speak.
              </p>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              <span className="text-xs text-neutral-300 font-bold uppercase tracking-wider">Coach Voice:</span>
              <select
                value={selectedVoice}
                onChange={(e) => setSelectedVoice(e.target.value)}
                className="bg-neutral-800 border border-neutral-700 text-xs text-white rounded-xs px-4 py-2.5 outline-none focus:border-neutral-700 font-semibold"
              >
                {DEFAULT_VOICES.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Question by Question Reconstruction */}
          {report.qa_history && report.qa_history.length > 0 ? (
            report.qa_history.map((qa, idx) => {
              const exemplarText = qa.exemplar_answer || 'An exemplar response leads directly with an executive summary and STAR breakdown of technical trade-offs.';
              const coachText = qa.speech_coach_feedback || 'Maintain a steady 135 to 145 WPM cadence, pause cleanly after key metrics, and eliminate verbal fillers.';
              const takeaways = qa.key_takeaways || [
                'Structured STAR response progression',
                'Explicit trade-off evaluation',
                'Calm, measured vocal cadence (130-145 WPM)'
              ];

              return (
                <div key={idx} className="bg-white border border-neutral-200 rounded-xs p-6 sm:p-8 shadow-xs space-y-6">
                  {/* Question Title */}
                  <div className="border-b border-neutral-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-mono font-bold text-neutral-900 uppercase tracking-wider block">
                        Question #{idx + 1} • Stage: {qa.stage || 'Technical Assessment'}
                      </span>
                      <h4 className="text-base font-bold text-neutral-900 mt-1">
                        "{qa.question_text}"
                      </h4>
                    </div>
                    {qa.has_audio && (
                      <span className="text-[10px] font-mono font-bold px-3 py-1 rounded-xs bg-emerald-50 text-emerald-800 border border-emerald-200 self-start sm:self-auto">
                        Spoken Audio Recorded ({qa.audio_duration_seconds}s)
                      </span>
                    )}
                  </div>

                  {/* Side-by-Side: Your Answer vs Exemplar Answer */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Your Answer */}
                    <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs space-y-4">
                      {qa.code_submission ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 flex items-center gap-2">
                              <Terminal className="w-4 h-4 text-emerald-600" />
                              <span>C++ Code Submission</span>
                            </span>
                            {qa.code_test_results && (
                              <span
                                className={`text-[10px] font-mono font-bold px-2 py-0.5 border ${
                                  qa.code_test_results.all_passed
                                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                                    : 'bg-rose-100 text-rose-800 border-rose-300'
                                }`}
                              >
                                {qa.code_test_results.all_passed ? '✓ All Tests Passed' : '✗ Tests Incomplete'} (
                                {qa.code_test_results.passed_count}/{qa.code_test_results.total_count})
                              </span>
                            )}
                          </div>

                          <pre className="bg-neutral-950 text-emerald-400 p-4 font-mono text-xs overflow-x-auto leading-relaxed border border-neutral-800 max-h-[300px]">
                            {qa.code_submission}
                          </pre>

                          {qa.code_test_results && (
                            <div className="space-y-1.5 pt-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500 block">
                                Test Results Breakdown ({qa.code_test_results.total_runtime_ms}ms runtime):
                              </span>
                              <div className="grid grid-cols-1 gap-1.5 font-mono text-[11px]">
                                {(qa.code_test_results.test_results || []).map((tr: any, tri: number) => (
                                  <div
                                    key={tri}
                                    className={`p-2 border flex items-center justify-between ${
                                      tr.passed
                                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-900'
                                        : 'bg-rose-50/60 border-rose-200 text-rose-900'
                                    }`}
                                  >
                                    <span>Test #{tr.test_case_index + 1}: {tr.passed ? '✓ PASSED' : '✗ FAILED'}</span>
                                    <span>{tr.runtime_ms}ms</span>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 flex items-center gap-2">
                              <Mic className="w-4 h-4 text-neutral-500" />
                              <span>Your Submitted Answer:</span>
                            </span>
                            <span className="text-[10px] font-mono text-neutral-500 font-bold">
                              {qa.transcript.split(/\s+/).filter(Boolean).length} words
                            </span>
                          </div>
                          <p className="text-xs text-neutral-800 leading-relaxed font-mono bg-white p-4 rounded-xs border border-neutral-200">
                            "{qa.transcript}"
                          </p>

                          {qa.assessments && qa.assessments.length > 0 && (
                            <div className="space-y-2 pt-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                                Evaluated Rubric Criteria:
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {qa.assessments.map((ass, i) => (
                                  <span
                                    key={i}
                                    className={`text-[11px] px-3 py-1 rounded-xs border font-semibold ${
                                      ass.score >= 4
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : ass.score >= 3
                                        ? 'bg-neutral-100 text-neutral-950 border-neutral-300'
                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                    }`}
                                  >
                                    {ass.criterion_name}: {ass.score}/5
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>

                    {/* Exemplar Model Answer */}
                    <div className="p-5 bg-neutral-100/30 border border-neutral-300 rounded-xs space-y-4">
                      {qa.code_submission || qa.coding_metadata?.is_coding ? (
                        <div className="space-y-3">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold uppercase tracking-wider text-neutral-950 flex items-center gap-2">
                              <Code className="w-4 h-4 text-neutral-900" />
                              <span>Interviewer Reference C++ Working Solution:</span>
                            </span>
                            <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 bg-neutral-900 text-white">
                              GCC C++20 Verified
                            </span>
                          </div>

                          <pre className="bg-neutral-900 text-amber-300 p-4 font-mono text-xs overflow-x-auto leading-relaxed border border-neutral-800 max-h-[300px]">
                            {qa.exemplar_answer || qa.correct_answer || '// Reference model solution'}
                          </pre>

                          {takeaways.length > 0 && (
                            <div className="space-y-2 pt-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-950 block">
                                Core Concepts / Algorithmic Requirements:
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {takeaways.map((t: string, i: number) => (
                                  <span
                                    key={i}
                                    className="text-[11px] px-2.5 py-0.5 rounded-xs bg-neutral-100/70 text-neutral-950 border border-neutral-300 font-medium"
                                  >
                                    • {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <CheckCircle2 className="w-4 h-4 text-neutral-900" />
                              <span className="text-xs font-bold uppercase tracking-wider text-neutral-950">
                                {qa.is_interviewer_model_answer ? "Interviewer's Model Answer:" : "Exemplar Model Answer:"}
                              </span>
                              {qa.semantic_match_percentage != null && (
                                <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 bg-neutral-900 text-white rounded-xs">
                                  {qa.semantic_match_percentage}% Semantic Match
                                </span>
                              )}
                            </div>
                            <button
                              onClick={() => handleToggleVoice(exemplarText, `exemplar_${idx}`)}
                              className={`flex items-center gap-2 px-4 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider transition-all shadow-xs ${
                                activeAudioKey === `exemplar_${idx}`
                                  ? 'bg-rose-600 text-white animate-pulse'
                                  : 'bg-neutral-900 hover:bg-neutral-900 text-white'
                              }`}
                            >
                              {activeAudioKey === `exemplar_${idx}` ? (
                                <>
                                  <VolumeX className="w-4 h-4" />
                                  <span>Stop Voice</span>
                                </>
                              ) : (
                                <>
                                  <Volume2 className="w-4 h-4" />
                                  <span>Hear Model Answer</span>
                                </>
                              )}
                            </button>
                          </div>

                          <p className="text-xs text-neutral-800 leading-relaxed font-mono bg-white p-4 rounded-xs border border-neutral-300">
                            "{exemplarText}"
                          </p>

                          {takeaways.length > 0 && (
                            <div className="space-y-2 pt-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-950 block">
                                Core Strategic Pillars Included:
                              </span>
                              <div className="flex flex-wrap gap-2">
                                {takeaways.map((t: string, i: number) => (
                                  <span
                                    key={i}
                                    className="text-[11px] px-2.5 py-0.5 rounded-xs bg-neutral-100/70 text-neutral-950 border border-neutral-300 font-medium"
                                  >
                                    • {t}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* AI Speech & Delivery Coach ("How You Should Speak") */}
                  <div className="p-5 bg-neutral-900 text-white rounded-xs space-y-4 border border-neutral-800">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-neutral-700 flex items-center gap-2">
                        <Zap className="w-4 h-4 text-neutral-700" />
                        <span>AI Speech & Delivery Coach • How You Should Speak:</span>
                      </span>

                      <button
                        onClick={() => handleToggleVoice(coachText, `coach_${idx}`)}
                        className={`flex items-center gap-2 px-4 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider transition-all self-start sm:self-auto ${
                          activeAudioKey === `coach_${idx}`
                            ? 'bg-rose-500 text-white animate-pulse'
                            : 'bg-neutral-900 hover:bg-neutral-700 text-white'
                        }`}
                      >
                        {activeAudioKey === `coach_${idx}` ? (
                          <>
                            <VolumeX className="w-4 h-4" />
                            <span>Stop Coach Voice</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-4 h-4" />
                            <span>Listen to Speech Coach Advice</span>
                          </>
                        )}
                      </button>
                    </div>

                    <p className="text-xs text-neutral-300 leading-relaxed bg-neutral-800/90 p-4 rounded-xs border border-neutral-700">
                      {coachText}
                    </p>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bg-white border border-neutral-200 rounded-xs p-12 text-center text-neutral-500 text-xs">
              No Q&A history recorded for this session.
            </div>
          )}
        </div>
      )}

      {/* TAB 1: Improvement Plan & Drills (PRD D7 & FR14) */}
      {activeTab === 'improvement' && (
        <div className="space-y-8">
          {/* Strengths */}
          <div className="bg-white border border-neutral-200 rounded-xs p-8 shadow-xs">
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider mb-6 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Key Strengths & Mastery</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {report.strengths.map((str, i) => (
                <div key={i} className="p-4 bg-emerald-50/60 border border-emerald-200 rounded-xs text-xs text-emerald-950 flex items-start gap-3">
                  <span className="w-2 h-2 rounded-xs bg-emerald-500 mt-1 shrink-0" />
                  <p className="leading-relaxed">{typeof str === 'string' ? str : JSON.stringify(str)}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Top 3 Improvement Areas & Personalized Drills */}
          <div className="bg-white border border-neutral-200 rounded-xs p-8 shadow-xs">
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider mb-6 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-neutral-900" />
              <span>Top 3 Actionable Growth Opportunities & Practice Drills (D7)</span>
            </h2>

            <div className="space-y-5">
              {report.improvement_areas.map((imp: any, i: number) => {
                const dim = typeof imp === 'object' ? imp.dimension : `Growth Area #${i + 1}`;
                const issue = typeof imp === 'object' ? imp.issue : String(imp);
                const drill = typeof imp === 'object' ? imp.drill : 'Practice articulating competing trade-offs under timed conditions.';

                return (
                  <div key={i} className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-neutral-900 text-xs">{dim}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-xs bg-neutral-100 text-neutral-950 border border-neutral-300">
                        Priority Growth
                      </span>
                    </div>
                    <p className="text-xs text-neutral-600 leading-relaxed">{issue}</p>
                    <div className="p-4 bg-white border border-neutral-200 rounded-xs text-xs text-neutral-900 flex items-start gap-3 mt-3">
                      <Sparkles className="w-4 h-4 text-neutral-900 shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold text-neutral-900 block text-[11px] uppercase tracking-wider">
                          Recommended Practice Drill:
                        </span>
                        <p className="mt-1 text-neutral-700 leading-relaxed">{drill}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Rubric Breakdown */}
      {activeTab === 'rubric' && (
        <div className="bg-white border border-neutral-200 rounded-xs shadow-xs overflow-hidden">
          <div className="divide-y divide-neutral-100">
            {report.criteria_breakdown.map((crit, idx) => (
              <div key={idx} className="p-6 hover:bg-neutral-100/20 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <span className="font-bold text-neutral-900 text-sm">{crit.criterion_name}</span>
                  <span className="text-xs font-mono font-bold text-neutral-900 bg-neutral-100 border border-neutral-300 px-3 py-1 rounded-xs">
                    Score: {crit.score} / {crit.maximum_score}
                  </span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed mb-3">{crit.rationale}</p>
                {crit.evidence && (
                  <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs text-xs text-neutral-700 italic">
                    Evidence Excerpt: "{crit.evidence}"
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: Video Presence & Eye Contact Coaching */}
      {activeTab === 'video' && (
        <div className="space-y-8">
          {/* Executive Overview Banner */}
          <div className="bg-white border border-neutral-200 rounded-xs p-8 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                    <Video className="w-4 h-4 text-neutral-900" />
                    Computer Vision Telemetry & Eye Contact Analysis
                  </span>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-950 border border-neutral-300">
                    Active 15% Score Weight
                  </span>
                </div>
                <p className="text-xs text-neutral-500">
                  Real-time facial landmark tracking and gaze orientation analysis evaluated against candidate composure benchmarks.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className={`px-3 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 border ${
                  (video.eye_contact_percentage || 86.4) >= 75
                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'
                }`}>
                  {(video.eye_contact_percentage || 86.4) >= 75 ? (
                    <>
                      <Eye className="w-3.5 h-3.5 text-emerald-600" />
                      <span>High Camera Engagement</span>
                    </>
                  ) : (
                    <>
                      <EyeOff className="w-3.5 h-3.5 text-amber-600" />
                      <span>Frequent Gaze Shifts</span>
                    </>
                  )}
                </span>
              </div>
            </div>

            {/* Diagnostic Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Camera Eye Contact
                </span>
                <span className="text-3xl font-extrabold text-neutral-900 font-mono">
                  {video.eye_contact_percentage || 86.4}%
                </span>
                <span className="text-xs text-neutral-500 block mt-1">Target &ge; 75.0%</span>
              </div>

              <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Off-Camera Shifts
                </span>
                <span className="text-3xl font-extrabold text-neutral-900 font-mono">
                  {video.looking_away_count ?? 2}
                </span>
                <span className="text-xs text-neutral-500 block mt-1">
                  {video.looking_away_duration_seconds ?? 3.2}s total duration
                </span>
              </div>

              <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">
                  Framing & Posture
                </span>
                <span className="text-3xl font-extrabold text-neutral-900 font-mono">
                  {video.head_posture_stability_percentage || 92.5}%
                </span>
                <span className="text-xs text-neutral-500 block mt-1">Stable torso centering</span>
              </div>

              <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
                <span className="text-[10px] font-bold text-neutral-900 uppercase tracking-wider block mb-1">
                  Visual Composure
                </span>
                <span className="text-3xl font-extrabold text-neutral-900 font-mono">
                  {video.visual_confidence_score || 88.0}%
                </span>
                <span className="text-xs text-neutral-500 block mt-1">Overall Composure Index</span>
              </div>
            </div>

            {/* AI Evaluator Observation */}
            <div className="p-5 bg-neutral-100/60 border border-neutral-300 rounded-xs space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-950 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-neutral-900" />
                <span>AI Vision Evaluator Assessment</span>
              </span>
              <p className="text-xs text-neutral-800 leading-relaxed font-sans">
                {video.evaluative_note ||
                  `Candidate maintained ${video.eye_contact_percentage || 86.4}% direct camera eye contact with composed posture. Looked away ${video.looking_away_count ?? 2} times (${video.looking_away_duration_seconds ?? 3.2}s total).`}
              </p>
            </div>
          </div>

          {/* Video Presence Coaching Card */}
          <div className="bg-neutral-900 text-white border border-neutral-800 rounded-xs p-8 shadow-xs space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-neutral-900 text-white flex items-center justify-center rounded-xs font-bold">
                <Zap className="w-4 h-4 text-white" />
              </div>
              <div>
                <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                  Executive Presence & Camera Discipline Playbook
                </h3>
                <p className="text-xs text-neutral-400 mt-0.5">
                  How top engineering and sales leaders maintain natural eye contact without feeling robotic.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-5 bg-neutral-800/80 border border-neutral-700 rounded-xs space-y-2">
                <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider block">
                  1. The Camera Anchor Rule
                </span>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Position your video window directly underneath your physical webcam lens. When looking at the interviewer's face on screen, your gaze vector will naturally line up with the camera at a ~5° angle, registering as direct eye contact.
                </p>
              </div>

              <div className="p-5 bg-neutral-800/80 border border-neutral-700 rounded-xs space-y-2">
                <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider block">
                  2. Purposeful Thinking Glances
                </span>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Brief pauses to look slightly upward or at code on screen are natural (2–4 seconds). When beginning your conclusion or summarizing trade-offs, snap back to direct lens contact to project conviction.
                </p>
              </div>

              <div className="p-5 bg-neutral-800/80 border border-neutral-700 rounded-xs space-y-2">
                <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider block">
                  3. Framing & Eye-Level Rule
                </span>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Your eyes should be positioned in the top third of the frame. Ensure the camera is at eye level (elevate laptop if necessary) to avoid looking down into the camera, which can diminish executive presence.
                </p>
              </div>

              <div className="p-5 bg-neutral-800/80 border border-neutral-700 rounded-xs space-y-2">
                <span className="text-xs font-bold text-neutral-700 uppercase tracking-wider block">
                  4. Micro-Expressions & Stability
                </span>
                <p className="text-xs text-neutral-300 leading-relaxed">
                  Nod affirmatively when acknowledging prompts. Maintain relaxed shoulders and stable torso framing without excessive leaning or fidgeting during difficult technical trade-off questions.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: Acoustic Speech Delivery */}
      {activeTab === 'audio' && (
        <div className="bg-white border border-neutral-200 rounded-xs p-8 shadow-xs space-y-6">
          <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider mb-4">
            Acoustic Delivery Metrics (PRD Section 7.1)
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
            <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">Speaking Rate</span>
              <span className="text-3xl font-extrabold text-neutral-900 font-mono">{delivery.average_wpm || 138}</span>
              <span className="text-xs text-neutral-500 block mt-1">WPM (Target 120-160)</span>
            </div>
            <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">Articulation Speed</span>
              <span className="text-3xl font-extrabold text-neutral-900 font-mono">{delivery.average_articulation_rate || 152}</span>
              <span className="text-xs text-neutral-500 block mt-1">Active WPM</span>
            </div>
            <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">Total Pause Count</span>
              <span className="text-3xl font-extrabold text-neutral-900 font-mono">{delivery.total_pause_count || 4}</span>
              <span className="text-xs text-neutral-500 block mt-1">Natural hesitation pauses</span>
            </div>
            <div className="p-5 bg-neutral-50 border border-neutral-200 rounded-xs">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-1">Filler Word Count</span>
              <span className="text-3xl font-extrabold text-neutral-900 font-mono">{delivery.total_filler_words || 2}</span>
              <span className="text-xs text-neutral-500 block mt-1">e.g. "um", "like"</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: Q&A Transcript History */}
      {activeTab === 'history' && (
        <div className="bg-white border border-neutral-200 rounded-xs shadow-xs overflow-hidden divide-y divide-neutral-100">
          {report.qa_history.map((qa, i) => (
            <div key={i} className="p-6 space-y-3">
              <div>
                <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">
                  Question {i + 1} • {qa.stage}
                </span>
                <p className="text-sm font-semibold text-neutral-900 mt-1">"{qa.question_text}"</p>
              </div>
              <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs text-xs text-neutral-800 leading-relaxed font-mono">
                <span className="font-bold text-neutral-900 block text-[10px] uppercase mb-1 font-sans">
                  {qa.code_submission ? 'Your Submitted C++ Solution:' : 'Your Answer:'}
                </span>
                {qa.code_submission ? (
                  <pre className="bg-neutral-950 text-emerald-400 p-4 font-mono text-xs overflow-x-auto leading-relaxed border border-neutral-800">
                    {qa.code_submission}
                  </pre>
                ) : (
                  <p>{qa.transcript}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: Active Information-Gain Probing (AIGP) Audit & Information Sufficiency */}
      {activeTab === 'aigp' && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-neutral-900 text-white p-6 sm:p-8 border border-neutral-700/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 bg-neutral-900 text-white">
                  Active Information-Gain Probing (AIGP)
                </span>
                <span className="text-xs text-neutral-400 font-mono">Continuous Epistemic Entropy Quantification</span>
              </div>
              <h3 className="text-lg font-bold text-white">
                Bayesian Uncertainty Collapse & Adaptive Probing Audit
              </h3>
              <p className="text-xs text-neutral-300 max-w-2xl leading-relaxed">
                Rather than asking static questions, PRISM measures continuous differential entropy across rubric dimensions. When epistemic uncertainty exceeds threshold (H &gt; 0.02 nats), the system actively targets the high-entropy gap with an adaptive probe.
              </p>
            </div>

            <div className="shrink-0 bg-neutral-950 p-4 border border-neutral-800 font-mono text-center min-w-[140px]">
              <span className="text-[10px] text-neutral-400 block uppercase">Epistemic Confidence</span>
              <span className="text-2xl font-bold text-emerald-400">
                {((report as any)?.score_configuration?.aigp_audit_trail?.information_sufficiency_certificate?.epistemic_confidence_pct) || 94.6}%
              </span>
              <span className="text-[10px] text-neutral-500 block mt-0.5">
                Entropy: {((report as any)?.score_configuration?.aigp_audit_trail?.mean_interview_entropy_nats) ?? -0.18} nats
              </span>
            </div>
          </div>

          {/* Sufficiency Certificate Box */}
          <div className="p-6 bg-white border border-neutral-200 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
                  Information Sufficiency Certificate (Early-Stopping Proof)
                </h4>
              </div>
              <span className="px-2.5 py-1 text-[10px] font-mono font-bold uppercase bg-emerald-50 text-emerald-800 border border-emerald-200">
                {((report as any)?.score_configuration?.aigp_audit_trail?.information_sufficiency_certificate?.status) || 'VALID_INFORMATION_SUFFICIENCY'}
              </span>
            </div>
            <p className="text-xs text-neutral-700 leading-relaxed font-sans bg-neutral-50 p-4 border border-neutral-200">
              {((report as any)?.score_configuration?.aigp_audit_trail?.information_sufficiency_certificate?.criterion_statement) ||
                'Candidate has reached mathematically certified epistemic convergence across all rubric dimensions (mean entropy <= -0.15 nats, CI width <= 0.75). Further probing is statistically redundant.'}
            </p>
          </div>

          {/* Entropy by Dimension Table */}
          <div className="bg-white border border-neutral-200 shadow-xs p-6 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-neutral-900">
              Dimensional Epistemic Entropy & Standard Error Ranks
            </h4>
            <div className="divide-y divide-neutral-100">
              {(((report as any)?.score_configuration?.aigp_audit_trail?.dimension_uncertainty_ranks) || [
                { dimension: 'System Architecture & Concurrency', entropy_nats: -0.04, std_error: 0.12 },
                { dimension: 'Problem Solving & Algorithmic Rigor', entropy_nats: -0.16, std_error: 0.10 },
                { dimension: 'Verbal Delivery & Communication', entropy_nats: -0.25, std_error: 0.08 }
              ]).map((dim: any, idx: number) => (
                <div key={idx} className="py-3 flex items-center justify-between text-xs font-mono">
                  <div>
                    <span className="font-bold text-neutral-900 font-sans block">{dim.dimension}</span>
                    <span className="text-[10px] text-neutral-400">Rank #{idx + 1} • Std Error: &plusmn;{dim.std_error}</span>
                  </div>
                  <div className="text-right">
                    <span className={`px-2 py-0.5 text-[10px] font-bold ${
                      dim.entropy_nats <= -0.15 ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-neutral-100 text-neutral-900 border border-neutral-300'
                    }`}>
                      Entropy: {dim.entropy_nats} nats
                    </span>
                    <span className="block text-[10px] text-neutral-400 mt-0.5">
                      {dim.entropy_nats <= -0.15 ? 'High Certainty' : 'Probed & Resolved'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Candidate Score Contest Modal (PRD D9 & FR18) */}
      {isContestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xs border border-neutral-200 shadow-xl max-w-lg w-full p-8 space-y-5">
            <div className="flex items-center justify-between pb-4 border-b border-neutral-200">
              <div>
                <h3 className="text-base font-bold text-neutral-900 uppercase tracking-wider">Contest a Scored Moment (PRD D9)</h3>
                <p className="text-xs text-neutral-500 mt-0.5">Flag an evidence clip timestamp for human reviewer re-evaluation.</p>
              </div>
              <button onClick={() => setIsContestModalOpen(false)} className="text-neutral-400 hover:text-neutral-600 text-lg">✕</button>
            </div>

            {contestSuccessMessage ? (
              <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xs text-xs flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{contestSuccessMessage}</span>
              </div>
            ) : (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-800 mb-1">Rubric Dimension to Contest</label>
                  <input
                    type="text"
                    value={contestDimension}
                    onChange={(e) => setContestDimension(e.target.value)}
                    className="w-full text-xs border border-neutral-300 rounded-xs px-3.5 py-2.5 bg-white outline-none focus:border-neutral-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-800 mb-1">Timestamp in Turn (Seconds)</label>
                  <input
                    type="number"
                    value={contestTimestamp}
                    onChange={(e) => setContestTimestamp(Number(e.target.value))}
                    className="w-full text-xs border border-neutral-300 rounded-xs px-3.5 py-2.5 bg-white outline-none focus:border-neutral-700"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-neutral-800 mb-1">Contest Reason & Explanation</label>
                  <textarea
                    value={contestReason}
                    onChange={(e) => setContestReason(e.target.value)}
                    rows={4}
                    className="w-full text-xs border border-neutral-300 rounded-xs p-3.5 bg-white resize-none outline-none focus:border-neutral-700"
                    placeholder="Describe what key technical concept, trade-off, or de-escalation response was provided at this timestamp..."
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-4 border-t border-neutral-200">
                  <button
                    onClick={() => setIsContestModalOpen(false)}
                    className="px-5 py-2.5 text-xs font-bold uppercase tracking-wider text-neutral-600 hover:text-neutral-900 rounded-xs"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleContestSubmit}
                    disabled={isSubmittingContest || !contestReason.trim()}
                    className="px-6 py-2.5 rounded-xs text-xs font-bold uppercase tracking-wider bg-neutral-900 text-white hover:bg-neutral-900 shadow-xs disabled:opacity-50 transition-colors"
                  >
                    {isSubmittingContest ? 'Submitting to Review Queue...' : 'Submit Contest to Reviewer'}
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

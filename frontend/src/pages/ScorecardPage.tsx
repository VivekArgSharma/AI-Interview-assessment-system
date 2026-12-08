import React, { useState, useEffect, useRef } from 'react';
import {
  BarChart3,
  Layers,
  ShieldCheck,
  AlertTriangle,
  Play,
  RotateCcw,
  Sparkles,
  Info,
  CheckCircle2,
  FileText,
  Volume2
} from 'lucide-react';
import { ApiService } from '../services/api';
import { RecruiterScorecardData } from '../types';
import { MultimodalReplayTimeline } from '../components/MultimodalReplayTimeline';

interface ScorecardPageProps {
  sessionId?: string;
  onBack: () => void;
}

export const ScorecardPage: React.FC<ScorecardPageProps> = ({
  sessionId = 'prism-demo-session-s1',
  onBack
}) => {
  const [activeSessionId, setActiveSessionId] = useState<string>(sessionId);
  const [availableSessions, setAvailableSessions] = useState<Array<{ id: string; label: string }>>([]);
  const [scorecard, setScorecard] = useState<RecruiterScorecardData | null>(null);
  const [replaySession, setReplaySession] = useState<any | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [ablationMode, setAblationMode] = useState<'all' | 'without_voice' | 'without_video' | 'without_text'>('all');
  const [activeAudioPlaying, setActiveAudioPlaying] = useState<number | null>(null);
  const [selectedQuestionIdx, setSelectedQuestionIdx] = useState<number>(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const fallbackQuestions = [
    {
      question_id: 'q1_demo',
      sequence_number: 1,
      stage_name: 'Defect Origin Triage',
      question_type: 'initial',
      question_text: 'Walk me through your systematic strategy for locating defect origins when reproduction steps are intermittent.',
      targeted_dimension: 'Problem Decomposition & Concurrency',
      expected_concepts: ['thread contention', 'accumulator idempotency', 'network timeout retry storm'],
      candidate_transcript: 'When reproduction is intermittent, I first inspect distributed request traces and server metrics to identify whether latency spikes align with external network retry storms. In the accumulator worker, we saw duplicate increments because retries lacked deduplication.',
      audio_duration_seconds: 38.0,
      fused_score: 4.3,
      overall_ci: '[4.0 - 4.6]',
      ci_low: 4.0,
      ci_high: 4.6,
      std_error: 0.18,
      is_uncertain: false,
      text_metrics: {
        average_score: 4.4,
        rubric_items: [
          {
            criterion_name: 'Problem Decomposition',
            score: 4.5,
            max_score: 5.0,
            weight: 1.2,
            evidence: 'Isolated retry storm as root cause for duplicated accumulator state.',
            rationale: 'Demonstrated solid understanding of intermittent network triggers.',
            missing_elements: 'Could explicitly mention distributed lock contention.'
          }
        ]
      },
      voice_metrics: {
        speaking_rate_wpm: 138.0,
        articulation_rate_wpm: 148.0,
        pause_count: 4,
        total_pause_duration_seconds: 2.8,
        average_pause_sec: 0.7,
        filler_count: 1,
        status: 'Optimal Cadence'
      },
      video_metrics: {
        framing_stability: 0.94,
        gaze_at_camera_ratio: 0.88,
        descriptive_notes: 'Candidate maintained stable framing and forward eye contact.'
      },
      counterfactual_deltas: {
        marginal_voice_contribution: 0.12,
        marginal_video_contribution: 0.0,
        marginal_text_contribution: 0.28
      },
      integrity_signals: {
        tab_blurs: 0,
        pastes: 0
      },
      benchmark_exemplar: 'A senior engineer articulates systematic tracing, isolating failure boundary to network retries, and designing an idempotent deduplication set.'
    },
    {
      question_id: 'q2_demo',
      sequence_number: 2,
      stage_name: 'Architectural Hotfix vs Root Cause',
      question_type: 'follow_up',
      question_text: 'In your previous projects, how did you balance quick hotfixes against root-cause preventative architecture?',
      targeted_dimension: 'Trade-Off Awareness & Reliability',
      expected_concepts: ['feature flags', 'canary deployment', 'rollback strategy', 'technical debt ledger'],
      candidate_transcript: 'I separate immediate mitigation from preventative architecture. The hotfix must be small and guarded behind a feature flag or circuit breaker to restore availability immediately. Then we prioritize the permanent architectural refactor in the next sprint.',
      audio_duration_seconds: 42.0,
      fused_score: 4.1,
      overall_ci: '[3.8 - 4.4]',
      ci_low: 3.8,
      ci_high: 4.4,
      std_error: 0.21,
      is_uncertain: false,
      text_metrics: {
        average_score: 4.2,
        rubric_items: [
          {
            criterion_name: 'Trade-Off Awareness',
            score: 4.0,
            max_score: 5.0,
            weight: 1.0,
            evidence: 'Contrasted immediate circuit breaker hotfix with permanent architectural refactor.',
            rationale: 'Articulated trade-off between deployment velocity and stability.',
            missing_elements: 'Mentioning canary rollback criteria would strengthen the answer.'
          }
        ]
      },
      voice_metrics: {
        speaking_rate_wpm: 141.0,
        articulation_rate_wpm: 152.0,
        pause_count: 5,
        total_pause_duration_seconds: 3.2,
        average_pause_sec: 0.64,
        filler_count: 2,
        status: 'Optimal Cadence'
      },
      video_metrics: {
        framing_stability: 0.91,
        gaze_at_camera_ratio: 0.84,
        descriptive_notes: 'Stable framing maintained throughout explanation.'
      },
      counterfactual_deltas: {
        marginal_voice_contribution: 0.08,
        marginal_video_contribution: 0.0,
        marginal_text_contribution: 0.22
      },
      integrity_signals: {
        tab_blurs: 0,
        pastes: 1
      },
      benchmark_exemplar: 'Balances immediate availability stabilization with technical debt accountability and automated regression gating.'
    }
  ];

  const questionsList = (scorecard?.question_breakdown && scorecard.question_breakdown.length > 0)
    ? scorecard.question_breakdown
    : fallbackQuestions;

  const activeQuestion = questionsList[selectedQuestionIdx] || questionsList[0];

  useEffect(() => {
    setActiveSessionId(sessionId);
  }, [sessionId]);

  useEffect(() => {
    ApiService.getHistory()
      .then((hist) => {
        const opts = hist.map((h) => ({
          id: h.id,
          label: `${h.track_name} (${h.status})`,
        }));
        if (!opts.some((o) => o.id === 'prism-demo-session-s1')) {
          opts.push({ id: 'prism-demo-session-s1', label: 'Demo S1: Failing Service (Seeded)' });
        }
        setAvailableSessions(opts);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    loadScorecard(activeSessionId);
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, [activeSessionId]);

  const loadScorecard = async (targetSessionId: string) => {
    setIsLoading(true);
    setSelectedQuestionIdx(0);
    try {
      const [data, rep] = await Promise.all([
        ApiService.getRecruiterScorecard(targetSessionId),
        ApiService.getSessionReport(targetSessionId).catch(() => null),
      ]);
      setScorecard(data);
      setReplaySession(rep);
    } catch (err) {
      console.error('Failed to load scorecard:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const handlePlayClip = (index: number, answerId?: string | null) => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (activeAudioPlaying === index) {
      setActiveAudioPlaying(null);
      return;
    }
    setActiveAudioPlaying(index);
    if (answerId) {
      const token = localStorage.getItem('prism_auth_token');
      const headers: Record<string, string> = token ? { Authorization: `Bearer ${token}` } : {};
      fetch(`/api/v1/answers/${answerId}/audio`, { headers })
        .then((res) => (res.ok ? res.blob() : Promise.reject(new Error('No audio'))))
        .then((blob) => {
          const url = URL.createObjectURL(blob);
          const audio = new Audio(url);
          audioRef.current = audio;
          audio.onended = () => {
            setActiveAudioPlaying(null);
            URL.revokeObjectURL(url);
          };
          audio.play().catch(() => setActiveAudioPlaying(null));
        })
        .catch(() => {
          setTimeout(() => setActiveAudioPlaying(null), 2000);
        });
      return;
    }
    setTimeout(() => setActiveAudioPlaying(null), 3000);
  };

  if (isLoading) {
    return (
      <div className="widescreen-container py-24 text-center text-neutral-500 font-sans">
        <div className="w-8 h-8 rounded-xs border-2 border-neutral-900 border-t-transparent animate-spin mx-auto mb-3" />
        <p className="text-xs font-semibold uppercase tracking-wider">Loading Recruiter Scorecard & Counterfactual Analysis...</p>
      </div>
    );
  }

  if (!scorecard) {
    return (
      <div className="widescreen-container py-24 text-center font-sans">
        <p className="text-sm text-neutral-600">Scorecard not found for session {sessionId}.</p>
        <button onClick={onBack} className="mt-4 px-6 py-2.5 bg-neutral-900 hover:bg-neutral-900 text-white rounded-xs text-xs font-bold uppercase tracking-wider transition-colors shadow-xs">
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="widescreen-container py-10 space-y-8 font-sans">
      {/* Top Breadcrumb & Status */}
      <div className="bg-white border border-neutral-200 rounded-xs p-6 sm:p-8 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div>
          <button onClick={onBack} className="text-xs text-neutral-900 hover:text-neutral-950 font-bold uppercase tracking-wider mb-2 block">
            ← Back to Dashboard
          </button>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-neutral-900 tracking-tight">Recruiter Multimodal Scorecard</h1>
          <p className="text-xs text-neutral-500 mt-1">
            Candidate: <strong className="text-neutral-900">{scorecard.candidate_name}</strong> • Role: <strong className="text-neutral-900">{scorecard.role_title}</strong>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {availableSessions.length > 0 && (
            <select
              value={activeSessionId}
              onChange={(e) => setActiveSessionId(e.target.value)}
              className="px-3 py-1.5 rounded-xs border border-neutral-300 bg-white text-xs font-semibold text-neutral-900 outline-none max-w-xs"
              title="Switch candidate interview session"
            >
              {availableSessions.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          )}
          {scorecard.needs_review ? (
            <span className="px-3 py-1.5 rounded-xs bg-amber-50 text-amber-800 border border-amber-200 text-xs font-semibold flex items-center gap-1.5">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <span>Review Queue Pending</span>
            </span>
          ) : (
            <span className="px-3 py-1.5 rounded-xs bg-emerald-50 text-emerald-800 border border-emerald-200 text-xs font-semibold flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>High Confidence Settled</span>
            </span>
          )}
        </div>
      </div>

      {/* Overview Banner: Overall Score & Confidence Band */}
      <div className="bg-white border border-neutral-200 rounded-xs p-6 sm:p-8 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6 items-center">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
            Overall Multimodal Score
          </span>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-extrabold text-neutral-900">{scorecard.overall_score}</span>
            <span className="text-neutral-400 font-medium text-sm">/ 5.0</span>
          </div>
          <span className="text-xs font-mono font-medium text-neutral-900 mt-1 block">
            Calibrated 90% CI: {scorecard.overall_ci}
          </span>
        </div>

        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
            Modality Fused Split
          </span>
          <div className="text-xs text-neutral-700 space-y-1">
            <div className="flex justify-between">
              <span>Text Reasoning & Content:</span>
              <span className="font-semibold text-neutral-900">80% weight</span>
            </div>
            <div className="flex justify-between">
              <span>Voice Pacing & Cadence:</span>
              <span className="font-semibold text-neutral-900">20% weight</span>
            </div>
            <div className="flex justify-between">
              <span>Video Presentation:</span>
              <span className="font-semibold text-neutral-400">0% (Descriptive only)</span>
            </div>
          </div>
        </div>

        {/* Counterfactual Modality View Switcher (D2) */}
        <div className="bg-neutral-50 border border-neutral-200 p-4 rounded-xs">
          <div className="flex items-center gap-1.5 mb-2">
            <Layers className="w-4 h-4 text-neutral-900" />
            <span className="text-xs font-bold text-neutral-900">Counterfactual Modality View (D2)</span>
          </div>
          <p className="text-[11px] text-neutral-500 mb-3 leading-snug">
            Re-score candidate responses excluding a specific modality to inspect its marginal delta contribution.
          </p>
          <div className="grid grid-cols-2 gap-1.5 text-xs">
            <button
              onClick={() => setAblationMode('all')}
              className={`px-2.5 py-1.5 rounded-xs font-bold uppercase tracking-wider transition-all text-[11px] ${
                ablationMode === 'all'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              All Modalities
            </button>
            <button
              onClick={() => setAblationMode('without_voice')}
              className={`px-2.5 py-1.5 rounded-xs font-bold uppercase tracking-wider transition-all text-[11px] ${
                ablationMode === 'without_voice'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              Without Voice
            </button>
            <button
              onClick={() => setAblationMode('without_video')}
              className={`px-2.5 py-1.5 rounded-xs font-bold uppercase tracking-wider transition-all text-[11px] ${
                ablationMode === 'without_video'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              Without Video
            </button>
            <button
              onClick={() => setAblationMode('without_text')}
              className={`px-2.5 py-1.5 rounded-xs font-bold uppercase tracking-wider transition-all text-[11px] ${
                ablationMode === 'without_text'
                  ? 'bg-neutral-900 text-white shadow-xs'
                  : 'bg-white border border-neutral-200 text-neutral-700 hover:bg-neutral-100'
              }`}
            >
              Without Text
            </button>
          </div>
        </div>
      </div>

      {/* Candidate Recorded Video & Gaze Replay Timeline */}
      {replaySession && (
        <MultimodalReplayTimeline session={replaySession} />
      )}

      {/* Dimension Breakdown Table */}
      <div className="bg-white border border-neutral-200 rounded-xs shadow-xs overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-neutral-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">Per-Dimension Calibrated Scores</h2>
          {ablationMode !== 'all' && (
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-xs bg-amber-50 text-amber-800 border border-amber-200">
              Active Counterfactual Filter: {ablationMode.replace('_', ' ').toUpperCase()}
            </span>
          )}
        </div>

        <div className="divide-y divide-neutral-100">
          {scorecard.dimensions.map((dim, idx) => {
            const displayScore =
              ablationMode === 'without_voice'
                ? dim.counterfactual_deltas?.score_without_voice || dim.value
                : ablationMode === 'without_video'
                ? dim.counterfactual_deltas?.score_without_video || dim.value
                : ablationMode === 'without_text'
                ? dim.counterfactual_deltas?.score_without_text || dim.value
                : dim.value;

            const delta =
              ablationMode === 'without_voice'
                ? dim.counterfactual_deltas?.marginal_voice_contribution || 0
                : ablationMode === 'without_video'
                ? dim.counterfactual_deltas?.marginal_video_contribution || 0
                : ablationMode === 'without_text'
                ? dim.counterfactual_deltas?.marginal_text_contribution || 0
                : 0;

            return (
              <div key={idx} className="p-5 sm:p-6 hover:bg-neutral-100/20 transition-colors">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-neutral-900 text-sm">{dim.dimension}</span>
                    {dim.is_uncertain && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-xs bg-rose-50 text-rose-700 border border-rose-200">
                        Uncertain CI Width ({dim.ci_width})
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    {ablationMode !== 'all' && (
                      <span className={`text-xs font-mono font-bold ${delta >= 0 ? 'text-neutral-900' : 'text-rose-600'}`}>
                        Marginal Contribution: {delta > 0 ? `+${delta}` : delta}
                      </span>
                    )}
                    <span className="text-base font-extrabold text-neutral-900 font-mono">
                      {displayScore} <span className="text-xs font-normal text-neutral-400">/ 5.0</span>
                    </span>
                    <span className="text-xs font-mono text-neutral-600 bg-neutral-100 px-2 py-0.5 rounded-xs border border-neutral-200">
                      CI: [{dim.ci_low} - {dim.ci_high}]
                    </span>
                  </div>
                </div>

                {/* Visual Error Bar Representation */}
                <div className="w-full h-2 rounded-xs overflow-hidden relative mb-3 bg-neutral-100 border border-neutral-200">
                  <div
                    className="h-full bg-neutral-900 rounded-xs transition-all"
                    style={{ width: `${(displayScore / 5.0) * 100}%` }}
                  />
                  {/* CI band shadow */}
                  <div
                    className="absolute top-0 bottom-0 bg-neutral-300/40"
                    style={{
                      left: `${(dim.ci_low / 5.0) * 100}%`,
                      width: `${((dim.ci_high - dim.ci_low) / 5.0) * 100}%`
                    }}
                  />
                </div>

                {/* Evidence Clip excerpt if present */}
                {dim.evidence_clips && dim.evidence_clips.length > 0 && (
                  <div className="p-3.5 bg-neutral-50 border border-neutral-200 rounded-xs text-xs flex items-start gap-3">
                    <button
                      onClick={() => handlePlayClip(idx)}
                      className={`p-2 rounded-xs border transition-colors shrink-0 mt-0.5 ${
                        activeAudioPlaying === idx ? 'bg-neutral-900 text-white border-neutral-900' : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-100'
                      }`}
                      title="Play Evidence Clip"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                    </button>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-500">
                        Evidence Clip (00:{Math.round(dim.evidence_clips[0].t_start)} - 00:{Math.round(dim.evidence_clips[0].t_end)})
                      </span>
                      <p className="text-neutral-800 italic mt-0.5 font-serif">"{dim.evidence_clips[0].excerpt}"</p>
                      <p className="text-[11px] text-neutral-900 mt-1 font-medium">{dim.evidence_clips[0].reason}</p>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Anti-Cheating & Integrity Notes (Section 14 & FR21) */}
      <div className="bg-white border border-neutral-200 rounded-xs p-6 sm:p-8 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-5 h-5 text-neutral-900" />
          <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">
            Anti-Cheating & Integrity Signals (PRD Section 14)
          </h2>
        </div>
        <p className="text-xs text-neutral-500 mb-4">
          Environment events (tab focus loss, paste counts) and adaptive constraint-change probe outcomes.
          Worded strictly as human-verifiable observations, never automated disqualifications.
        </p>

        <div className="space-y-2">
          {scorecard.integrity_notes.map((note, i) => (
            <div key={i} className="p-3 bg-neutral-50 border border-neutral-200 rounded-xs text-xs text-neutral-800 flex items-start gap-2.5">
              <span className="w-2 h-2 rounded-xs bg-emerald-600 mt-1.5 shrink-0" />
              <span>{note}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Per-Question Multimodal Metric Deep Dive (Company PRD Inspection Section) */}
      <div className="bg-white border border-neutral-200 rounded-xs p-6 sm:p-8 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-neutral-200 mb-6">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider bg-neutral-100 text-neutral-900 border border-neutral-300">
                Company Deep Dive
              </span>
              <h2 className="text-base font-bold text-neutral-900">Per-Question Multimodal Inspection</h2>
            </div>
            <p className="text-xs text-neutral-500 mt-0.5">
              Detailed performance analysis across Text Rubrics, Voice Prosody, Video Framing, and 5-Head Ensemble Uncertainty for each question.
            </p>
          </div>

          {/* Question Navigation Tabs */}
          {questionsList.length > 0 && (
            <div className="flex items-center gap-1.5 bg-neutral-100 p-1 rounded-xs border border-neutral-200 overflow-x-auto">
              {questionsList.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => setSelectedQuestionIdx(idx)}
                  className={`px-3 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                    selectedQuestionIdx === idx
                      ? 'bg-white text-neutral-900 border border-neutral-300 shadow-xs'
                      : 'text-neutral-600 hover:text-neutral-900'
                  }`}
                >
                  Q{idx + 1}: {q.stage_name || `Question ${idx + 1}`}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Active Question Deep Inspection View */}
        {activeQuestion && (
          <div className="space-y-6">
            {/* Question Header & Fused Score Banner */}
            <div className="bg-neutral-50 border border-neutral-200 rounded-xs p-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
              <div className="md:col-span-8 space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-xs text-[10px] font-bold uppercase tracking-wider bg-white border border-neutral-300 text-neutral-700">
                    Stage: {activeQuestion.stage_name}
                  </span>
                  <span className="text-xs font-semibold text-neutral-500">
                    Dimension: {activeQuestion.targeted_dimension}
                  </span>
                </div>
                <h3 className="text-base font-bold text-neutral-900 leading-snug">
                  "{activeQuestion.question_text}"
                </h3>
                <div className="flex flex-wrap gap-1 mt-1">
                  <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider mr-1">
                    Target Concepts:
                  </span>
                  {activeQuestion.expected_concepts.map((concept, ci) => (
                    <span
                      key={ci}
                      className="text-[10px] px-2 py-0.5 rounded-xs bg-white border border-neutral-200 text-neutral-700 font-mono"
                    >
                      {concept}
                    </span>
                  ))}
                </div>
              </div>

              {/* Fused Question Score Badge */}
              <div className="md:col-span-4 bg-white border border-neutral-200 rounded-xs p-5 text-center shadow-xs">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block mb-1">
                  Question Fused Score
                </span>
                <div className="flex items-baseline justify-center gap-1.5">
                  <span className="text-3xl font-extrabold text-neutral-900">{activeQuestion.fused_score}</span>
                  <span className="text-neutral-400 font-medium text-xs">/ 5.0</span>
                </div>
                <span className="text-xs font-mono font-medium text-neutral-900 block mt-0.5">
                  Calibrated CI: {activeQuestion.overall_ci}
                </span>
              </div>
            </div>

            {/* Candidate Transcript & Audio Answer Player */}
            <div className="bg-white border border-neutral-200 rounded-xs p-6 shadow-xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                  <FileText className="w-4 h-4 text-neutral-900" />
                  Candidate Verbal Answer Transcript
                </span>

                {/* Candidate Audio Clip Player */}
                <button
                  onClick={() => handlePlayClip(999 + selectedQuestionIdx, (activeQuestion as any)?.answer_id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xs border text-xs font-bold uppercase tracking-wider transition-colors shadow-xs ${
                    activeAudioPlaying === 999 + selectedQuestionIdx
                      ? 'bg-neutral-900 text-white border-neutral-900 animate-pulse'
                      : 'bg-neutral-100 text-neutral-900 border-neutral-300 hover:bg-neutral-100'
                  }`}
                >
                  <Volume2 className="w-4 h-4" />
                  <span>
                    {activeAudioPlaying === 999 + selectedQuestionIdx
                      ? 'Playing Candidate Recording...'
                      : `Listen to Answer Audio (${Math.round(activeQuestion.audio_duration_seconds)}s)`}
                  </span>
                </button>
              </div>

              <p className="text-xs text-neutral-800 bg-neutral-50 p-4 rounded-xs border border-neutral-200 leading-relaxed italic font-serif">
                "{activeQuestion.candidate_transcript}"
              </p>
            </div>

            {/* Multimodal Metric Grid: Text, Voice, Video & Counterfactuals */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* 1. Text & Rubric Metrics */}
              <div className="bg-neutral-50 border border-neutral-200 rounded-xs p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-neutral-900" />
                    Text & Rubric
                  </span>
                  <span className="text-xs font-mono font-bold text-neutral-900">
                    {activeQuestion.text_metrics.average_score} / 5.0
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  {activeQuestion.text_metrics.rubric_items.map((item, idx) => (
                    <div key={idx} className="bg-white p-3.5 rounded-xs border border-neutral-200 space-y-1">
                      <div className="flex justify-between font-semibold text-neutral-900">
                        <span>{item.criterion_name}</span>
                        <span className="font-mono text-neutral-900 font-bold">{item.score} / 5</span>
                      </div>
                      <p className="text-[11px] text-neutral-600 leading-snug">"{item.evidence}"</p>
                      <p className="text-[10px] text-neutral-400">{item.missing_elements}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 2. Voice & Speech Delivery Metrics */}
              <div className="bg-neutral-50 border border-neutral-200 rounded-xs p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                    <Volume2 className="w-4 h-4 text-neutral-900" />
                    Voice & Prosody
                  </span>
                  <span className="text-xs font-mono font-bold text-neutral-900">
                    {activeQuestion.voice_metrics.speaking_rate_wpm} WPM
                  </span>
                </div>

                <div className="bg-white p-4 rounded-xs border border-neutral-200 space-y-2.5 text-xs">
                  <div className="flex justify-between">
                    <span className="text-neutral-600">Pacing Cadence:</span>
                    <span
                      className={`font-bold ${
                        activeQuestion.voice_metrics.speaking_rate_wpm >= 125 &&
                        activeQuestion.voice_metrics.speaking_rate_wpm <= 160
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {activeQuestion.voice_metrics.status}
                    </span>
                  </div>

                  <div className="flex justify-between font-mono">
                    <span className="text-neutral-600 font-sans">Articulation Rate:</span>
                    <span className="font-bold text-neutral-900">
                      {activeQuestion.voice_metrics.articulation_rate_wpm} WPM
                    </span>
                  </div>

                  <div className="flex justify-between font-mono">
                    <span className="text-neutral-600 font-sans">Pause Intervals:</span>
                    <span className="text-neutral-900">
                      {activeQuestion.voice_metrics.pause_count} pauses (avg {activeQuestion.voice_metrics.average_pause_sec}s)
                    </span>
                  </div>

                  <div className="flex justify-between font-mono">
                    <span className="text-neutral-600 font-sans">Filler Words:</span>
                    <span
                      className={`font-bold ${
                        activeQuestion.voice_metrics.filler_count <= 2 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {activeQuestion.voice_metrics.filler_count} detected
                    </span>
                  </div>
                </div>

                {/* Counterfactual Marginal Delta */}
                <div className="bg-neutral-100/60 p-3.5 rounded-xs border border-neutral-300 text-xs">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-950 block mb-1">
                    Marginal Modality Deltas (D2)
                  </span>
                  <div className="flex justify-between font-mono text-[11px] text-neutral-700">
                    <span>Voice Contribution:</span>
                    <span className="font-bold text-neutral-900">
                      {activeQuestion.counterfactual_deltas.marginal_voice_contribution >= 0
                        ? `+${activeQuestion.counterfactual_deltas.marginal_voice_contribution}`
                        : activeQuestion.counterfactual_deltas.marginal_voice_contribution}
                    </span>
                  </div>
                </div>
              </div>

              {/* 3. Video, Presentation & Integrity */}
              <div className="bg-neutral-50 border border-neutral-200 rounded-xs p-5 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200">
                  <span className="text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4 text-neutral-900" />
                    Video & Integrity
                  </span>
                  <span className="text-[10px] font-semibold text-neutral-400">Descriptive</span>
                </div>

                <div className="bg-white p-4 rounded-xs border border-neutral-200 space-y-2 text-xs">
                  <div className="flex justify-between font-mono">
                    <span className="text-neutral-600 font-sans">Framing Stability:</span>
                    <span className="font-bold text-neutral-900">
                      {Math.round(activeQuestion.video_metrics.framing_stability * 100)}%
                    </span>
                  </div>

                  <div className="flex justify-between font-mono">
                    <span className="text-neutral-600 font-sans">Gaze-at-Camera:</span>
                    <span className="font-bold text-neutral-900">
                      {Math.round(activeQuestion.video_metrics.gaze_at_camera_ratio * 100)}%
                    </span>
                  </div>

                  <p className="text-[11px] text-neutral-500 pt-1 border-t border-neutral-100">
                    {activeQuestion.video_metrics.descriptive_notes}
                  </p>
                </div>

                {/* Integrity Events */}
                <div className="bg-white p-3.5 rounded-xs border border-neutral-200 text-xs space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400 block">
                    Telemetry During Response
                  </span>
                  <div className="flex justify-between text-neutral-700">
                    <span>Tab Blurs / Focus Losses:</span>
                    <span className="font-mono font-bold text-neutral-900">
                      {activeQuestion.integrity_signals.tab_blurs}
                    </span>
                  </div>
                  <div className="flex justify-between text-neutral-700">
                    <span>Editor Pastes:</span>
                    <span className="font-mono font-bold text-neutral-900">
                      {activeQuestion.integrity_signals.pastes}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Benchmark Model Exemplar Comparison Bar */}
            <div className="bg-neutral-100 border border-neutral-300 rounded-xs p-5 sm:p-6 shadow-xs space-y-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-950 block">
                Target Benchmark Exemplar Standard
              </span>
              <p className="text-xs leading-relaxed text-neutral-800 font-serif">
                {activeQuestion.benchmark_exemplar}
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};


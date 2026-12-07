import React, { useState, useEffect } from 'react';
import { Briefcase, Sparkles, Link2, Plus, Clock, Copy, Check, ArrowRight, ShieldAlert, BarChart3, Loader2 } from 'lucide-react';
import { ApiService } from '../services/api';
import { RoleData, DraftRubricResult, InviteData } from '../types';

interface RecruiterPageProps {
  onViewScorecard: (sessionId: string) => void;
}

export const RecruiterPage: React.FC<RecruiterPageProps> = ({ onViewScorecard }) => {
  const [roles, setRoles] = useState<RoleData[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isDrafting, setIsDrafting] = useState<boolean>(false);
  const [isCreating, setIsCreating] = useState<boolean>(false);

  // Form State
  const [jobTitle, setJobTitle] = useState<string>('Senior Backend Infrastructure Engineer');
  const [jdText, setJdText] = useState<string>(
    'We are looking for a senior backend engineer to lead microservices reliability, troubleshoot intermittent network timeout retry storms, and build high-throughput payment reconciliation systems.'
  );
  const [scenarioType, setScenarioType] = useState<string>('S1');
  const [durationMinutes, setDurationMinutes] = useState<number>(20);
  const [deliveryWeight, setDeliveryWeight] = useState<number>(0.20);
  const [draftResult, setDraftResult] = useState<DraftRubricResult | null>(null);

  // Invite modal state
  const [activeInviteRole, setActiveInviteRole] = useState<RoleData | null>(null);
  const [generatedInvite, setGeneratedInvite] = useState<InviteData | null>(null);
  const [candidateEmail, setCandidateEmail] = useState<string>('');
  const [isCopied, setIsCopied] = useState<boolean>(false);

  useEffect(() => {
    loadRoles();
  }, []);

  const loadRoles = async () => {
    setIsLoading(true);
    try {
      const data = await ApiService.getRoles();
      setRoles(data);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleDraftRubric = async () => {
    if (!jobTitle || !jdText) return;
    setIsDrafting(true);
    try {
      const res = await ApiService.draftRubric({
        job_title: jobTitle,
        jd_text: jdText,
        scenario_type: scenarioType
      });
      setDraftResult(res);
      setDeliveryWeight(res.delivery_weight);
    } catch (err) {
      console.error(err);
    } finally {
      setIsDrafting(false);
    }
  };

  const handleCreateRole = async () => {
    setIsCreating(true);
    try {
      const newRole = await ApiService.createRole({
        title: jobTitle,
        jd_text: jdText,
        scenario_type: scenarioType,
        duration_minutes: durationMinutes,
        video_enabled: true,
        delivery_weight: deliveryWeight,
        presentation_weight: 0.0,
        criteria: draftResult?.dimensions || []
      });
      setRoles((prev) => [newRole, ...prev]);
      alert(`Role "${newRole.title}" created successfully with rubric!`);
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleGenerateInvite = async () => {
    if (!activeInviteRole) return;
    try {
      const inv = await ApiService.createInvite(activeInviteRole.id, {
        candidate_email: candidateEmail || undefined,
        expiry_days: 14
      });
      setGeneratedInvite(inv);
    } catch (err) {
      console.error(err);
    }
  };

  const handleCopyLink = () => {
    if (!generatedInvite) return;
    const fullUrl = `${window.location.origin}${generatedInvite.invite_url}`;
    navigator.clipboard.writeText(fullUrl);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <div className="widescreen-container py-10 space-y-8 font-sans">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-neutral-200">
        <div>
          <h1 className="text-3xl font-extrabold text-neutral-900 tracking-tight">Recruiter Role Builder & Invites</h1>
          <p className="text-xs sm:text-sm text-neutral-500 mt-1">
            Draft AI rubrics from Job Descriptions, configure scenario simulations (S1-S3, N1-N3), and generate single-use candidate invite links.
          </p>
        </div>
        <button
          onClick={() => onViewScorecard('prism-demo-session-s1')}
          className="flex items-center gap-2 px-5 py-2.5 rounded-xs text-xs font-bold uppercase tracking-wider bg-neutral-100 border border-neutral-300 text-neutral-900 hover:bg-neutral-100 transition-colors shadow-xs"
        >
          <BarChart3 className="w-4 h-4 text-neutral-900" />
          <span>View Demo Recruiter Scorecard</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Role Builder Form */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-xs p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex items-center gap-2 pb-3 border-b border-neutral-200">
            <Briefcase className="w-4 h-4 text-neutral-900" />
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">Create New Interview Role</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-800 mb-1.5">Job Title</label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              className="w-full text-xs border border-neutral-300 rounded-xs px-3.5 py-2.5 bg-white focus:outline-hidden focus:ring-2 focus:ring-neutral-700"
              placeholder="e.g. Distributed Systems Engineer"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-neutral-800">Job Description (JD Text)</label>
              <button
                onClick={handleDraftRubric}
                disabled={isDrafting || !jdText}
                className="flex items-center gap-1.5 text-xs text-neutral-900 hover:text-neutral-950 font-semibold disabled:opacity-50"
              >
                {isDrafting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
                <span>Draft Rubric with AI</span>
              </button>
            </div>
            <textarea
              value={jdText}
              onChange={(e) => setJdText(e.target.value)}
              rows={4}
              className="w-full text-xs border border-neutral-300 rounded-xs p-3 bg-white focus:outline-hidden focus:ring-2 focus:ring-neutral-700 resize-none leading-relaxed"
              placeholder="Paste job description requirements, technical stack, or consultative competencies..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1.5">Scenario Type</label>
              <select
                value={scenarioType}
                onChange={(e) => setScenarioType(e.target.value)}
                className="w-full text-xs border border-neutral-300 rounded-xs px-3 py-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-neutral-700"
              >
                <option value="S1">S1: Failing Service (Code Fix)</option>
                <option value="S2">S2: Pull Request Review</option>
                <option value="S3">S3: Teammate Incident Triage</option>
                <option value="N1">N1: Angry Customer (Late Refund)</option>
                <option value="N2">N2: Hesitant Parent (Screen Time)</option>
                <option value="N3">N3: Difficult Colleague (Handoff)</option>
                <option value="standard">Standard Domain Q&A</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1.5">Duration</label>
              <select
                value={durationMinutes}
                onChange={(e) => setDurationMinutes(Number(e.target.value))}
                className="w-full text-xs border border-neutral-300 rounded-xs px-3 py-2 bg-white focus:outline-hidden focus:ring-2 focus:ring-neutral-700"
              >
                <option value={15}>15 Minutes</option>
                <option value={20}>20 Minutes</option>
                <option value={30}>30 Minutes</option>
                <option value={45}>45 Minutes</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-neutral-800 mb-1.5">
                Delivery Weight ({Math.round(deliveryWeight * 100)}%)
              </label>
              <input
                type="range"
                min="0.0"
                max="0.4"
                step="0.05"
                value={deliveryWeight}
                onChange={(e) => setDeliveryWeight(Number(e.target.value))}
                className="w-full accent-neutral-900 mt-2"
              />
            </div>
          </div>

          {/* AI Generated Rubric Preview */}
          {draftResult && (
            <div className="p-4 bg-neutral-50 border border-neutral-200 rounded-xs space-y-3">
              <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-900 block">
                AI Drafted Rubric Dimensions ({draftResult.dimensions.length} criteria)
              </span>
              <div className="space-y-2">
                {draftResult.dimensions.map((dim, i) => (
                  <div key={i} className="p-2.5 bg-white border border-neutral-200 rounded-xs text-xs flex items-center justify-between">
                    <div>
                      <span className="font-semibold text-neutral-900">{dim.criterion_name}</span>
                      <p className="text-[11px] text-neutral-500">{dim.description}</p>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700">
                      Weight: {dim.weight}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <button
            onClick={handleCreateRole}
            disabled={isCreating}
            className="flex items-center gap-2 px-6 py-3 rounded-xs text-xs font-bold uppercase tracking-wider bg-neutral-900 text-white hover:bg-neutral-900 shadow-xs disabled:opacity-50 transition-all"
          >
            {isCreating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
            <span>Save & Publish Role</span>
          </button>
        </div>

        {/* Right Column: Roles & Invite Links */}
        <div className="lg:col-span-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
            <h2 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">Active Interview Roles</h2>
            <span className="text-xs font-mono font-bold text-neutral-500">{roles.length} roles</span>
          </div>

          {isLoading ? (
            <div className="p-8 text-center text-neutral-400">Loading roles...</div>
          ) : (
            <div className="space-y-4">
              {roles.map((r) => (
                <div key={r.id} className="p-5 bg-white border border-neutral-200 rounded-xs shadow-xs space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="text-sm font-bold text-neutral-900">{r.title}</h3>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-xs bg-neutral-100 text-neutral-900 border border-neutral-300">
                          {r.scenario_type}
                        </span>
                        <span className="text-[10px] text-neutral-500 font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {r.duration_minutes}m
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => {
                        setActiveInviteRole(r);
                        setGeneratedInvite(null);
                      }}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-bold uppercase tracking-wider bg-neutral-100 text-neutral-800 hover:bg-neutral-100 hover:text-neutral-900 border border-neutral-200 transition-colors"
                    >
                      <Link2 className="w-3.5 h-3.5 text-neutral-900" />
                      <span>Invite</span>
                    </button>
                  </div>
                  <p className="text-xs text-neutral-600 line-clamp-2 leading-relaxed">{r.jd_text}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Invite Modal */}
      {activeInviteRole && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-xs border border-neutral-200 shadow-xl max-w-md w-full p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-neutral-200">
              <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">Generate Candidate Invite Link</h3>
              <button onClick={() => setActiveInviteRole(null)} className="text-neutral-400 hover:text-neutral-700 text-base">✕</button>
            </div>
            <p className="text-xs text-neutral-500">Role: <strong className="text-neutral-900">{activeInviteRole.title}</strong></p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-neutral-700 mb-1">Candidate Email (Optional)</label>
                <input
                  type="email"
                  value={candidateEmail}
                  onChange={(e) => setCandidateEmail(e.target.value)}
                  placeholder="candidate@example.com"
                  className="w-full text-xs border border-neutral-300 rounded-xs px-3.5 py-2.5 bg-white outline-none focus:border-neutral-700"
                />
              </div>

              {!generatedInvite ? (
                <button
                  onClick={handleGenerateInvite}
                  className="w-full py-3 rounded-xs bg-neutral-900 text-white font-bold text-xs uppercase tracking-wider hover:bg-neutral-900 shadow-xs"
                >
                  Generate Single-Use Link
                </button>
              ) : (
                <div className="p-4 bg-neutral-100/50 border border-neutral-300 rounded-xs space-y-2">
                  <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">Invite Ready (Valid for 14 Days)</span>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      readOnly
                      value={`${window.location.origin}${generatedInvite.invite_url}`}
                      className="w-full text-xs bg-white border border-neutral-300 rounded-xs px-3 py-2 font-mono"
                    />
                    <button
                      onClick={handleCopyLink}
                      className="p-2 bg-neutral-900 text-white rounded-xs hover:bg-neutral-900"
                      title="Copy"
                    >
                      {isCopied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

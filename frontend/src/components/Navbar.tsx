import React from 'react';
import {
  LayoutDashboard,
  Briefcase,
  ShieldAlert,
  BarChart3,
  Lock,
  Sparkles,
  ArrowLeftRight,
  GraduationCap,
  Award,
  Users
} from 'lucide-react';
import { HealthResponse, User } from '../types';

export type UserRole = 'candidate' | 'recruiter' | 'reviewer' | 'admin';

interface NavbarProps {
  currentPage: string;
  onNavigate: (page: string) => void;
  health: HealthResponse | null;
  hasActiveSession: boolean;
  hasActiveReport: boolean;
  activeRole: UserRole;
  onSelectRole: (role: UserRole) => void;
  reviewQueueCount: number;
  currentUser?: User | null;
  onSwitchPortal?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentPage,
  onNavigate,
  activeRole,
  reviewQueueCount,
  currentUser,
  onSwitchPortal,
}) => {
  const navBtnClass = (isActive: boolean) =>
    `flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
      isActive
        ? 'bg-white text-indigo-600 shadow-xs border border-slate-200/80'
        : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
    }`;

  return (
    <header className="sticky top-0 z-40 glass-nav">
      <div className="widescreen-container h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <div
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
          title="Return to PRISM Landing Page"
        >
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-600 flex items-center justify-center text-white shadow-sm shadow-indigo-500/20 group-hover:scale-105 transition-transform">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-slate-900 text-base tracking-tight">
                PRISM
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-600 border border-indigo-200/70">
                AI Suite
              </span>
            </div>
          </div>
        </div>

        {/* Centered Pill Navigation (Hirebyte-inspired) */}
        <nav className="hidden lg:flex items-center gap-1 bg-slate-100/80 p-1 rounded-full border border-slate-200/70">
          {activeRole === 'candidate' && (
            <>
              <button onClick={() => onNavigate('dashboard')} className={navBtnClass(currentPage === 'dashboard')}>
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Overview & Tracks</span>
              </button>

              <button onClick={() => onNavigate('my_interviews')} className={navBtnClass(currentPage === 'my_interviews')}>
                <Award className="w-3.5 h-3.5 text-indigo-500" />
                <span>My Interviews</span>
              </button>

              <button onClick={() => onNavigate('mock_practice')} className={navBtnClass(currentPage === 'mock_practice')}>
                <Sparkles className="w-3.5 h-3.5 text-violet-500" />
                <span>Mock Studio</span>
              </button>

              <button onClick={() => onNavigate('interviewer_studio')} className={navBtnClass(currentPage === 'interviewer_studio')}>
                <Users className="w-3.5 h-3.5" />
                <span>Interviewer Studio</span>
              </button>
            </>
          )}

          {activeRole === 'recruiter' && (
            <>
              <button onClick={() => onNavigate('interviewer_studio')} className={navBtnClass(currentPage === 'interviewer_studio')}>
                <Users className="w-3.5 h-3.5 text-indigo-500" />
                <span>Interviewer Studio</span>
              </button>

              <button onClick={() => onNavigate('recruiter')} className={navBtnClass(currentPage === 'recruiter')}>
                <Briefcase className="w-3.5 h-3.5" />
                <span>Role Builder & Invites</span>
              </button>

              <button onClick={() => onNavigate('scorecard')} className={navBtnClass(currentPage === 'scorecard')}>
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Recruiter Scorecard</span>
              </button>

              <button onClick={() => onNavigate('dashboard')} className={navBtnClass(currentPage === 'dashboard')}>
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Candidate View</span>
              </button>
            </>
          )}

          {activeRole === 'reviewer' && (
            <button onClick={() => onNavigate('reviewer')} className={navBtnClass(currentPage === 'reviewer')}>
              <ShieldAlert className="w-3.5 h-3.5 text-indigo-500" />
              <span>Review Queue</span>
              {reviewQueueCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 text-indigo-700 font-bold">
                  {reviewQueueCount}
                </span>
              )}
            </button>
          )}

          {activeRole === 'admin' && (
            <>
              <button onClick={() => onNavigate('eval_dashboard')} className={navBtnClass(currentPage === 'eval_dashboard')}>
                <BarChart3 className="w-3.5 h-3.5" />
                <span>Agreement & ICC</span>
              </button>
              <button onClick={() => onNavigate('admin_privacy')} className={navBtnClass(currentPage === 'admin_privacy')}>
                <Lock className="w-3.5 h-3.5" />
                <span>Privacy & Audit</span>
              </button>
            </>
          )}
        </nav>

        {/* Right User & Status Pill */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-slate-200/80 text-xs font-medium text-slate-700 shadow-2xs">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-semibold text-slate-900">
              {currentUser?.display_name || (activeRole === 'candidate' ? 'Alex Chen' : 'Sarah Jenkins')}
            </span>
            <span className="text-slate-300">•</span>
            <span className="text-[11px] text-indigo-600 font-semibold capitalize">{activeRole}</span>
          </div>

          {onSwitchPortal && (
            <button
              onClick={onSwitchPortal}
              className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-indigo-600 bg-white hover:bg-indigo-50/70 border border-slate-200/90 rounded-xl transition-all shadow-2xs"
              title="Switch Portal or Return to Landing Page"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden sm:inline">Switch Portal</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

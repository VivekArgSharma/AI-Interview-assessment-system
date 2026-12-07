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
    `flex items-center gap-1.5 px-3 py-1.5 rounded-xs text-xs font-medium transition-all ${
      isActive
        ? 'bg-neutral-950 text-white'
        : 'text-neutral-600 hover:text-neutral-950 hover:bg-neutral-100'
    }`;

  return (
    <header className="sticky top-0 z-40 glass-nav">
      <div className="widescreen-container h-14 flex items-center justify-between gap-4">
        {/* Brand */}
        <div
          onClick={() => onNavigate('landing')}
          className="flex items-center gap-2.5 cursor-pointer group select-none shrink-0"
          title="Return to PRISM Landing Page"
        >
          <div className="w-6 h-6 bg-neutral-950 text-white flex items-center justify-center rounded-xs group-hover:bg-neutral-800 transition-colors">
            <span className="font-mono text-[11px] font-bold">P</span>
          </div>
          <span className="font-display font-bold text-neutral-950 text-base tracking-tight">
            prism
          </span>
          <span className="hidden sm:inline-block font-mono text-[10px] px-1.5 py-0.5 border border-neutral-200 bg-neutral-50 text-neutral-500">
            AI_SUITE
          </span>
        </div>

        {/* Centered Navigation */}
        <nav className="hidden lg:flex items-center gap-1 border border-neutral-200 bg-white p-1 rounded-xs">
          {activeRole === 'candidate' && (
            <>
              <button onClick={() => onNavigate('dashboard')} className={navBtnClass(currentPage === 'dashboard')}>
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Overview & Tracks</span>
              </button>

              <button onClick={() => onNavigate('my_interviews')} className={navBtnClass(currentPage === 'my_interviews')}>
                <Award className="w-3.5 h-3.5" />
                <span>My Interviews</span>
              </button>

              <button onClick={() => onNavigate('mock_practice')} className={navBtnClass(currentPage === 'mock_practice')}>
                <Sparkles className="w-3.5 h-3.5" />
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
                <Users className="w-3.5 h-3.5" />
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
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Review Queue</span>
              {reviewQueueCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-xs text-[10px] bg-neutral-200 text-neutral-900 font-mono font-bold">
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
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-2 px-3 py-1 bg-white border border-neutral-200 rounded-xs text-xs text-neutral-700">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
            <span className="font-medium text-neutral-950">
              {currentUser?.display_name || (activeRole === 'candidate' ? 'Alex Chen' : 'Sarah Jenkins')}
            </span>
            <span className="text-neutral-300">|</span>
            <span className="font-mono text-[10px] text-neutral-500 uppercase">{activeRole}</span>
          </div>

          {onSwitchPortal && (
            <button
              onClick={onSwitchPortal}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-neutral-700 hover:text-neutral-950 bg-white hover:bg-neutral-50 border border-neutral-200 rounded-xs transition-colors"
              title="Switch Portal or Return to Landing Page"
            >
              <ArrowLeftRight className="w-3.5 h-3.5 text-neutral-500" />
              <span className="hidden sm:inline">Switch Portal</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

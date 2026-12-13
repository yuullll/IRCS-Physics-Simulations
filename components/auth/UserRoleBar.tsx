'use client';

import React, { useState, useEffect, useRef, useSyncExternalStore } from 'react';
import { UserProfile, formatRoleLabel } from '@/lib/types/lab';
import {
  ChevronDown,
  LogIn,
  LogOut,
  ShieldCheck,
  GraduationCap,
  Settings,
  Shield,
  Users,
  Lock,
} from 'lucide-react';

interface UserRoleBarProps {
  currentUser: UserProfile;
  isLoggedIn: boolean;
  onOpenAuthModal: () => void;
  onLogout: () => void;
  onOpenAccountModal: () => void;
  onOpenAdminPanel?: () => void;
  onOpenTeacherPanel?: () => void;
  pendingAdminRequestCount?: number;
  course?: 'mechanics' | 'em';
  isUnitSelectionTheme?: boolean;
}

const emptySubscribe = () => () => {};

export const UserRoleBar: React.FC<UserRoleBarProps> = ({
  currentUser,
  isLoggedIn,
  onOpenAuthModal,
  onLogout,
  onOpenAccountModal,
  onOpenAdminPanel,
  onOpenTeacherPanel,
  pendingAdminRequestCount = 0,
  course = 'em',
  isUnitSelectionTheme = false,
}) => {
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement | null>(null);
  const isMechanics = course === 'mechanics';

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    if (dropdownOpen) {
      document.addEventListener('mousedown', handleOutsideClick);
    }
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
    };
  }, [dropdownOpen]);

  // Deterministic SSR render defaults to Guest until client session hydrates
  const activeLoggedIn = mounted && isLoggedIn && currentUser.role !== 'guest';

  if (!activeLoggedIn) {
    return (
      <div className="inline-flex items-center space-x-1.5 text-xs">
        <span className="hidden sm:inline-flex items-center px-2 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[10px] font-mono uppercase tracking-wider text-slate-400">
          Guest
        </span>
        <button
          onClick={onOpenAuthModal}
          className={`px-3 py-1.5 rounded-xl border transition flex items-center space-x-1.5 font-semibold text-xs shadow-sm cursor-pointer ${
            isUnitSelectionTheme
              ? isMechanics
                ? 'bg-[#0f1f25]/90 hover:bg-[#142a32] border-emerald-400/40 text-emerald-300 hover:text-emerald-200'
                : 'bg-[#101d35]/90 hover:bg-[#162746] border-sky-400/40 text-sky-300 hover:text-sky-200'
              : `bg-slate-900/90 hover:bg-slate-800 ${
                  isMechanics
                    ? 'border-emerald-500/50 text-emerald-400 hover:text-emerald-300'
                    : 'border-cyan-500/50 text-cyan-400 hover:text-cyan-300'
                }`
          }`}
          title="Sign in or register an account to save scenes and lab reports"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span>Sign In / Sign Up</span>
        </button>
      </div>
    );
  }

  const roleBadgeClass =
    currentUser.role === 'super_admin'
      ? 'bg-violet-950 text-violet-300 border border-violet-500/50'
      : currentUser.role === 'admin'
      ? 'bg-indigo-950 text-indigo-300 border border-indigo-500/50'
      : currentUser.role === 'instructor'
      ? 'bg-amber-950 text-amber-400 border border-amber-800/60'
      : isMechanics
      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
      : 'bg-cyan-950 text-cyan-400 border border-cyan-800/60';

  return (
    <div ref={menuRef} className="relative inline-flex items-center space-x-2 text-xs">
      <button
        onClick={() => setDropdownOpen(prev => !prev)}
        className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-slate-200 transition shadow-sm border cursor-pointer ${
          isUnitSelectionTheme
            ? isMechanics
              ? 'bg-[#0f1f25]/85 hover:bg-[#142a32] border-slate-700/60 hover:border-emerald-400/45'
              : 'bg-[#101d35]/85 hover:bg-[#162746] border-slate-700/60 hover:border-sky-400/45'
            : `bg-slate-950/80 hover:bg-slate-800 border-slate-700/80 ${
                isMechanics ? 'hover:border-emerald-500/60' : 'hover:border-cyan-500/60'
              }`
        }`}
        title="Manage account settings, change password, or sign out"
      >
        <span className="text-base leading-none">{currentUser.avatar}</span>
        <div className="flex items-center space-x-1.5 text-left">
          <span className="font-semibold text-white tracking-tight">{currentUser.name}</span>
          <span className="text-slate-500">·</span>
          <span
            className={`font-semibold uppercase text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1 ${roleBadgeClass}`}
          >
            {(currentUser.role === 'admin' || currentUser.role === 'super_admin') && (
              <Shield className="w-2.5 h-2.5" />
            )}
            {currentUser.role === 'instructor' && <GraduationCap className="w-2.5 h-2.5" />}
            <span>{formatRoleLabel(currentUser.role)}</span>
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-slate-400 transition-transform ${
            dropdownOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {dropdownOpen && (
        <div
          className={`absolute right-0 top-full mt-2 w-72 border rounded-2xl shadow-2xl py-2 z-50 animate-fadeIn text-slate-200 backdrop-blur-2xl ${
            isUnitSelectionTheme
              ? isMechanics
                ? 'bg-[#0b171b]/95 border-slate-700/60'
                : 'bg-[#0c1528]/95 border-slate-700/60'
              : isMechanics
              ? 'bg-[#040e0b]/95 border-emerald-500/25'
              : 'bg-[#080e1e]/95 border-white/15'
          }`}
        >
          <div className="px-3.5 py-1.5 border-b border-white/10 flex items-center justify-between text-[10px] uppercase font-bold text-slate-400 tracking-wider">
            <span>Authenticated Cloud Session</span>
            <span className="text-emerald-400 font-mono">● ACTIVE</span>
          </div>

          <div className="px-3.5 py-3 border-b border-white/10 bg-white/[0.02] space-y-1">
            <div className="font-bold text-white text-sm flex items-center gap-2">
              <span className="text-base">{currentUser.avatar}</span>
              <span className="truncate">{currentUser.name}</span>
            </div>
            <div className="text-[11px] text-slate-400 font-mono truncate">{currentUser.email}</div>
            {currentUser.className && (
              <div className="text-[10px] text-slate-400 flex items-center gap-1 pt-0.5">
                <ShieldCheck
                  className={`w-3 h-3 ${isMechanics ? 'text-emerald-400' : 'text-cyan-400'}`}
                />
                <span className="truncate">{currentUser.className}</span>
              </div>
            )}
          </div>

          <div className="p-2 space-y-1">
            <button
              onClick={() => {
                setDropdownOpen(false);
                onOpenAccountModal();
              }}
              className="w-full px-3 py-2 rounded-xl hover:bg-white/10 text-left text-xs font-medium text-slate-200 flex items-center justify-between transition"
            >
              <span className="flex items-center gap-2">
                <Settings className="w-3.5 h-3.5 text-cyan-400" />
                <span>Account &amp; Change Password</span>
              </span>
              <Lock className="w-3 h-3 text-slate-500" />
            </button>

            {currentUser.role === 'instructor' && onOpenTeacherPanel && (
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  onOpenTeacherPanel();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-amber-500/15 text-left text-xs font-medium text-amber-300 flex items-center gap-2 transition"
              >
                <Users className="w-3.5 h-3.5 text-amber-400" />
                <span>Open Teacher Class Panel</span>
              </button>
            )}

            {(currentUser.role === 'admin' || currentUser.role === 'super_admin') &&
              onOpenAdminPanel && (
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    onOpenAdminPanel();
                  }}
                  className="w-full px-3 py-2 rounded-xl hover:bg-violet-500/15 text-left text-xs font-semibold text-violet-300 flex items-center justify-between transition"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-violet-400" />
                    <span>Administrator Control Panel</span>
                  </span>
                  {currentUser.role === 'super_admin' && pendingAdminRequestCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 font-mono font-bold text-[10px]">
                      {pendingAdminRequestCount}
                    </span>
                  )}
                </button>
              )}
          </div>

          <div className="pt-1.5 mt-0.5 border-t border-white/10 px-2">
            <button
              onClick={() => {
                setDropdownOpen(false);
                onLogout();
              }}
              className="w-full px-3 py-2 rounded-xl bg-white/[0.03] hover:bg-rose-950/60 text-slate-300 hover:text-rose-300 border border-white/10 text-xs font-semibold flex items-center justify-center gap-2 transition"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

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
  void isUnitSelectionTheme;

  if (!activeLoggedIn) {
    return (
      <div className="inline-flex items-center space-x-1.5 text-xs">
        <span className="hidden sm:inline-flex items-center px-2 py-1 rounded-lg bg-white/[0.03] border border-white/[0.07] text-[10px] font-tech uppercase tracking-wider text-[#8e9595]">
          Guest
        </span>
        <button
          onClick={onOpenAuthModal}
          className={`px-3 py-1.5 rounded-xl border transition flex items-center space-x-1.5 font-medium text-xs shadow-sm cursor-pointer ${
            isMechanics
              ? 'bg-transparent hover:bg-white/[0.05] border-[#7fd1b9]/30 text-[#b2e6d6] hover:text-white'
              : 'bg-transparent hover:bg-white/[0.05] border-[#8db3f7]/30 text-[#bcd2fb] hover:text-white'
          }`}
          title="Sign in or register an account to save scenes and lab reports"
        >
          <LogIn className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sign In / Sign Up</span>
          <span className="sm:hidden">Sign in</span>
        </button>
      </div>
    );
  }

  const roleBadgeClass =
    currentUser.role === 'super_admin'
      ? 'bg-[#b1a6e6]/[0.14] text-[#d6cff7] border border-[#b1a6e6]/35'
      : currentUser.role === 'admin'
      ? 'bg-[#b1a6e6]/[0.10] text-[#ccc4f0] border border-[#b1a6e6]/28'
      : currentUser.role === 'instructor'
      ? 'bg-[#e2b872]/[0.12] text-[#ebcd98] border border-[#e2b872]/30'
      : isMechanics
      ? 'bg-[#7fd1b9]/[0.11] text-[#b2e6d6] border border-[#7fd1b9]/28'
      : 'bg-[#8db3f7]/[0.11] text-[#bcd2fb] border border-[#8db3f7]/28';

  return (
    <div ref={menuRef} className="relative inline-flex items-center space-x-2 text-xs">
      <button
        onClick={() => setDropdownOpen(prev => !prev)}
        className={`flex items-center space-x-2 px-3 py-1.5 rounded-xl text-[#e6e4de] transition shadow-sm border cursor-pointer ${
          isMechanics
            ? 'bg-transparent hover:bg-white/[0.05] border-white/[0.08] hover:border-[#7fd1b9]/35'
            : 'bg-transparent hover:bg-white/[0.05] border-white/[0.08] hover:border-[#8db3f7]/35'
        }`}
        title="Manage account settings, change password, or sign out"
      >
        <span className="text-base leading-none">{currentUser.avatar}</span>
        <div className="flex items-center space-x-1.5 text-left">
          <span className="font-medium text-[#f2efe9] tracking-tight max-w-[88px] sm:max-w-none truncate">{currentUser.name}</span>
          <span className="hidden sm:inline text-white/25">·</span>
          <span
            className={`hidden sm:flex font-tech font-medium uppercase text-[10px] px-1.5 py-0.5 rounded-md items-center gap-1 ${roleBadgeClass}`}
          >
            {(currentUser.role === 'admin' || currentUser.role === 'super_admin') && (
              <Shield className="w-2.5 h-2.5" />
            )}
            {currentUser.role === 'instructor' && <GraduationCap className="w-2.5 h-2.5" />}
            <span>{formatRoleLabel(currentUser.role)}</span>
          </span>
        </div>
        <ChevronDown
          className={`w-3.5 h-3.5 text-[#8d9393] transition-transform ${
            dropdownOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {dropdownOpen && (
        <div
          className={`absolute right-0 top-full mt-2 w-72 border rounded-2xl shadow-2xl py-2 z-50 text-[#e6e4de] backdrop-blur-2xl ${
            isMechanics
              ? 'bg-[#111715]/96 border-white/[0.08]'
              : 'bg-[#111520]/96 border-white/[0.08]'
          }`}
        >
          <div className="px-3.5 py-1.5 border-b border-white/[0.07] flex items-center justify-between text-[10px] font-tech uppercase text-[#7f8686] tracking-wider">
            <span>Cloud session</span>
            <span className={isMechanics ? 'text-[#7fd1b9]' : 'text-[#8db3f7]'}>● Active</span>
          </div>

          <div className="px-3.5 py-3 border-b border-white/[0.07] bg-white/[0.015] space-y-1">
            <div className="font-display text-[#f2efe9] text-base leading-tight flex items-center gap-2">
              <span className="text-base">{currentUser.avatar}</span>
              <span className="truncate">{currentUser.name}</span>
            </div>
            <div className="text-[11px] text-[#8d9393] font-tech truncate">{currentUser.email}</div>
            {currentUser.className && (
              <div className="text-[11px] text-[#9aa0a0] flex items-center gap-1.5 pt-0.5">
                <ShieldCheck
                  className={`w-3 h-3 ${isMechanics ? 'text-[#7fd1b9]' : 'text-[#8db3f7]'}`}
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
              className="w-full px-3 py-2 rounded-xl hover:bg-white/[0.05] text-left text-xs font-medium text-[#e6e4de] flex items-center justify-between transition cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <Settings className={`w-3.5 h-3.5 ${isMechanics ? 'text-[#7fd1b9]' : 'text-[#8db3f7]'}`} />
                <span>Account &amp; Change Password</span>
              </span>
              <Lock className="w-3 h-3 text-[#6f7676]" />
            </button>

            {currentUser.role === 'instructor' && onOpenTeacherPanel && (
              <button
                onClick={() => {
                  setDropdownOpen(false);
                  onOpenTeacherPanel();
                }}
                className="w-full px-3 py-2 rounded-xl hover:bg-[#e2b872]/[0.12] text-left text-xs font-medium text-[#ebcd98] flex items-center gap-2 transition cursor-pointer"
              >
                <Users className="w-3.5 h-3.5 text-[#e2b872]" />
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
                  className="w-full px-3 py-2 rounded-xl hover:bg-[#b1a6e6]/[0.12] text-left text-xs font-medium text-[#d6cff7] flex items-center justify-between transition cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <Shield className="w-3.5 h-3.5 text-[#b1a6e6]" />
                    <span>Administrator Control Panel</span>
                  </span>
                  {currentUser.role === 'super_admin' && pendingAdminRequestCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-[#e2b872] text-[#0b0f0e] font-tech font-bold text-[10px]">
                      {pendingAdminRequestCount}
                    </span>
                  )}
                </button>
              )}
          </div>

          <div className="pt-1.5 mt-0.5 border-t border-white/[0.07] px-2">
            <button
              onClick={() => {
                setDropdownOpen(false);
                onLogout();
              }}
              className="w-full px-3 py-2 rounded-xl bg-white/[0.025] hover:bg-[#e8917f]/[0.14] text-[#b4b9b9] hover:text-[#f0b6a9] border border-white/[0.07] hover:border-[#e8917f]/30 text-xs font-medium flex items-center justify-center gap-2 transition cursor-pointer"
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

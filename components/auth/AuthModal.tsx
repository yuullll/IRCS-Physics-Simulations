'use client';

import React, { useState } from 'react';
import { ClassSection, UserProfile } from '@/lib/types/lab';
import { getUnitThemePalette } from '@/lib/ui/unit-selection-data';
import {
  X,
  Lock,
  Mail,
  User,
  ShieldCheck,
  ArrowRight,
  LogIn,
  UserPlus,
  Clock,
  AlertCircle,
  BookOpen,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  classes: ClassSection[];
  onLogin: (
    identifier: string,
    password: string
  ) => Promise<{ ok: true; user: UserProfile } | { ok: false; error: string; code?: string }>;
  onRegister: (data: {
    username: string;
    email: string;
    password: string;
    role: 'student' | 'instructor' | 'admin';
    classId?: string;
    className?: string;
    course?: 'mechanics' | 'em';
    avatar?: string;
  }) => Promise<
    | { status: 'authenticated'; user: UserProfile }
    | { status: 'pending_admin_approval'; message: string }
    | { status: 'error'; error: string }
  >;
  course?: 'mechanics' | 'em';
}

const AVATAR_OPTIONS = ['🧑‍🎓', '👩‍🎓', '👨‍🎓', '👨‍🏫', '👩‍🏫', '🛡️', '🔬', '⚡', '⚛️', '🔭'];

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  classes,
  onLogin,
  onRegister,
  course = 'mechanics',
}) => {
  const [activeTab, setActiveTab] = useState<'login' | 'signup'>('login');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Login form
  const [loginIdentifier, setLoginIdentifier] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loginPendingNotice, setLoginPendingNotice] = useState<string | null>(null);

  // Sign up form
  const [signupUsername, setSignupUsername] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupRole, setSignupRole] = useState<'student' | 'instructor' | 'admin'>('student');
  const [signupClassId, setSignupClassId] = useState<string>(
    classes[0]?.id || (course === 'mechanics' ? 'cls_ap_mech' : 'cls_ap_em')
  );
  const [customClassName, setCustomClassName] = useState('');
  const [signupAvatar, setSignupAvatar] = useState('🧑‍🎓');
  const [signupError, setSignupError] = useState<string | null>(null);
  const [pendingAdminSuccess, setPendingAdminSuccess] = useState<string | null>(null);

  if (!isOpen) return null;
  const palette = getUnitThemePalette(course);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoginPendingNotice(null);

    if (!loginIdentifier.trim() || !loginPassword) {
      setLoginError('Please enter both your email/username and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await onLogin(loginIdentifier.trim(), loginPassword);
      if (result.ok) {
        setLoginPassword('');
        onClose();
      } else if (result.code === 'ADMIN_APPROVAL_PENDING') {
        setLoginPendingNotice(result.error);
      } else {
        setLoginError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSignupError(null);
    setPendingAdminSuccess(null);

    if (signupUsername.trim().length < 2) {
      setSignupError('Username must be at least 2 characters.');
      return;
    }
    if (!signupEmail.trim() || !signupEmail.includes('@')) {
      setSignupError('Please enter a valid email address.');
      return;
    }
    if (signupPassword.length < 8) {
      setSignupError('Password must be at least 8 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const useNewClass =
        signupRole === 'instructor' && signupClassId === '__NEW__' && customClassName.trim();
      const result = await onRegister({
        username: signupUsername.trim(),
        email: signupEmail.trim(),
        password: signupPassword,
        role: signupRole,
        classId:
          signupRole === 'admin' || signupClassId === '__NONE__' || useNewClass
            ? undefined
            : signupClassId || undefined,
        className: useNewClass ? customClassName.trim() : undefined,
        course,
        avatar: signupAvatar,
      });

      if (result.status === 'authenticated') {
        setSignupPassword('');
        onClose();
      } else if (result.status === 'pending_admin_approval') {
        setSignupPassword('');
        setPendingAdminSuccess(result.message);
      } else {
        setSignupError(result.error);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      data-course={course}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md font-ui"
    >
      <div
        className={`relative w-full max-w-md border rounded-[24px] overflow-hidden flex flex-col max-h-[92vh] backdrop-blur-2xl ${palette.modalPanelClass}`}
      >
        {/* Header */}
        <div
          className={`flex items-center justify-between px-6 py-4 border-b shrink-0 ${palette.modalHeaderClass}`}
        >
          <div className="flex items-center space-x-3">
            <div
              className={`w-9 h-9 rounded-xl border flex items-center justify-center font-display text-lg ${palette.accentPillClass}`}
            >
              Φ
            </div>
            <div>
              <h2 className="font-display text-xl text-[color:var(--ink-primary)] tracking-[-0.018em] leading-tight">
                AP Physics C Cloud Account
              </h2>
              <p className="text-[11px] text-[color:var(--ink-secondary)] mt-0.5">
                Server-synced authentication &amp; role access
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[color:var(--ink-muted)] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            aria-label="Close Sign In"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Strictly 2 Tabs: Log In & Sign Up (No Role Switcher / No Demo Logins) */}
        <div
          className={`grid grid-cols-2 p-1 mx-6 mt-4 rounded-full border text-xs shrink-0 ${palette.modalInsetClass}`}
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setLoginError(null);
              setLoginPendingNotice(null);
            }}
            className={`py-2 rounded-full flex items-center justify-center space-x-1.5 transition cursor-pointer ${
              activeTab === 'login' ? palette.activeTabClass : palette.inactiveTabClass
            }`}
          >
            <LogIn className="w-3.5 h-3.5" />
            <span>Log In</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('signup');
              setSignupError(null);
              setPendingAdminSuccess(null);
            }}
            className={`py-2 rounded-full flex items-center justify-center space-x-1.5 transition cursor-pointer ${
              activeTab === 'signup' ? palette.activeTabClass : palette.inactiveTabClass
            }`}
          >
            <UserPlus className="w-3.5 h-3.5" />
            <span>Sign Up</span>
          </button>
        </div>

        {/* Tab 1: Log In */}
        {activeTab === 'login' && (
          <form onSubmit={handleLoginSubmit} className="p-6 space-y-4 text-xs overflow-y-auto">
            {loginPendingNotice && (
              <div className="p-3.5 rounded-2xl bg-[#e2b872]/[0.09] border border-[#e2b872]/30 text-[#f3e3c5] text-[11px] leading-relaxed flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#e2b872] shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-[#ebcd98] mb-0.5">
                    Pending Super-Admin Approval
                  </div>
                  <span>{loginPendingNotice}</span>
                </div>
              </div>
            )}

            {loginError && (
              <div className="p-3 rounded-2xl bg-[#e8917f]/[0.10] border border-[#e8917f]/35 text-[#f0b6a9] text-[11px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-[#e8917f] shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-[color:var(--ink-secondary)] font-medium flex items-center gap-1.5">
                <Mail className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                <span>Email Address or Username</span>
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={loginIdentifier}
                onChange={e => setLoginIdentifier(e.target.value)}
                placeholder="Enter your registered email or username"
                className={`w-full border rounded-xl px-3.5 py-2.5 transition ${palette.modalInputClass}`}
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-[color:var(--ink-secondary)] font-medium flex items-center gap-1.5">
                <Lock className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                <span>Password</span>
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className={`w-full border rounded-xl px-3.5 py-2.5 transition ${palette.modalInputClass}`}
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className={`w-full py-2.5 rounded-full disabled:opacity-50 font-semibold transition flex items-center justify-center space-x-1.5 cursor-pointer ${palette.accentSolidClass}`}
            >
              <span>{isSubmitting ? 'Signing In…' : 'Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <p className="text-[11px] text-[color:var(--ink-muted)] text-center pt-1 leading-relaxed">
              Each account maintains a single active encrypted cloud session across devices.
            </p>
          </form>
        )}

        {/* Tab 2: Sign Up */}
        {activeTab === 'signup' && (
          <div className="p-6 overflow-y-auto text-xs">
            {pendingAdminSuccess ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-[#e2b872]/[0.09] border border-[#e2b872]/30 space-y-2.5">
                  <div className="flex items-center gap-2 text-[#ebcd98] font-medium text-sm">
                    <ShieldCheck className="w-5 h-5 text-[#e2b872]" />
                    <span>Administrator Request Submitted</span>
                  </div>
                  <p className="text-[color:var(--ink-primary)] text-xs leading-relaxed">
                    {pendingAdminSuccess}
                  </p>
                  <p className="text-[11px] text-[color:var(--ink-secondary)] leading-relaxed">
                    Once Yul Jiang approves your request in the Super-Admin Control Panel, you can
                    sign in using the username/email and password you just registered.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className={`w-full py-2.5 rounded-full font-medium transition cursor-pointer ${palette.secondaryButtonClass}`}
                >
                  Return to Simulation as Guest
                </button>
              </div>
            ) : (
              <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                {signupError && (
                  <div className="p-3 rounded-2xl bg-[#e8917f]/[0.10] border border-[#e8917f]/35 text-[#f0b6a9] text-[11px] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-[#e8917f] shrink-0" />
                    <span>{signupError}</span>
                  </div>
                )}

                {/* Role Selector: Student, Teacher, or Administrator (Requires Approval) */}
                <div className="space-y-1.5">
                  <label className="text-[color:var(--ink-secondary)] font-medium">Select Account Role</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('student');
                        setSignupAvatar('🧑‍🎓');
                      }}
                      className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                        signupRole === 'student'
                          ? palette.accentPillClass
                          : `${palette.modalInsetClass} text-[color:var(--ink-secondary)] hover:text-white hover:border-white/[0.15]`
                      }`}
                    >
                      <div className="text-base">🧑‍🎓</div>
                      <div className="font-semibold text-[color:var(--ink-primary)] text-[11px] mt-0.5">Student</div>
                      <div className="text-[9.5px] opacity-75">Labs &amp; Scenes</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('instructor');
                        setSignupAvatar('👨‍🏫');
                      }}
                      className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                        signupRole === 'instructor'
                          ? 'bg-[#e2b872]/[0.12] border-[#e2b872]/35 text-[#ebcd98]'
                          : `${palette.modalInsetClass} text-[color:var(--ink-secondary)] hover:text-white hover:border-white/[0.15]`
                      }`}
                    >
                      <div className="text-base">👨‍🏫</div>
                      <div className="font-semibold text-[color:var(--ink-primary)] text-[11px] mt-0.5">Teacher</div>
                      <div className="text-[9.5px] opacity-75">Class &amp; Grading</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('admin');
                        setSignupAvatar('🛡️');
                      }}
                      className={`p-2.5 rounded-2xl border text-left transition cursor-pointer ${
                        signupRole === 'admin'
                          ? 'bg-[#b1a6e6]/[0.14] border-[#b1a6e6]/40 text-[#d6cff7]'
                          : `${palette.modalInsetClass} text-[color:var(--ink-secondary)] hover:text-white hover:border-white/[0.15]`
                      }`}
                    >
                      <div className="text-base">🛡️</div>
                      <div className="font-semibold text-[color:var(--ink-primary)] text-[11px] mt-0.5">Admin</div>
                      <div className="text-[9.5px] text-[#ebcd98]/90">Needs Approval</div>
                    </button>
                  </div>
                </div>

                {signupRole === 'admin' && (
                  <div className="p-3 rounded-2xl bg-[#e2b872]/[0.09] border border-[#e2b872]/30 text-[#f3e3c5] text-[11px] leading-relaxed flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-[#e2b872] shrink-0 mt-0.5" />
                    <span>
                      Administrator accounts are not granted automatically. Your registration will
                      enter a pending queue awaiting approval by Super Administrator{' '}
                      <strong className="text-white">Yul Jiang</strong>.
                    </span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-[color:var(--ink-secondary)] font-medium flex items-center gap-1.5">
                    <User className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                    <span>Unique Username / Full Name</span>
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={48}
                    value={signupUsername}
                    onChange={e => setSignupUsername(e.target.value)}
                    placeholder="e.g. Jordan Smith"
                    className={`w-full border rounded-xl px-3.5 py-2 transition ${palette.modalInputClass}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[color:var(--ink-secondary)] font-medium flex items-center gap-1.5">
                    <Mail className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={e => setSignupEmail(e.target.value)}
                    placeholder="name@school.edu"
                    className={`w-full border rounded-xl px-3.5 py-2 transition ${palette.modalInputClass}`}
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[color:var(--ink-secondary)] font-medium flex items-center gap-1.5">
                    <Lock className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                    <span>Password (8+ characters)</span>
                  </label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={signupPassword}
                    onChange={e => setSignupPassword(e.target.value)}
                    placeholder="Create a strong password"
                    className={`w-full border rounded-xl px-3.5 py-2 transition ${palette.modalInputClass}`}
                  />
                </div>

                {signupRole !== 'admin' && (
                  <div className="space-y-1.5">
                    <label className="text-[color:var(--ink-secondary)] font-medium flex items-center gap-1.5">
                      <BookOpen className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                      <span>Class Section</span>
                    </label>
                    <select
                      value={signupClassId}
                      onChange={e => setSignupClassId(e.target.value)}
                      className={`w-full border rounded-xl px-3.5 py-2 transition ${palette.modalInputClass}`}
                    >
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                      {signupRole === 'instructor' && (
                        <option value="__NEW__">+ Create a New Class Section…</option>
                      )}
                      <option value="__NONE__">Unassigned / Join Later</option>
                    </select>

                    {signupRole === 'instructor' && signupClassId === '__NEW__' && (
                      <input
                        type="text"
                        required
                        value={customClassName}
                        onChange={e => setCustomClassName(e.target.value)}
                        placeholder="e.g. AP Physics C: Mechanics (Period 2)"
                        className={`w-full mt-1.5 border rounded-xl px-3.5 py-2 transition ${palette.modalInputClass}`}
                      />
                    )}
                  </div>
                )}

                {/* Avatar picker */}
                <div className="space-y-1.5">
                  <label className="text-[color:var(--ink-secondary)] font-medium">Choose Avatar</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {AVATAR_OPTIONS.map(av => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => setSignupAvatar(av)}
                        className={`w-8 h-8 rounded-xl text-sm flex items-center justify-center border transition cursor-pointer ${
                          signupAvatar === av
                            ? `${palette.accentPillClass} scale-105`
                            : `${palette.modalInsetClass} hover:bg-white/[0.06]`
                        }`}
                      >
                        {av}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className={`w-full mt-2 py-2.5 rounded-full font-semibold transition flex items-center justify-center space-x-1.5 disabled:opacity-50 cursor-pointer ${
                    signupRole === 'admin'
                      ? 'bg-[#e2b872] hover:bg-[#ebcd98] text-[#0b0f0e]'
                      : palette.accentSolidClass
                  }`}
                >
                  <span>
                    {isSubmitting
                      ? 'Submitting…'
                      : signupRole === 'admin'
                      ? 'Submit Admin Approval Request'
                      : 'Create Cloud Account'}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

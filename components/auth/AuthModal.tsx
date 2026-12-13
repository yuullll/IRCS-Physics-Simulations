'use client';

import React, { useState } from 'react';
import { ClassSection, UserProfile } from '@/lib/types/lab';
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60 shrink-0">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-sm shadow-md shadow-cyan-500/20">
              Φ
            </div>
            <div>
              <h2 className="text-sm font-bold text-white tracking-tight">
                AP Physics C Cloud Account
              </h2>
              <p className="text-[11px] text-slate-400">
                Server-Synced Authentication &amp; Role Access
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Strictly 2 Tabs: Log In & Sign Up (No Role Switcher / No Demo Logins) */}
        <div className="grid grid-cols-2 bg-slate-950/80 p-1 mx-6 mt-4 rounded-xl border border-slate-800 text-xs shrink-0">
          <button
            type="button"
            onClick={() => {
              setActiveTab('login');
              setLoginError(null);
              setLoginPendingNotice(null);
            }}
            className={`py-2 rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition ${
              activeTab === 'login'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                : 'text-slate-400 hover:text-white'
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
            className={`py-2 rounded-lg font-semibold flex items-center justify-center space-x-1.5 transition ${
              activeTab === 'signup'
                ? 'bg-cyan-500 text-slate-950 shadow-md shadow-cyan-500/30'
                : 'text-slate-400 hover:text-white'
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
              <div className="p-3 rounded-xl bg-amber-950/50 border border-amber-500/40 text-amber-200 text-[11px] leading-relaxed flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-amber-300 mb-0.5">
                    Pending Super-Admin Approval
                  </div>
                  <span>{loginPendingNotice}</span>
                </div>
              </div>
            )}

            {loginError && (
              <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-800/80 text-rose-300 text-[11px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                <span>{loginError}</span>
              </div>
            )}

            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5 text-cyan-400" />
                <span>Email Address or Username</span>
              </label>
              <input
                type="text"
                required
                autoComplete="username"
                value={loginIdentifier}
                onChange={e => setLoginIdentifier(e.target.value)}
                placeholder="Enter your registered email or username"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-slate-300 font-medium flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-cyan-400" />
                <span>Password</span>
              </label>
              <input
                type="password"
                required
                autoComplete="current-password"
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-50 text-slate-950 font-bold transition flex items-center justify-center space-x-1.5 shadow-lg shadow-cyan-500/25"
            >
              <span>{isSubmitting ? 'Signing In…' : 'Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <p className="text-[11px] text-slate-500 text-center pt-1 leading-relaxed">
              Each account maintains a single active encrypted cloud session across devices.
            </p>
          </form>
        )}

        {/* Tab 2: Sign Up */}
        {activeTab === 'signup' && (
          <div className="p-6 overflow-y-auto text-xs">
            {pendingAdminSuccess ? (
              <div className="space-y-4 py-2">
                <div className="p-4 rounded-2xl bg-amber-950/40 border border-amber-500/40 space-y-2.5">
                  <div className="flex items-center gap-2 text-amber-300 font-bold text-sm">
                    <ShieldCheck className="w-5 h-5 text-amber-400" />
                    <span>Administrator Request Submitted</span>
                  </div>
                  <p className="text-slate-200 text-xs leading-relaxed">
                    {pendingAdminSuccess}
                  </p>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    Once Yul Jiang approves your request in the Super-Admin Control Panel, you can
                    sign in using the username/email and password you just registered.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold transition"
                >
                  Return to Simulation as Guest
                </button>
              </div>
            ) : (
              <form onSubmit={handleSignupSubmit} className="space-y-3.5">
                {signupError && (
                  <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-800/80 text-rose-300 text-[11px] flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{signupError}</span>
                  </div>
                )}

                {/* Role Selector: Student, Teacher, or Administrator (Requires Approval) */}
                <div className="space-y-1.5">
                  <label className="text-slate-300 font-medium">Select Account Role:</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('student');
                        setSignupAvatar('🧑‍🎓');
                      }}
                      className={`p-2 rounded-xl border text-left transition ${
                        signupRole === 'student'
                          ? 'bg-cyan-950/40 border-cyan-500 text-cyan-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-base">🧑‍🎓</div>
                      <div className="font-bold text-white text-[11px] mt-0.5">Student</div>
                      <div className="text-[9px] text-slate-400">Labs &amp; Scenes</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('instructor');
                        setSignupAvatar('👨‍🏫');
                      }}
                      className={`p-2 rounded-xl border text-left transition ${
                        signupRole === 'instructor'
                          ? 'bg-amber-950/40 border-amber-500 text-amber-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-base">👨‍🏫</div>
                      <div className="font-bold text-white text-[11px] mt-0.5">Teacher</div>
                      <div className="text-[9px] text-slate-400">Class &amp; Grading</div>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setSignupRole('admin');
                        setSignupAvatar('🛡️');
                      }}
                      className={`p-2 rounded-xl border text-left transition ${
                        signupRole === 'admin'
                          ? 'bg-purple-950/40 border-purple-400 text-purple-300'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      <div className="text-base">🛡️</div>
                      <div className="font-bold text-white text-[11px] mt-0.5">Admin</div>
                      <div className="text-[9px] text-amber-300/90">Needs Approval</div>
                    </button>
                  </div>
                </div>

                {signupRole === 'admin' && (
                  <div className="p-2.5 rounded-xl bg-amber-950/35 border border-amber-500/35 text-amber-200/95 text-[11px] leading-relaxed flex items-start gap-2">
                    <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                    <span>
                      Administrator accounts are NOT granted automatically. Your registration will
                      enter a pending queue awaiting approval by Super Administrator{' '}
                      <strong>Yul Jiang</strong>.
                    </span>
                  </div>
                )}

                <div className="space-y-1">
                  <label className="text-slate-300 font-medium flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-cyan-400" />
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
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Email Address</span>
                  </label>
                  <input
                    type="email"
                    required
                    value={signupEmail}
                    onChange={e => setSignupEmail(e.target.value)}
                    placeholder="name@school.edu"
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-slate-300 font-medium flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-cyan-400" />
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
                    className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-cyan-500"
                  />
                </div>

                {signupRole !== 'admin' && (
                  <div className="space-y-1.5">
                    <label className="text-slate-300 font-medium flex items-center gap-1.5">
                      <BookOpen className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Class Section</span>
                    </label>
                    <select
                      value={signupClassId}
                      onChange={e => setSignupClassId(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700/80 rounded-xl px-3 py-2 text-white focus:outline-none focus:ring-1 focus:ring-cyan-500"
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
                        className="w-full mt-1.5 bg-slate-950 border border-amber-500/40 rounded-xl px-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-amber-400"
                      />
                    )}
                  </div>
                )}

                {/* Avatar picker */}
                <div className="space-y-1">
                  <label className="text-slate-300 font-medium">Choose Avatar:</label>
                  <div className="flex gap-1.5 flex-wrap">
                    {AVATAR_OPTIONS.map(av => (
                      <button
                        key={av}
                        type="button"
                        onClick={() => setSignupAvatar(av)}
                        className={`w-8 h-8 rounded-lg text-sm flex items-center justify-center border transition ${
                          signupAvatar === av
                            ? 'border-cyan-400 bg-cyan-950/60 scale-110 shadow-sm'
                            : 'border-slate-800 bg-slate-950 hover:bg-slate-800'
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
                  className={`w-full mt-2 py-2.5 rounded-xl font-bold transition flex items-center justify-center space-x-1.5 shadow-lg disabled:opacity-50 ${
                    signupRole === 'admin'
                      ? 'bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-amber-500/20'
                      : 'bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950 shadow-cyan-500/25'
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

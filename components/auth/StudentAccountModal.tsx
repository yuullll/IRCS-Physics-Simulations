'use client';

import React, { useState } from 'react';
import { ClassSection, LabSubmission, UserProfile, formatRoleLabel } from '@/lib/types/lab';
import {
  Shield,
  Trash2,
  AlertTriangle,
  RotateCcw,
  X,
  Lock,
  CheckCircle2,
  AlertCircle,
  BookOpen,
  KeyRound,
} from 'lucide-react';

interface StudentAccountModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  classes: ClassSection[];
  submission?: LabSubmission | null;
  onDeleteAccount: () => Promise<void>;
  onResetProgress: () => Promise<void>;
  onUpdateProfile: (data: {
    username?: string;
    avatar?: string;
    classId?: string;
  }) => Promise<void>;
  onChangePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  onJoinClassByCode?: (code: string) => Promise<string>;
  course?: 'mechanics' | 'em';
}

const AVATARS = ['🧑‍🎓', '👩‍🎓', '👨‍🎓', '👨‍🏫', '👩‍🏫', '🛡️', '⚡', '🔬', '💡', '🔭'];

export const StudentAccountModal: React.FC<StudentAccountModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  classes,
  submission,
  onDeleteAccount,
  onResetProgress,
  onUpdateProfile,
  onChangePassword,
  onJoinClassByCode,
  course = 'mechanics',
}) => {
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);

  const [nameVal, setNameVal] = useState(currentUser.name);
  const [selectedAvatar, setSelectedAvatar] = useState(currentUser.avatar || '🔬');
  const [selectedClassId, setSelectedClassId] = useState(currentUser.classId || '');
  const [profileBusy, setProfileBusy] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Password Change State
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwBusy, setPwBusy] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSuccess, setPwSuccess] = useState<string | null>(null);

  // Student Class Join Code State
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinCodeBusy, setJoinCodeBusy] = useState(false);
  const [joinCodeError, setJoinCodeError] = useState<string | null>(null);
  const [joinCodeSuccess, setJoinCodeSuccess] = useState<string | null>(null);

  if (!isOpen || currentUser.role === 'guest') return null;

  const isMechanics = course === 'mechanics';
  const isSuperAdmin = currentUser.role === 'super_admin';

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    if (nameVal.trim().length < 2) {
      setProfileError('Username must be at least 2 characters.');
      return;
    }
    setProfileBusy(true);
    try {
      await onUpdateProfile({
        username: nameVal.trim(),
        avatar: selectedAvatar,
        classId:
          currentUser.role === 'student' || currentUser.role === 'instructor'
            ? selectedClassId
            : undefined,
      });
      setIsEditingProfile(false);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setProfileBusy(false);
    }
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError(null);
    setPwSuccess(null);

    if (!currentPassword) {
      setPwError('Please enter your current password.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('New password and confirmation do not match.');
      return;
    }

    setPwBusy(true);
    try {
      await onChangePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setPwSuccess('Password updated securely and active session rotated.');
    } catch (err) {
      setPwError(err instanceof Error ? err.message : 'Failed to change password.');
    } finally {
      setPwBusy(false);
    }
  };

  const handleJoinCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onJoinClassByCode) return;
    setJoinCodeError(null);
    setJoinCodeSuccess(null);
    const cleaned = joinCodeInput.trim();
    if (!cleaned) {
      setJoinCodeError('Please enter a class join code.');
      return;
    }
    setJoinCodeBusy(true);
    try {
      const joinedClassName = await onJoinClassByCode(cleaned);
      setJoinCodeInput('');
      setJoinCodeSuccess(`Enrolled in ${joinedClassName}! Assigned class lab reports are now synced.`);
    } catch (err) {
      setJoinCodeError(err instanceof Error ? err.message : 'Invalid or expired class join code.');
    } finally {
      setJoinCodeBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none">
      <div
        className={`relative w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden flex flex-col text-slate-200 border transition-colors ${
          isMechanics
            ? 'bg-[#050f0c] border-emerald-500/30 shadow-emerald-950/40'
            : 'bg-[#060c18] border-sky-500/30 shadow-sky-950/40'
        }`}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-white/[0.02]">
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-2xl flex items-center justify-center text-xl border ${
                isMechanics
                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                  : 'bg-sky-500/15 border-sky-500/30 text-sky-300'
              }`}
            >
              {currentUser.avatar}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">
                  Account &amp; Security Settings
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase bg-white/10 text-slate-200">
                  {formatRoleLabel(currentUser.role)}
                </span>
              </div>
              <div className="text-xs text-slate-400">
                Manage cloud profile, class enrollment, and password
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/10 text-slate-400 hover:text-white transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[76vh]">
          {/* Profile Overview & Edit Card */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isMechanics
                ? 'bg-[#071611] border-emerald-500/20'
                : 'bg-[#081224] border-sky-500/20'
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-[10px] font-mono uppercase tracking-wider font-bold ${
                  isMechanics ? 'text-emerald-400' : 'text-sky-400'
                }`}
              >
                Cloud Account Identity
              </span>
              <span className="text-[10px] font-mono text-slate-400">ID: {currentUser.id}</span>
            </div>

            {profileError && (
              <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-800/80 text-rose-300 text-[11px] flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] text-slate-400 block mb-1">Unique Username</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={48}
                    value={nameVal}
                    onChange={e => setNameVal(e.target.value)}
                    className="w-full px-3 py-2 bg-black/50 border border-white/15 rounded-xl text-white text-xs font-semibold focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {(currentUser.role === 'student' || currentUser.role === 'instructor') && (
                  <div>
                    <label className="text-[11px] text-slate-400 flex items-center gap-1 mb-1">
                      <BookOpen className="w-3 h-3" />
                      <span>Enrolled Class Section</span>
                    </label>
                    <select
                      value={selectedClassId}
                      onChange={e => setSelectedClassId(e.target.value)}
                      className="w-full px-3 py-2 bg-black/50 border border-white/15 rounded-xl text-white text-xs focus:outline-none focus:border-cyan-400"
                    >
                      <option value="">Unassigned</option>
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="flex items-center gap-1.5 flex-wrap pt-1">
                  <span className="text-[11px] text-slate-400 mr-1">Avatar:</span>
                  {AVATARS.map(av => (
                    <button
                      type="button"
                      key={av}
                      onClick={() => setSelectedAvatar(av)}
                      className={`text-lg p-1 rounded-lg transition ${
                        selectedAvatar === av
                          ? 'bg-cyan-500/30 ring-1 ring-cyan-400 scale-110'
                          : 'hover:bg-white/10'
                      }`}
                    >
                      {av}
                    </button>
                  ))}
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditingProfile(false);
                      setProfileError(null);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={profileBusy}
                    className={`px-3.5 py-1.5 rounded-xl font-bold text-xs ${
                      isMechanics
                        ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                        : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                    }`}
                  >
                    {profileBusy ? 'Saving…' : 'Save Profile'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-base font-bold text-white flex items-center gap-2">
                    <span>{currentUser.avatar}</span>
                    <span>{currentUser.name}</span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono mt-0.5">{currentUser.email}</div>
                </div>
                <button
                  onClick={() => {
                    setNameVal(currentUser.name);
                    setSelectedAvatar(currentUser.avatar);
                    setSelectedClassId(currentUser.classId || '');
                    setIsEditingProfile(true);
                  }}
                  className="px-2.5 py-1 text-xs rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 font-medium"
                >
                  Edit Profile
                </button>
              </div>
            )}

            {(currentUser.role === 'student' || currentUser.role === 'instructor') && (
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                <span className="text-slate-400">Enrolled Class Section:</span>
                <span className="text-slate-200 font-medium">
                  {currentUser.className || 'Unassigned'}
                </span>
              </div>
            )}
          </div>

          {/* Join Class with Expiring Code (Students) */}
          {currentUser.role === 'student' && onJoinClassByCode && (
            <form
              onSubmit={handleJoinCodeSubmit}
              className="p-4 rounded-2xl bg-[#050811] border border-emerald-500/25 space-y-3 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-emerald-400 font-bold flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Join Class with Code</span>
                </span>
                <span className="text-[10px] font-mono text-slate-500">XXXX-XXXX-XXXX</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Enter the 12-character class join code provided by your teacher to enroll immediately and sync your class&apos;s lab assignments.
              </p>

              {joinCodeError && (
                <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-800/80 text-rose-300 text-[11px] flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{joinCodeError}</span>
                </div>
              )}

              {joinCodeSuccess && (
                <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-700/70 text-emerald-300 text-[11px] flex items-center gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{joinCodeSuccess}</span>
                </div>
              )}

              <div className="flex gap-2">
                <input
                  type="text"
                  value={joinCodeInput}
                  onChange={e => setJoinCodeInput(e.target.value)}
                  placeholder="Enter join code (e.g. 7K4M-9P2X-R8WN)"
                  className="flex-1 px-3 py-2 bg-slate-950 border border-white/10 rounded-xl text-white font-mono uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal placeholder-slate-500 focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="submit"
                  disabled={joinCodeBusy || !joinCodeInput.trim()}
                  className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition shrink-0"
                >
                  {joinCodeBusy ? 'Joining…' : 'Join Class'}
                </button>
              </div>
            </form>
          )}

          {/* Change Password Section */}
          <form
            onSubmit={handlePasswordSubmit}
            className="p-4 rounded-2xl bg-[#050811] border border-white/10 space-y-3 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-mono uppercase tracking-wider text-cyan-400 font-bold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Change Password</span>
              </span>
              <span className="text-[10px] font-mono text-slate-500">SCRYPT HASHED</span>
            </div>

            {pwError && (
              <div className="p-2.5 rounded-xl bg-rose-950/50 border border-rose-800/80 text-rose-300 text-[11px] flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{pwError}</span>
              </div>
            )}

            {pwSuccess && (
              <div className="p-2.5 rounded-xl bg-emerald-950/50 border border-emerald-700/70 text-emerald-300 text-[11px] flex items-center gap-2">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{pwSuccess}</span>
              </div>
            )}

            <div className="space-y-2">
              <input
                type="password"
                required
                autoComplete="current-password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                placeholder="Current password"
                className="w-full px-3 py-2 bg-slate-950 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={e => setNewPassword(e.target.value)}
                  placeholder="New password (8+ chars)"
                  className="w-full px-3 py-2 bg-slate-950 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={e => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3 py-2 bg-slate-950 border border-white/10 rounded-xl text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={pwBusy}
                className="px-4 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition"
              >
                {pwBusy ? 'Updating Password…' : 'Update Password'}
              </button>
            </div>
          </form>

          {/* Student Lab Submission Status */}
          {currentUser.role === 'student' && (
            <div className="p-4 rounded-2xl bg-[#050811] border border-white/10 space-y-2.5 text-xs">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                Current Lab Submission Record
              </span>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">Submission State:</span>
                <span
                  className={`font-semibold px-2 py-0.5 rounded-lg text-[11px] ${
                    submission?.status === 'graded'
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : submission?.status === 'submitted'
                      ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                      : 'bg-white/5 text-slate-400'
                  }`}
                >
                  {submission?.status === 'graded'
                    ? `Graded (${submission.grade}/100)`
                    : submission?.status === 'submitted'
                    ? 'Submitted (Pending Grade)'
                    : submission
                    ? 'Draft Saved'
                    : 'Not Started'}
                </span>
              </div>

              {submission && (
                <div className="pt-2 border-t border-white/10 flex items-center justify-between">
                  <span className="text-slate-400">Reset My Lab Submissions:</span>
                  {!showResetConfirm ? (
                    <button
                      onClick={() => setShowResetConfirm(true)}
                      className="px-2.5 py-1 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 text-xs flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3 h-3 text-amber-400" />
                      <span>Reset Submissions</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={async () => {
                          await onResetProgress();
                          setShowResetConfirm(false);
                        }}
                        className="px-2.5 py-1 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs"
                      >
                        Confirm Reset
                      </button>
                      <button
                        onClick={() => setShowResetConfirm(false)}
                        className="px-2 py-1 rounded-xl bg-white/5 text-slate-400 text-xs"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Account Deletion / Super-Admin Protection Notice */}
          {isSuperAdmin ? (
            <div className="p-4 rounded-2xl bg-violet-950/25 border border-violet-500/35 flex items-center gap-3 text-xs text-violet-200">
              <Shield className="w-5 h-5 text-violet-400 shrink-0" />
              <div className="leading-relaxed">
                <strong className="text-white block">Protected Super Administrator Account</strong>
                This root platform account holds exclusive authority over Administrator approvals and
                cannot be deleted or demoted from the web interface.
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-rose-950/20 border border-rose-500/30 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono uppercase tracking-wider text-rose-400 font-bold flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Permanent Account Deletion</span>
                </span>
                <span className="text-[10px] font-mono text-rose-400">IRREVERSIBLE</span>
              </div>

              <p className="text-slate-300 text-[11px] leading-relaxed">
                Permanently deletes your cloud account, all saved 3D scenes, auto-saves, and lab
                submissions from the server database.
              </p>

              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full py-2 px-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold text-xs transition flex items-center justify-center gap-2"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete My Account…</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-rose-950/40 border border-rose-500/50 space-y-2.5">
                  <div className="text-xs text-rose-200 font-bold">
                    Are you sure you want to permanently delete {currentUser.name} ({currentUser.email})?
                  </div>
                  <div className="flex items-center justify-end space-x-2 pt-1">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-300 text-xs font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={async () => {
                        await onDeleteAccount();
                        onClose();
                      }}
                      className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs shadow-lg transition flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Yes, Permanently Delete</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-white/10 bg-white/[0.02] flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

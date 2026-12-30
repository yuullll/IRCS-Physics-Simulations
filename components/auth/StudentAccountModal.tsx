'use client';

import React, { useState } from 'react';
import { ClassSection, LabSubmission, UserProfile, formatRoleLabel } from '@/lib/types/lab';
import { getUnitThemePalette } from '@/lib/ui/unit-selection-data';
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

  const palette = getUnitThemePalette(course);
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
    <div
      data-course={course}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md select-none font-ui"
    >
      <div
        className={`relative w-full max-w-lg rounded-[24px] overflow-hidden flex flex-col border backdrop-blur-2xl transition-colors ${palette.modalPanelClass}`}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between ${palette.modalHeaderClass}`}
        >
          <div className="flex items-center space-x-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl border ${palette.accentPillClass}`}
            >
              {currentUser.avatar}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="font-display text-xl text-[color:var(--ink-primary)] tracking-[-0.018em] leading-tight">
                  Account &amp; Security
                </h2>
                <span className={`text-[10px] font-tech px-2 py-0.5 rounded-md font-medium uppercase border ${palette.accentPillClass}`}>
                  {formatRoleLabel(currentUser.role)}
                </span>
              </div>
              <div className="text-xs text-[color:var(--ink-secondary)] mt-0.5">
                Manage cloud profile, class enrollment, and password
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl hover:bg-white/[0.06] text-[color:var(--ink-muted)] hover:text-white transition cursor-pointer"
            aria-label="Close Account Settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[76vh]">
          {/* Profile Overview & Edit Card */}
          <div className={`p-4 rounded-2xl border space-y-3 ${palette.modalInsetClass}`}>
            <div className="flex items-center justify-between">
              <span
                className={`text-[10px] font-tech uppercase tracking-[0.14em] ${palette.accentTextClass}`}
              >
                Cloud Account Identity
              </span>
              <span className="text-[10px] font-tech text-[color:var(--ink-muted)]">ID: {currentUser.id}</span>
            </div>

            {profileError && (
              <div className="p-2.5 rounded-xl bg-[#e8917f]/[0.10] border border-[#e8917f]/35 text-[#f0b6a9] text-[11px] flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{profileError}</span>
              </div>
            )}

            {isEditingProfile ? (
              <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
                <div>
                  <label className="text-[11px] text-[color:var(--ink-secondary)] block mb-1">Unique Username</label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={48}
                    value={nameVal}
                    onChange={e => setNameVal(e.target.value)}
                    className={`w-full px-3 py-2 border rounded-xl text-xs font-medium ${palette.modalInputClass}`}
                  />
                </div>

                {(currentUser.role === 'student' || currentUser.role === 'instructor') && (
                  <div>
                    <label className="text-[11px] text-[color:var(--ink-secondary)] flex items-center gap-1 mb-1">
                      <BookOpen className="w-3 h-3" />
                      <span>Enrolled Class Section</span>
                    </label>
                    <select
                      value={selectedClassId}
                      onChange={e => setSelectedClassId(e.target.value)}
                      className={`w-full px-3 py-2 border rounded-xl text-xs ${palette.modalInputClass}`}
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
                  <span className="text-[11px] text-[color:var(--ink-secondary)] mr-1">Avatar:</span>
                  {AVATARS.map(av => (
                    <button
                      type="button"
                      key={av}
                      onClick={() => setSelectedAvatar(av)}
                      className={`text-lg p-1 rounded-xl border transition cursor-pointer ${
                        selectedAvatar === av
                          ? `${palette.accentPillClass} scale-105`
                          : 'border-transparent hover:bg-white/[0.06]'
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
                    className={`px-3.5 py-1.5 rounded-full text-xs cursor-pointer ${palette.secondaryButtonClass}`}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={profileBusy}
                    className={`px-4 py-1.5 rounded-full font-semibold text-xs cursor-pointer ${palette.accentSolidClass}`}
                  >
                    {profileBusy ? 'Saving…' : 'Save Profile'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-display text-lg text-[color:var(--ink-primary)] flex items-center gap-2">
                    <span>{currentUser.avatar}</span>
                    <span>{currentUser.name}</span>
                  </div>
                  <div className="text-xs text-[color:var(--ink-secondary)] font-tech mt-0.5">{currentUser.email}</div>
                </div>
                <button
                  onClick={() => {
                    setNameVal(currentUser.name);
                    setSelectedAvatar(currentUser.avatar);
                    setSelectedClassId(currentUser.classId || '');
                    setIsEditingProfile(true);
                  }}
                  className={`px-3 py-1.5 text-xs rounded-full font-medium transition cursor-pointer ${palette.secondaryButtonClass}`}
                >
                  Edit Profile
                </button>
              </div>
            )}

            {(currentUser.role === 'student' || currentUser.role === 'instructor') && (
              <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between text-xs">
                <span className="text-[color:var(--ink-muted)]">Enrolled Class Section</span>
                <span className="text-[color:var(--ink-primary)] font-medium">
                  {currentUser.className || 'Unassigned'}
                </span>
              </div>
            )}
          </div>

          {/* Join Class with Expiring Code (Students) */}
          {currentUser.role === 'student' && onJoinClassByCode && (
            <form
              onSubmit={handleJoinCodeSubmit}
              className={`p-4 rounded-2xl border space-y-3 text-xs ${palette.modalInsetClass}`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-tech uppercase tracking-[0.14em] flex items-center gap-1.5 ${palette.accentTextClass}`}>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Join Class with Code</span>
                </span>
                <span className="text-[10px] font-tech text-[color:var(--ink-muted)]">XXXX-XXXX-XXXX</span>
              </div>
              <p className="text-[11px] text-[color:var(--ink-secondary)] leading-relaxed">
                Enter the 12-character class join code provided by your teacher to enroll immediately and sync your class&apos;s lab assignments.
              </p>

              {joinCodeError && (
                <div className="p-2.5 rounded-xl bg-[#e8917f]/[0.10] border border-[#e8917f]/35 text-[#f0b6a9] text-[11px] flex items-center gap-2">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{joinCodeError}</span>
                </div>
              )}

              {joinCodeSuccess && (
                <div className={`p-2.5 rounded-xl border text-[11px] flex items-center gap-2 ${palette.accentPillClass}`}>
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
                  className={`flex-1 px-3 py-2 border rounded-xl font-tech uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal ${palette.modalInputClass}`}
                />
                <button
                  type="submit"
                  disabled={joinCodeBusy || !joinCodeInput.trim()}
                  className={`px-4 py-2 rounded-full disabled:opacity-50 font-semibold text-xs transition shrink-0 cursor-pointer ${palette.accentSolidClass}`}
                >
                  {joinCodeBusy ? 'Joining…' : 'Join Class'}
                </button>
              </div>
            </form>
          )}

          {/* Change Password Section */}
          <form
            onSubmit={handlePasswordSubmit}
            className={`p-4 rounded-2xl border space-y-3 text-xs ${palette.modalInsetClass}`}
          >
            <div className="flex items-center justify-between">
              <span className={`text-[10px] font-tech uppercase tracking-[0.14em] flex items-center gap-1.5 ${palette.accentTextClass}`}>
                <Lock className="w-3.5 h-3.5" />
                <span>Change Password</span>
              </span>
              <span className="text-[10px] font-tech text-[color:var(--ink-muted)]">SCRYPT</span>
            </div>

            {pwError && (
              <div className="p-2.5 rounded-xl bg-[#e8917f]/[0.10] border border-[#e8917f]/35 text-[#f0b6a9] text-[11px] flex items-center gap-2">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{pwError}</span>
              </div>
            )}

            {pwSuccess && (
              <div className={`p-2.5 rounded-xl border text-[11px] flex items-center gap-2 ${palette.accentPillClass}`}>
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
                className={`w-full px-3 py-2 border rounded-xl ${palette.modalInputClass}`}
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
                  className={`w-full px-3 py-2 border rounded-xl ${palette.modalInputClass}`}
                />
                <input
                  type="password"
                  required
                  minLength={8}
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={e => setConfirmNewPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className={`w-full px-3 py-2 border rounded-xl ${palette.modalInputClass}`}
                />
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={pwBusy}
                className={`px-4 py-2 rounded-full disabled:opacity-50 font-semibold text-xs transition cursor-pointer ${palette.accentSolidClass}`}
              >
                {pwBusy ? 'Updating Password…' : 'Update Password'}
              </button>
            </div>
          </form>

          {/* Student Lab Submission Status */}
          {currentUser.role === 'student' && (
            <div className={`p-4 rounded-2xl border space-y-2.5 text-xs ${palette.modalInsetClass}`}>
              <span className="text-[10px] font-tech uppercase tracking-[0.14em] text-[color:var(--course-warm)]">
                Current Lab Submission Record
              </span>
              <div className="flex items-center justify-between">
                <span className="text-[color:var(--ink-secondary)]">Submission State</span>
                <span
                  className={`font-tech font-medium px-2.5 py-0.5 rounded-full text-[11px] border ${
                    submission?.status === 'graded'
                      ? palette.accentPillClass
                      : submission?.status === 'submitted'
                      ? 'bg-[#e2b872]/[0.12] text-[#ebcd98] border-[#e2b872]/30'
                      : 'bg-white/[0.03] text-[color:var(--ink-muted)] border-white/[0.07]'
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
                <div className="pt-2.5 border-t border-white/[0.07] flex items-center justify-between">
                  <span className="text-[color:var(--ink-secondary)]">Reset My Lab Submissions</span>
                  {!showResetConfirm ? (
                    <button
                      onClick={() => setShowResetConfirm(true)}
                      className={`px-3 py-1 rounded-full text-xs flex items-center gap-1.5 cursor-pointer ${palette.secondaryButtonClass}`}
                    >
                      <RotateCcw className="w-3 h-3 text-[color:var(--course-warm)]" />
                      <span>Reset Submissions</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={async () => {
                          await onResetProgress();
                          setShowResetConfirm(false);
                        }}
                        className="px-3 py-1 rounded-full bg-[#e2b872] hover:bg-[#ebcd98] text-[#0b0f0e] font-semibold text-xs cursor-pointer"
                      >
                        Confirm Reset
                      </button>
                      <button
                        onClick={() => setShowResetConfirm(false)}
                        className={`px-2.5 py-1 rounded-full text-xs cursor-pointer ${palette.secondaryButtonClass}`}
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
            <div className="p-4 rounded-2xl bg-[#b1a6e6]/[0.08] border border-[#b1a6e6]/30 flex items-center gap-3 text-xs text-[#d6cff7]">
              <Shield className="w-5 h-5 text-[#b1a6e6] shrink-0" />
              <div className="leading-relaxed">
                <strong className="text-white block font-medium">Protected Super Administrator Account</strong>
                This root platform account holds exclusive authority over Administrator approvals and
                cannot be deleted or demoted from the web interface.
              </div>
            </div>
          ) : (
            <div className="p-4 rounded-2xl bg-[#e8917f]/[0.06] border border-[#e8917f]/25 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-tech uppercase tracking-[0.14em] text-[#f0b6a9] flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Permanent Account Deletion</span>
                </span>
                <span className="text-[10px] font-tech text-[#e8917f]">IRREVERSIBLE</span>
              </div>

              <p className="text-[color:var(--ink-secondary)] text-[11px] leading-relaxed">
                Permanently deletes your cloud account, all saved 3D scenes, auto-saves, and lab
                submissions from the server database.
              </p>

              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full py-2 px-3 rounded-full bg-[#e8917f]/[0.12] hover:bg-[#e8917f]/[0.20] text-[#f0b6a9] border border-[#e8917f]/30 font-medium text-xs transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete My Account…</span>
                </button>
              ) : (
                <div className="p-3.5 rounded-xl bg-[#e8917f]/[0.10] border border-[#e8917f]/40 space-y-2.5">
                  <div className="text-xs text-[#f8d3cb] font-medium">
                    Are you sure you want to permanently delete {currentUser.name} ({currentUser.email})?
                  </div>
                  <div className="flex items-center justify-end space-x-2 pt-1">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer ${palette.secondaryButtonClass}`}
                    >
                      Cancel
                    </button>
                    <button
                      onClick={async () => {
                        await onDeleteAccount();
                        onClose();
                      }}
                      className="px-4 py-1.5 rounded-full bg-[#e8917f] hover:bg-[#f0b6a9] text-[#0b0f0e] font-semibold text-xs transition flex items-center gap-1.5 cursor-pointer"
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
        <div
          className={`px-6 py-3 border-t flex justify-end ${palette.modalHeaderClass}`}
        >
          <button
            onClick={onClose}
            className={`px-4 py-1.5 rounded-full text-xs font-medium transition cursor-pointer ${palette.secondaryButtonClass}`}
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

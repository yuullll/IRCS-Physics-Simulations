'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  AdminOverviewData,
  LabAssignment,
  SceneSnapshot,
  UserProfile,
  formatRoleLabel,
} from '@/lib/types/lab';
import { labStorage } from '@/lib/services/labStorage';
import {
  Shield,
  ShieldAlert,
  ShieldCheck,
  X,
  Users,
  BookOpen,
  FolderOpen,
  ClipboardList,
  Search,
  RefreshCw,
  Trash2,
  Edit3,
  Check,
  PlusCircle,
  Play,
  Award,
  MessageSquare,
  Send,
  Clock,
  AlertCircle,
} from 'lucide-react';

interface AdminControlPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile;
  course?: 'mechanics' | 'em';
  onRestoreSceneSnapshot: (snapshot: SceneSnapshot, ownerName: string) => void;
  onToast: (msg: string) => void;
}

type AdminTab = 'users' | 'requests' | 'classes' | 'scenes' | 'labs';

export const AdminControlPanelModal: React.FC<AdminControlPanelModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  course = 'mechanics',
  onRestoreSceneSnapshot,
  onToast,
}) => {
  const isSuperAdmin = currentUser.role === 'super_admin';
  const isAuthorized = currentUser.role === 'admin' || isSuperAdmin;
  const isMech = course === 'mechanics';

  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [data, setData] = useState<AdminOverviewData | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // User Editing State
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editRole, setEditRole] = useState<'student' | 'instructor' | 'admin'>('student');
  const [editClassId, setEditClassId] = useState('');
  const [editNewPassword, setEditNewPassword] = useState('');
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<string | null>(null);

  // Classes State
  const [newClassName, setNewClassName] = useState('');
  const [newClassCourse, setNewClassCourse] = useState<'mechanics' | 'em'>(course);
  const [editingClassId, setEditingClassId] = useState<string | null>(null);
  const [editClassNameVal, setEditClassNameVal] = useState('');
  const [editClassCourseVal, setEditClassCourseVal] = useState<'mechanics' | 'em'>('em');
  const [editClassInstructorId, setEditClassInstructorId] = useState<string>('');

  // Scenes Sub-view
  const [sceneFilter, setSceneFilter] = useState<'saved' | 'autosaves'>('saved');

  // Labs & Submissions State
  const [labsSubView, setLabsSubView] = useState<'submissions' | 'assignments'>('submissions');
  const [selectedSubId, setSelectedSubId] = useState<string | null>(null);
  const [gradeVal, setGradeVal] = useState<string>('95');
  const [statusVal, setStatusVal] = useState<'draft' | 'submitted' | 'graded'>('graded');
  const [feedbackVal, setFeedbackVal] = useState('');
  const [adminCommentText, setAdminCommentText] = useState('');

  // Assignment Create/Edit State
  const [editingAssnId, setEditingAssnId] = useState<string | null>(null);
  const [assnTitle, setAssnTitle] = useState('');
  const [assnTopic, setAssnTopic] = useState('');
  const [assnCourse, setAssnCourse] = useState<'mechanics' | 'em'>(course);
  const [assnDueDate, setAssnDueDate] = useState('2026-12-31');
  const [assnDesc, setAssnDesc] = useState('');

  const reloadOverview = useCallback(async () => {
    if (!isAuthorized) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const overview = await labStorage.fetchAdminOverview();
      setData(overview);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to load server administration data.');
    } finally {
      setLoading(false);
    }
  }, [isAuthorized]);

  useEffect(() => {
    if (!isOpen || !isAuthorized) return;
    let active = true;
    (async () => {
      try {
        const overview = await labStorage.fetchAdminOverview();
        if (active) {
          setData(overview);
          setErrorMsg(null);
        }
      } catch (err) {
        if (active) {
          setErrorMsg(err instanceof Error ? err.message : 'Failed to load administration data.');
        }
      }
    })();
    return () => {
      active = false;
    };
  }, [isOpen, isAuthorized]);

  if (!isOpen) return null;

  if (!isAuthorized) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
        <div className="w-full max-w-md bg-[#080e1e] border border-rose-500/30 rounded-3xl p-6 shadow-2xl text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center mx-auto text-rose-400">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-white">Access Denied: Administrator Only</h3>
          <p className="text-xs text-slate-300 leading-relaxed">
            Your current role ({formatRoleLabel(currentUser.role)}) does not have permission to
            access the platform Administrator Control Panel.
          </p>
          <button
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-semibold text-xs transition"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const users = data?.users || [];
  const pendingRequests = (data?.pendingAdminRequests || []).filter(r => r.status === 'pending');
  const reviewedRequests = (data?.pendingAdminRequests || []).filter(r => r.status !== 'pending');
  const classes = data?.classes || [];
  const savedScenes = data?.savedScenes || [];
  const autoSaves = data?.autoSaves || [];
  const assignments = data?.assignments || [];
  const submissions = data?.submissions || [];

  const q = searchQuery.trim().toLowerCase();
  const filteredUsers = users.filter(
    u =>
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q) ||
      (u.className || '').toLowerCase().includes(q)
  );

  const filteredScenes = savedScenes.filter(
    s =>
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.userName.toLowerCase().includes(q) ||
      (s.userEmail || '').toLowerCase().includes(q) ||
      (s.mode || '').toLowerCase().includes(q)
  );

  const filteredAutoSaves = autoSaves.filter(
    a =>
      !q ||
      a.userName.toLowerCase().includes(q) ||
      a.userEmail.toLowerCase().includes(q) ||
      a.mode.toLowerCase().includes(q)
  );

  const filteredSubmissions = submissions.filter(
    s =>
      !q ||
      s.studentName.toLowerCase().includes(q) ||
      s.studentEmail.toLowerCase().includes(q) ||
      s.assignmentTitle.toLowerCase().includes(q)
  );

  const selectedSubmission =
    filteredSubmissions.find(s => s.id === selectedSubId) || filteredSubmissions[0] || null;

  const selectSubmissionForInspect = (subId: string) => {
    setSelectedSubId(subId);
    const found = submissions.find(s => s.id === subId);
    if (found) {
      setGradeVal(found.grade !== undefined ? String(found.grade) : '95');
      setStatusVal(found.status);
      setFeedbackVal(found.feedback || '');
    }
  };

  const startEditUser = (u: UserProfile) => {
    setEditingUserId(u.id);
    setEditUsername(u.name);
    setEditEmail(u.email);
    setEditRole(
      u.role === 'admin' && isSuperAdmin
        ? 'admin'
        : u.role === 'instructor'
        ? 'instructor'
        : 'student'
    );
    setEditClassId(u.classId || '');
    setEditNewPassword('');
  };

  const handleSaveUserEdit = async (userId: string) => {
    try {
      await labStorage.adminUpdateUser(userId, {
        username: editUsername.trim(),
        email: editEmail.trim(),
        role: editRole,
        classId: editClassId || null,
        ...(editNewPassword ? { newPassword: editNewPassword } : {}),
      });
      setEditingUserId(null);
      setEditNewPassword('');
      onToast('Updated user account.');
      await reloadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update user.');
    }
  };

  const handleDeleteUser = async (userId: string, name: string) => {
    try {
      await labStorage.adminDeleteUser(userId);
      setConfirmDeleteUserId(null);
      onToast(`Deleted account for ${name}.`);
      await reloadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to delete user.');
    }
  };

  const handleCreateClass = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClassName.trim()) return;
    try {
      await labStorage.createClass(newClassName.trim(), newClassCourse);
      setNewClassName('');
      onToast('Created new class section.');
      await reloadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to create class.');
    }
  };

  const handleSaveAssignmentForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assnTitle.trim()) return;
    try {
      if (editingAssnId) {
        await labStorage.updateAssignment(editingAssnId, {
          title: assnTitle.trim(),
          topic: assnTopic.trim(),
          course: assnCourse,
          dueDate: assnDueDate,
          description: assnDesc.trim(),
        });
        onToast('Updated lab assignment.');
      } else {
        await labStorage.createAssignment({
          title: assnTitle.trim(),
          topic: assnTopic.trim() || 'AP Physics C Investigation',
          course: assnCourse,
          dueDate: assnDueDate,
          description: assnDesc.trim(),
        });
        onToast('Created new lab assignment.');
      }
      setEditingAssnId(null);
      setAssnTitle('');
      setAssnTopic('');
      setAssnDesc('');
      await reloadOverview();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save assignment.');
    }
  };

  const startEditAssignment = (a: LabAssignment) => {
    setEditingAssnId(a.id);
    setAssnTitle(a.title);
    setAssnTopic(a.topic || '');
    setAssnCourse(a.course === 'mechanics' ? 'mechanics' : 'em');
    setAssnDueDate(a.dueDate || '2026-12-31');
    setAssnDesc(a.description || '');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xl flex items-center justify-center p-4">
      <div
        className={`${
          isMech ? 'bg-[#050f0c] border-emerald-500/30' : 'bg-[#080d1a] border-violet-500/30'
        } border max-w-6xl w-full rounded-2xl shadow-2xl overflow-hidden flex flex-col h-[90vh] text-slate-200`}
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-white/10 bg-black/40 flex flex-wrap items-center justify-between gap-4 shrink-0">
          <div className="flex items-center space-x-3.5">
            <div className="p-2.5 rounded-xl border bg-violet-500/15 border-violet-500/35 text-violet-300">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base font-bold text-white tracking-tight">
                  {isSuperAdmin
                    ? 'Super-Administrator Platform Control Panel'
                    : 'Administrator Control Panel'}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-500/20 text-violet-300 border border-violet-500/30 uppercase font-bold">
                  {formatRoleLabel(currentUser.role)}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                {isSuperAdmin
                  ? `Signed in as ${currentUser.name} · Full authority over Administrators, Teachers, Students, and Server Storage`
                  : `Signed in as ${currentUser.name} · Manage non-administrator Student & Teacher accounts, Classes, Scenes, and Labs`}
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={reloadOverview}
              disabled={loading}
              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition"
              title="Refresh live data from server"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/5 transition"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Navigation Bar + Search */}
        <div className="px-6 py-3 border-b border-white/10 bg-black/25 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              onClick={() => setActiveTab('users')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'users'
                  ? 'bg-violet-500 text-slate-950 font-bold'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Users &amp; Roles ({users.length})</span>
            </button>

            {isSuperAdmin && (
              <button
                onClick={() => setActiveTab('requests')}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                  activeTab === 'requests'
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'bg-white/5 hover:bg-white/10 text-amber-200'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin Requests</span>
                {pendingRequests.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full bg-amber-500 text-slate-950 font-mono text-[10px] font-bold">
                    {pendingRequests.length}
                  </span>
                )}
              </button>
            )}

            <button
              onClick={() => setActiveTab('classes')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'classes'
                  ? 'bg-violet-500 text-slate-950 font-bold'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Classes ({classes.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('scenes')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'scenes'
                  ? 'bg-violet-500 text-slate-950 font-bold'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              <span>Scenes &amp; Auto-Saves ({savedScenes.length + autoSaves.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('labs')}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition ${
                activeTab === 'labs'
                  ? 'bg-violet-500 text-slate-950 font-bold'
                  : 'bg-white/5 hover:bg-white/10 text-slate-300'
              }`}
            >
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Labs &amp; Reports ({submissions.length})</span>
            </button>
          </div>

          <div className="relative w-64">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              placeholder="Search records…"
              className="w-full rounded-xl pl-8 pr-3 py-1.5 bg-black/50 border border-white/10 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-violet-400"
            />
          </div>
        </div>

        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center justify-between">
            <span className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </span>
            <button
              onClick={() => setErrorMsg(null)}
              className="text-slate-400 hover:text-white text-xs"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 1: USERS & ROLES                                              */}
        {/* ================================================================= */}
        {activeTab === 'users' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
            <div className="rounded-2xl border border-white/10 overflow-hidden bg-black/30">
              <table className="w-full text-left text-xs">
                <thead className="uppercase text-[10px] tracking-wider bg-black/50 text-slate-400 border-b border-white/10">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Class Enrollment</th>
                    <th className="py-3 px-4">Created</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredUsers.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-slate-500">
                        No permitted user accounts match the current filter.
                      </td>
                    </tr>
                  ) : (
                    filteredUsers.map(u => {
                      const isEditing = editingUserId === u.id;
                      const isConfirmDel = confirmDeleteUserId === u.id;

                      return (
                        <tr key={u.id} className="hover:bg-white/[0.02]">
                          <td className="py-3 px-4">
                            {isEditing ? (
                              <div className="space-y-1.5 max-w-xs">
                                <input
                                  type="text"
                                  value={editUsername}
                                  onChange={e => setEditUsername(e.target.value)}
                                  placeholder="Username"
                                  className="w-full bg-black/60 border border-violet-400/50 rounded-lg px-2.5 py-1 text-white text-xs"
                                />
                                <input
                                  type="email"
                                  value={editEmail}
                                  onChange={e => setEditEmail(e.target.value)}
                                  placeholder="Email"
                                  className="w-full bg-black/60 border border-violet-400/50 rounded-lg px-2.5 py-1 text-slate-200 text-[11px]"
                                />
                                <input
                                  type="password"
                                  value={editNewPassword}
                                  onChange={e => setEditNewPassword(e.target.value)}
                                  placeholder="Set new password (optional, 8+ chars)"
                                  className="w-full bg-black/60 border border-white/15 rounded-lg px-2.5 py-1 text-amber-200 text-[11px]"
                                />
                              </div>
                            ) : (
                              <div className="flex items-center gap-2.5">
                                <span className="text-base">{u.avatar}</span>
                                <div>
                                  <div className="font-semibold text-white">{u.name}</div>
                                  <div className="text-[11px] text-slate-400 font-mono">
                                    {u.email}
                                  </div>
                                </div>
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {isEditing ? (
                              <select
                                value={editRole}
                                onChange={e =>
                                  setEditRole(
                                    e.target.value as 'student' | 'instructor' | 'admin'
                                  )
                                }
                                className="bg-black/60 border border-violet-400/50 rounded-lg px-2 py-1 text-white text-xs"
                              >
                                <option value="student">Student</option>
                                <option value="instructor">Teacher / Instructor</option>
                                {isSuperAdmin && <option value="admin">Administrator</option>}
                              </select>
                            ) : (
                              <span
                                className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase ${
                                  u.role === 'admin'
                                    ? 'bg-indigo-950 text-indigo-300 border border-indigo-500/40'
                                    : u.role === 'instructor'
                                    ? 'bg-amber-950 text-amber-300 border border-amber-500/40'
                                    : 'bg-cyan-950 text-cyan-300 border border-cyan-500/40'
                                }`}
                              >
                                {formatRoleLabel(u.role)}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {isEditing ? (
                              <select
                                value={editClassId}
                                onChange={e => setEditClassId(e.target.value)}
                                className="bg-black/60 border border-violet-400/50 rounded-lg px-2 py-1 text-white text-xs"
                              >
                                <option value="">Unassigned</option>
                                {classes.map(c => (
                                  <option key={c.id} value={c.id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <span className="text-slate-300 font-mono text-[11px]">
                                {u.className || 'Unassigned'}
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-slate-500 font-mono text-[11px]">
                            {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                          </td>

                          <td className="py-3 px-4 text-right">
                            {isEditing ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => handleSaveUserEdit(u.id)}
                                  className="px-2.5 py-1 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-1"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Save</span>
                                </button>
                                <button
                                  onClick={() => setEditingUserId(null)}
                                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-slate-300 text-xs"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : isConfirmDel ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => handleDeleteUser(u.id, u.name)}
                                  className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-[11px]"
                                >
                                  Confirm Delete
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteUserId(null)}
                                  className="px-2 py-1 rounded-lg bg-white/10 text-slate-300 text-[11px]"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  onClick={() => startEditUser(u)}
                                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition"
                                  title="Edit user account, role, class, or password"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => setConfirmDeleteUserId(u.id)}
                                  className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 transition"
                                  title="Delete user account and data"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 2: PENDING ADMIN REQUESTS (EXCLUSIVE TO SUPER_ADMIN)          */}
        {/* ================================================================= */}
        {activeTab === 'requests' && isSuperAdmin && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Clock className="w-4 h-4 text-amber-400" />
                <span>Pending Administrator Registration Requests ({pendingRequests.length})</span>
              </h3>

              {pendingRequests.length === 0 ? (
                <div className="p-8 rounded-2xl bg-black/30 border border-white/10 text-center text-slate-500">
                  No pending Administrator registration requests awaiting approval.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {pendingRequests.map(req => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/35 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="font-bold text-white text-sm flex items-center gap-2">
                          <span>{req.avatar}</span>
                          <span className="truncate">{req.username}</span>
                        </div>
                        <div className="text-xs text-slate-300 font-mono truncate">{req.email}</div>
                        <div className="text-[10px] text-amber-300/80 font-mono">
                          Requested {new Date(req.createdAt).toLocaleString()}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={async () => {
                            try {
                              await labStorage.approveAdminRequest(req.id);
                              onToast(`Approved ${req.username} as Administrator.`);
                              await reloadOverview();
                            } catch (err) {
                              setErrorMsg(
                                err instanceof Error ? err.message : 'Approval failed.'
                              );
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition"
                        >
                          Approve
                        </button>
                        <button
                          onClick={async () => {
                            try {
                              await labStorage.rejectAdminRequest(req.id);
                              onToast(`Rejected request from ${req.username}.`);
                              await reloadOverview();
                            } catch (err) {
                              setErrorMsg(
                                err instanceof Error ? err.message : 'Rejection failed.'
                              );
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-semibold text-xs transition"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {reviewedRequests.length > 0 && (
              <div className="space-y-3 pt-4 border-t border-white/10">
                <h4 className="text-xs font-mono uppercase tracking-wider text-slate-400">
                  Reviewed Request Audit Log ({reviewedRequests.length})
                </h4>
                <div className="space-y-2">
                  {reviewedRequests.map(req => (
                    <div
                      key={req.id}
                      className="p-3 rounded-xl bg-black/30 border border-white/10 flex items-center justify-between text-xs"
                    >
                      <div className="flex items-center gap-3">
                        <span>{req.avatar}</span>
                        <span className="font-semibold text-white">{req.username}</span>
                        <span className="text-slate-400 font-mono">{req.email}</span>
                        <span
                          className={`px-2 py-0.5 rounded font-mono text-[10px] uppercase font-bold ${
                            req.status === 'approved'
                              ? 'bg-emerald-950 text-emerald-300'
                              : 'bg-rose-950 text-rose-300'
                          }`}
                        >
                          {req.status}
                        </span>
                      </div>
                      <button
                        onClick={async () => {
                          await labStorage.deleteAdminRequest(req.id);
                          await reloadOverview();
                        }}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 transition"
                        title="Delete request record"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 3: CLASSES & ENROLLMENTS                                      */}
        {/* ================================================================= */}
        {activeTab === 'classes' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
            <form
              onSubmit={handleCreateClass}
              className="p-4 rounded-2xl bg-black/35 border border-white/10 flex flex-wrap items-end gap-3"
            >
              <div className="flex-1 min-w-[220px]">
                <label className="block text-[11px] text-slate-400 mb-1">
                  New Class Section Name
                </label>
                <input
                  type="text"
                  required
                  value={newClassName}
                  onChange={e => setNewClassName(e.target.value)}
                  placeholder="e.g. AP Physics C: Mechanics — Period 4"
                  className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white focus:outline-none focus:border-violet-400"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">Course</label>
                <select
                  value={newClassCourse}
                  onChange={e => setNewClassCourse(e.target.value as 'mechanics' | 'em')}
                  className="px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white"
                >
                  <option value="mechanics">AP Physics C: Mechanics</option>
                  <option value="em">AP Physics C: E&amp;M</option>
                </select>
              </div>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-violet-500 hover:bg-violet-400 text-slate-950 font-bold flex items-center gap-1.5 transition"
              >
                <PlusCircle className="w-4 h-4" />
                <span>Create Class</span>
              </button>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {classes.map(cls => {
                const isEditingCls = editingClassId === cls.id;
                const teachers = users.filter(u => u.role === 'instructor');
                const enrolledUsers = users.filter(u => u.classId === cls.id);

                return (
                  <div
                    key={cls.id}
                    className="p-4 rounded-2xl bg-black/30 border border-white/10 space-y-3"
                  >
                    {isEditingCls ? (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={editClassNameVal}
                          onChange={e => setEditClassNameVal(e.target.value)}
                          className="w-full px-3 py-1.5 rounded-lg bg-black/60 border border-violet-400 text-white"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={editClassCourseVal}
                            onChange={e =>
                              setEditClassCourseVal(e.target.value as 'mechanics' | 'em')
                            }
                            className="px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-white"
                          >
                            <option value="mechanics">Mechanics</option>
                            <option value="em">E&amp;M</option>
                          </select>
                          <select
                            value={editClassInstructorId}
                            onChange={e => setEditClassInstructorId(e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-white"
                          >
                            <option value="">No Assigned Teacher</option>
                            {teachers.map(t => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => setEditingClassId(null)}
                            className="px-3 py-1 rounded-lg bg-white/10 text-slate-300"
                          >
                            Cancel
                          </button>
                          <button
                            onClick={async () => {
                              await labStorage.adminUpdateClass(cls.id, {
                                name: editClassNameVal.trim(),
                                course: editClassCourseVal,
                                instructorId: editClassInstructorId || null,
                              });
                              setEditingClassId(null);
                              onToast('Updated class section.');
                              await reloadOverview();
                            }}
                            className="px-3 py-1 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-white text-sm">{cls.name}</div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                            {cls.course === 'mechanics' ? 'Mechanics' : 'E&M'} · Teacher:{' '}
                            {cls.instructorName || 'Unassigned'} · {cls.studentCount} students
                          </div>
                        </div>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => {
                              setEditingClassId(cls.id);
                              setEditClassNameVal(cls.name);
                              setEditClassCourseVal(cls.course);
                              setEditClassInstructorId(cls.instructorId || '');
                            }}
                            className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                            title="Edit class"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={async () => {
                              await labStorage.adminDeleteClass(cls.id);
                              onToast(`Deleted class "${cls.name}".`);
                              await reloadOverview();
                            }}
                            className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                            title="Delete class"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}

                    {enrolledUsers.length > 0 && (
                      <div className="pt-2 border-t border-white/10 flex flex-wrap gap-1.5">
                        {enrolledUsers.map(eu => (
                          <span
                            key={eu.id}
                            className="px-2 py-0.5 rounded-lg bg-white/5 border border-white/10 text-[11px] text-slate-300"
                          >
                            {eu.avatar} {eu.name} ({formatRoleLabel(eu.role)})
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 4: SAVED SCENES & AUTO-SAVES                                  */}
        {/* ================================================================= */}
        {activeTab === 'scenes' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setSceneFilter('saved')}
                className={`px-3 py-1.5 rounded-xl font-semibold ${
                  sceneFilter === 'saved'
                    ? 'bg-cyan-500 text-slate-950 font-bold'
                    : 'bg-white/5 text-slate-300'
                }`}
              >
                Saved 3D Experiments ({filteredScenes.length})
              </button>
              <button
                onClick={() => setSceneFilter('autosaves')}
                className={`px-3 py-1.5 rounded-xl font-semibold ${
                  sceneFilter === 'autosaves'
                    ? 'bg-amber-400 text-slate-950 font-bold'
                    : 'bg-white/5 text-slate-300'
                }`}
              >
                Cloud Auto-Saves ({filteredAutoSaves.length})
              </button>
            </div>

            {sceneFilter === 'saved' ? (
              filteredScenes.length === 0 ? (
                <div className="p-8 rounded-2xl bg-black/30 border border-white/10 text-center text-slate-500">
                  No saved 3D scenes found on the server.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredScenes.map(scene => (
                    <div
                      key={scene.id}
                      className="p-3.5 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between gap-4"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="font-bold text-white text-sm flex items-center gap-2">
                          <span>{scene.title}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-cyan-950 text-cyan-300 border border-cyan-500/30">
                            {scene.snapshot?.mode || scene.mode}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          Owner: {scene.userName} ({scene.userEmail}) · Updated{' '}
                          {new Date(scene.updatedAt).toLocaleString()}
                        </div>
                        {scene.description && (
                          <p className="text-[11px] text-slate-300">{scene.description}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            onRestoreSceneSnapshot(scene.snapshot, scene.userName);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-semibold flex items-center gap-1"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Load Scene</span>
                        </button>
                        <button
                          onClick={async () => {
                            await labStorage.adminDeleteScene(scene.id);
                            onToast(`Deleted scene "${scene.title}".`);
                            await reloadOverview();
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                          title="Delete saved scene"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )
            ) : filteredAutoSaves.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/30 border border-white/10 text-center text-slate-500">
                No cloud auto-saves recorded yet.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredAutoSaves.map(auto => (
                  <div
                    key={auto.id}
                    className="p-3.5 rounded-xl bg-black/35 border border-white/10 flex items-center justify-between gap-4"
                  >
                    <div>
                      <div className="font-bold text-white text-sm flex items-center gap-2">
                        <span>{auto.userName}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-amber-950 text-amber-300 border border-amber-500/30">
                          Mode: {auto.mode}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {auto.userEmail} · Last auto-saved {new Date(auto.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          onRestoreSceneSnapshot(auto.snapshot, auto.userName);
                          onClose();
                        }}
                        className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-semibold flex items-center gap-1"
                      >
                        <Play className="w-3 h-3 fill-current" />
                        <span>Inspect 3D</span>
                      </button>
                      <button
                        onClick={async () => {
                          await labStorage.adminDeleteAutoSave(auto.id);
                          onToast('Deleted auto-save record.');
                          await reloadOverview();
                        }}
                        className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                        title="Delete auto-save"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ================================================================= */}
        {/* TAB 5: ASSIGNMENTS & LAB REPORTS                                  */}
        {/* ================================================================= */}
        {activeTab === 'labs' && (
          <div className="flex-1 overflow-y-auto p-6 space-y-5 text-xs">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setLabsSubView('submissions')}
                className={`px-3 py-1.5 rounded-xl font-semibold ${
                  labsSubView === 'submissions'
                    ? 'bg-emerald-500 text-slate-950 font-bold'
                    : 'bg-white/5 text-slate-300'
                }`}
              >
                Student Lab Submissions ({filteredSubmissions.length})
              </button>
              <button
                onClick={() => setLabsSubView('assignments')}
                className={`px-3 py-1.5 rounded-xl font-semibold ${
                  labsSubView === 'assignments'
                    ? 'bg-sky-400 text-slate-950 font-bold'
                    : 'bg-white/5 text-slate-300'
                }`}
              >
                Lab Assignments ({assignments.length})
              </button>
            </div>

            {labsSubView === 'assignments' ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <form
                  onSubmit={handleSaveAssignmentForm}
                  className="lg:col-span-5 p-4 rounded-2xl bg-black/35 border border-white/10 space-y-3"
                >
                  <div className="font-bold text-white text-sm">
                    {editingAssnId ? 'Edit Lab Assignment' : 'Create Lab Assignment'}
                  </div>
                  <input
                    type="text"
                    required
                    value={assnTitle}
                    onChange={e => setAssnTitle(e.target.value)}
                    placeholder="Assignment Title *"
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <select
                      value={assnCourse}
                      onChange={e => setAssnCourse(e.target.value as 'mechanics' | 'em')}
                      className="px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white"
                    >
                      <option value="mechanics">Mechanics</option>
                      <option value="em">E&amp;M</option>
                    </select>
                    <input
                      type="date"
                      value={assnDueDate}
                      onChange={e => setAssnDueDate(e.target.value)}
                      className="px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white"
                    />
                  </div>
                  <input
                    type="text"
                    value={assnTopic}
                    onChange={e => setAssnTopic(e.target.value)}
                    placeholder="Topic / Unit Reference"
                    className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white"
                  />
                  <textarea
                    rows={3}
                    value={assnDesc}
                    onChange={e => setAssnDesc(e.target.value)}
                    placeholder="Assignment directives and calculus rubric notes…"
                    className="w-full p-2.5 rounded-xl bg-black/60 border border-white/15 text-white"
                  />
                  <div className="flex justify-end gap-2">
                    {editingAssnId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingAssnId(null);
                          setAssnTitle('');
                          setAssnTopic('');
                          setAssnDesc('');
                        }}
                        className="px-3 py-1.5 rounded-xl bg-white/10 text-slate-300"
                      >
                        Cancel
                      </button>
                    )}
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold"
                    >
                      {editingAssnId ? 'Update Assignment' : 'Publish Assignment'}
                    </button>
                  </div>
                </form>

                <div className="lg:col-span-7 space-y-3">
                  {assignments.map(a => (
                    <div
                      key={a.id}
                      className="p-4 rounded-2xl bg-black/30 border border-white/10 flex items-start justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="font-bold text-white text-sm flex items-center gap-2">
                          <span>{a.title}</span>
                          <span className="text-[10px] font-mono px-2 py-0.2 rounded bg-white/10 text-slate-300">
                            {a.course === 'mechanics' ? 'Mechanics' : 'E&M'}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono">
                          {a.topic} · Due {a.dueDate || '—'} · By {a.assignedBy || 'Curriculum'}
                        </div>
                        {a.description && (
                          <p className="text-xs text-slate-300 pt-1 leading-relaxed">
                            {a.description}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          onClick={() => startEditAssignment(a)}
                          className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300"
                          title="Edit assignment"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={async () => {
                            await labStorage.deleteAssignment(a.id);
                            onToast(`Deleted assignment "${a.title}".`);
                            await reloadOverview();
                          }}
                          className="p-1.5 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400"
                          title="Delete assignment"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="p-8 rounded-2xl bg-black/30 border border-white/10 text-center text-slate-500">
                No lab report submissions found on the server.
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                <div className="lg:col-span-4 space-y-2">
                  {filteredSubmissions.map(sub => {
                    const isSel = selectedSubmission?.id === sub.id;
                    return (
                      <button
                        key={sub.id}
                        onClick={() => selectSubmissionForInspect(sub.id)}
                        className={`w-full p-3.5 rounded-xl border text-left transition ${
                          isSel
                            ? 'bg-violet-500/15 border-violet-400'
                            : 'bg-black/30 border-white/10 hover:bg-white/5'
                        }`}
                      >
                        <div className="flex items-center justify-between font-bold text-white">
                          <span>{sub.studentName}</span>
                          <span className="text-[10px] font-mono text-emerald-400">
                            {sub.grade !== undefined ? `${sub.grade}/100` : sub.status.toUpperCase()}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {sub.assignmentTitle}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {selectedSubmission && (
                  <div className="lg:col-span-8 p-5 rounded-2xl bg-black/35 border border-white/10 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-white/10">
                      <div>
                        <div className="font-bold text-white text-sm">
                          {selectedSubmission.studentName} ({selectedSubmission.studentEmail})
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {selectedSubmission.assignmentTitle} · {selectedSubmission.className}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {selectedSubmission.sceneSnapshot && (
                          <button
                            onClick={() => {
                              onRestoreSceneSnapshot(
                                selectedSubmission.sceneSnapshot,
                                selectedSubmission.studentName
                              );
                              onClose();
                            }}
                            className="px-3 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-semibold flex items-center gap-1"
                          >
                            <Play className="w-3 h-3 fill-current" />
                            <span>Inspect 3D Scene</span>
                          </button>
                        )}
                        <button
                          onClick={async () => {
                            await labStorage.adminDeleteSubmission(selectedSubmission.id);
                            setSelectedSubId(null);
                            onToast('Deleted lab submission.');
                            await reloadOverview();
                          }}
                          className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 font-semibold flex items-center gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Delete Report</span>
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                        <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">
                          Hypothesis
                        </div>
                        <p className="text-slate-200">{selectedSubmission.hypothesis || '—'}</p>
                      </div>
                      <div className="p-3 rounded-xl bg-black/40 border border-white/5">
                        <div className="text-[10px] font-mono uppercase text-slate-400 mb-1">
                          Conclusion ({selectedSubmission.dataTable?.length || 0} trials)
                        </div>
                        <p className="text-slate-200">{selectedSubmission.conclusion || '—'}</p>
                      </div>
                    </div>

                    {/* Grade & Status Override */}
                    <form
                      onSubmit={async e => {
                        e.preventDefault();
                        await labStorage.adminUpdateSubmission(selectedSubmission.id, {
                          status: statusVal,
                          grade: statusVal === 'graded' ? Number(gradeVal || 0) : null,
                          feedback: feedbackVal,
                        });
                        onToast('Saved submission evaluation.');
                        await reloadOverview();
                      }}
                      className="p-3.5 rounded-xl bg-black/40 border border-violet-500/25 space-y-2.5"
                    >
                      <div className="font-bold text-violet-300 flex items-center gap-1.5">
                        <Award className="w-4 h-4" />
                        <span>Update Grade, Status &amp; Feedback</span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                        <select
                          value={statusVal}
                          onChange={e =>
                            setStatusVal(e.target.value as 'draft' | 'submitted' | 'graded')
                          }
                          className="px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-white"
                        >
                          <option value="draft">Draft</option>
                          <option value="submitted">Submitted</option>
                          <option value="graded">Graded</option>
                        </select>
                        <input
                          type="number"
                          min="0"
                          max="100"
                          value={gradeVal}
                          onChange={e => setGradeVal(e.target.value)}
                          placeholder="Grade (0-100)"
                          className="px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-emerald-300 font-mono font-bold"
                        />
                        <input
                          type="text"
                          value={feedbackVal}
                          onChange={e => setFeedbackVal(e.target.value)}
                          placeholder="Evaluation feedback…"
                          className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-white"
                        />
                      </div>
                      <div className="flex justify-end">
                        <button
                          type="submit"
                          className="px-3.5 py-1.5 rounded-lg bg-violet-500 hover:bg-violet-400 text-slate-950 font-bold"
                        >
                          Save Evaluation
                        </button>
                      </div>
                    </form>

                    {/* Comments Inspection & Deletion */}
                    <div className="space-y-2">
                      <div className="font-bold text-slate-200 flex items-center gap-1.5">
                        <MessageSquare className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Comments ({selectedSubmission.comments?.length || 0})</span>
                      </div>
                      {(selectedSubmission.comments || []).map(c => (
                        <div
                          key={c.id}
                          className="p-2.5 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-2"
                        >
                          <div>
                            <span className="font-bold text-white">{c.authorName}</span>{' '}
                            <span className="text-[10px] text-slate-400 font-mono">
                              ({formatRoleLabel(c.authorRole)})
                            </span>
                            <p className="text-slate-300 mt-0.5">{c.text}</p>
                          </div>
                          <button
                            onClick={async () => {
                              try {
                                await labStorage.adminDeleteComment(c.id);
                                onToast('Deleted comment.');
                                await reloadOverview();
                              } catch (err) {
                                setErrorMsg(
                                  err instanceof Error ? err.message : 'Cannot delete comment.'
                                );
                              }
                            }}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400"
                            title="Delete comment"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      <form
                        onSubmit={async e => {
                          e.preventDefault();
                          if (!adminCommentText.trim()) return;
                          await labStorage.addSubmissionComment(
                            selectedSubmission.id,
                            adminCommentText.trim()
                          );
                          setAdminCommentText('');
                          await reloadOverview();
                        }}
                        className="flex gap-2 pt-1"
                      >
                        <input
                          type="text"
                          value={adminCommentText}
                          onChange={e => setAdminCommentText(e.target.value)}
                          placeholder="Add administrative comment…"
                          className="flex-1 px-3 py-1.5 rounded-xl bg-black/60 border border-white/15 text-white"
                        />
                        <button
                          type="submit"
                          className="px-3 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold flex items-center gap-1"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Post</span>
                        </button>
                      </form>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

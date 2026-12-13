'use client';

import React, { useState } from 'react';
import {
  LabAssignment,
  LabSubmission,
  LabDataRow,
  SceneSnapshot,
  UserProfile,
  formatRoleLabel,
} from '@/lib/types/lab';
import { getSceneSnapshotSummary, getSimulationBadgeInfo } from '@/lib/catalog/simulation-meta';
import { COULOMB_K } from '@/lib/physics/coulomb';
import {
  ClipboardList,
  X,
  Plus,
  Trash2,
  Send,
  Save,
  Camera,
  GraduationCap,
  Sparkles,
  MessageSquare,
  Calendar,
  Inbox,
} from 'lucide-react';

interface GuidedLabModalProps {
  isOpen: boolean;
  onClose: () => void;
  assignments: LabAssignment[];
  submissions: LabSubmission[];
  currentUser: UserProfile;
  onSaveDraft: (data: Partial<LabSubmission> & { assignmentId: string }) => void;
  onSubmitLab: (submission: LabSubmission) => void;
  getLiveSceneSnapshot: () => SceneSnapshot;
  liveSeparationDistance?: number;
  liveCoulombForce?: number;
  course?: 'mechanics' | 'em';
  onAddComment?: (assignmentId: string, submissionId: string | null, text: string) => void;
  isGuest?: boolean;
  onRequireSignIn?: () => void;
}

export const GuidedLabModal: React.FC<GuidedLabModalProps> = ({
  isOpen,
  onClose,
  assignments,
  submissions,
  currentUser,
  onSaveDraft,
  onSubmitLab,
  getLiveSceneSnapshot,
  liveSeparationDistance,
  liveCoulombForce,
  course = 'mechanics',
  onAddComment,
  isGuest = false,
}) => {
  const [selectedAssignmentId, setSelectedAssignmentId] = useState<string>(
    assignments[0]?.id || ''
  );

  const activeAssignment =
    assignments.find(a => a.id === selectedAssignmentId) || assignments[0] || null;
  const activeSubmission = activeAssignment
    ? submissions.find(s => s.assignmentId === activeAssignment.id) || null
    : null;

  const [newCommentText, setNewCommentText] = useState('');
  const [hypothesis, setHypothesis] = useState(activeSubmission?.hypothesis || '');
  const [dataTable, setDataTable] = useState<LabDataRow[]>(activeSubmission?.dataTable || []);
  const [analysisExplanation, setAnalysisExplanation] = useState(
    activeSubmission?.analysisExplanation || ''
  );
  const [conclusion, setConclusion] = useState(activeSubmission?.conclusion || '');
  const [snapshotPreview, setSnapshotPreview] = useState<SceneSnapshot | null>(
    activeSubmission?.sceneSnapshot || null
  );

  const trackKey = `${activeAssignment?.id || 'none'}:${activeSubmission?.id || 'new'}:${activeSubmission?.updatedAt || ''}`;
  const [prevTrackKey, setPrevTrackKey] = useState<string>(trackKey);

  if (trackKey !== prevTrackKey) {
    setPrevTrackKey(trackKey);
    setHypothesis(activeSubmission?.hypothesis || '');
    setDataTable(activeSubmission?.dataTable || []);
    setAnalysisExplanation(activeSubmission?.analysisExplanation || '');
    setConclusion(activeSubmission?.conclusion || '');
    setSnapshotPreview(activeSubmission?.sceneSnapshot || null);
  }

  if (!isOpen) return null;

  const isMechanics = (activeAssignment?.course || course) === 'mechanics';

  // Strict Blank Panel when Guest OR when no lab reports have been assigned to this user
  if (isGuest || !activeAssignment) {
    return (
      <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
        <div
          className={`border max-w-2xl w-full rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] ${
            isMechanics
              ? 'bg-[#050f0c] border-emerald-500/30 shadow-emerald-950/40 text-slate-200'
              : 'bg-[#060c18] border-sky-500/30 shadow-sky-950/40 text-slate-200'
          }`}
        >
          <div
            className={`px-6 py-4 border-b flex items-center justify-between ${
              isMechanics ? 'bg-[#030907] border-emerald-500/20' : 'bg-[#040810] border-sky-500/20'
            }`}
          >
            <div className="flex items-center space-x-3">
              <ClipboardList
                className={`w-5 h-5 ${isMechanics ? 'text-emerald-400' : 'text-sky-400'}`}
              />
              <h2 className="text-base font-bold text-white tracking-tight">Lab Reports</h2>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition"
              aria-label="Close Lab Reports"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="p-14 flex flex-col items-center justify-center text-center space-y-3 min-h-[280px]">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 flex items-center justify-center text-slate-500">
              <Inbox className="w-6 h-6" />
            </div>
            <div className="text-sm font-semibold text-slate-200">
              No Lab Reports Assigned
            </div>
            <p className="text-xs text-slate-400 max-w-sm leading-relaxed">
              {isGuest
                ? 'Sign in and enroll in a class to view lab reports assigned to you.'
                : 'You currently have no assigned lab reports. When your teacher assigns a lab to your class or directly to you, it will appear here.'}
            </p>
          </div>

          <div className="px-6 py-3 border-t border-white/10 bg-black/50 flex justify-end">
            <button
              onClick={onClose}
              className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 text-xs font-semibold transition"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  const isGraded = activeSubmission?.status === 'graded';
  const isSubmitted = activeSubmission?.status === 'submitted';

  const handleCaptureLiveReading = () => {
    const r = liveSeparationDistance && liveSeparationDistance > 0.1 ? liveSeparationDistance : 5.0;
    const q1 = Number(activeAssignment.fixedParameters?.q1Micro ?? 5.0) * 1e-6;
    const q2 = Number(activeAssignment.fixedParameters?.q2Micro ?? -5.0) * 1e-6;
    const theoreticalF = (COULOMB_K * Math.abs(q1 * q2)) / (r * r);
    const measuredF =
      liveCoulombForce !== undefined && liveCoulombForce > 0 ? liveCoulombForce : theoreticalF;
    const err = theoreticalF > 0 ? Math.abs((measuredF - theoreticalF) / theoreticalF) * 100 : 0;

    const newRow: LabDataRow = {
      trial: dataTable.length + 1,
      distanceR: parseFloat(r.toFixed(2)),
      rSquared: parseFloat((r * r).toFixed(2)),
      measuredForce: parseFloat(measuredF.toFixed(2)),
      calculatedForce: parseFloat(theoreticalF.toFixed(2)),
      percentError: parseFloat(err.toFixed(2)),
    };

    setDataTable(prev => [...prev, newRow]);
  };

  const handleAddManualRow = () => {
    const trialNum = dataTable.length + 1;
    const r = trialNum * 2.0;
    const q1 = Number(activeAssignment.fixedParameters?.q1Micro ?? 5.0) * 1e-6;
    const q2 = Number(activeAssignment.fixedParameters?.q2Micro ?? -5.0) * 1e-6;
    const theoreticalF = (COULOMB_K * Math.abs(q1 * q2)) / (r * r);

    setDataTable(prev => [
      ...prev,
      {
        trial: trialNum,
        distanceR: parseFloat(r.toFixed(2)),
        rSquared: parseFloat((r * r).toFixed(2)),
        measuredForce: parseFloat(theoreticalF.toFixed(2)),
        calculatedForce: parseFloat(theoreticalF.toFixed(2)),
        percentError: 0.0,
      },
    ]);
  };

  const handleDeleteRow = (index: number) => {
    setDataTable(prev => prev.filter((_, i) => i !== index));
  };

  const handleRowChange = (index: number, field: keyof LabDataRow, val: number) => {
    setDataTable(prev => {
      const copy = [...prev];
      const row = { ...copy[index], [field]: val };

      if (field === 'distanceR') {
        const r = Math.max(val, 0.1);
        row.rSquared = parseFloat((r * r).toFixed(2));
        const q1 = Number(activeAssignment.fixedParameters?.q1Micro ?? 5.0) * 1e-6;
        const q2 = Number(activeAssignment.fixedParameters?.q2Micro ?? -5.0) * 1e-6;
        row.calculatedForce = parseFloat(((COULOMB_K * Math.abs(q1 * q2)) / (r * r)).toFixed(2));
        row.percentError =
          row.calculatedForce > 0
            ? parseFloat(
                (Math.abs((row.measuredForce - row.calculatedForce) / row.calculatedForce) * 100).toFixed(2)
              )
            : 0;
      } else if (field === 'measuredForce') {
        row.percentError =
          row.calculatedForce > 0
            ? parseFloat(
                (Math.abs((val - row.calculatedForce) / row.calculatedForce) * 100).toFixed(2)
              )
            : 0;
      }

      copy[index] = row;
      return copy;
    });
  };

  const handleSaveDraft = () => {
    const liveSnapshot = getLiveSceneSnapshot();
    setSnapshotPreview(liveSnapshot);
    onSaveDraft({
      assignmentId: activeAssignment.id,
      hypothesis,
      dataTable,
      analysisExplanation,
      conclusion,
      sceneSnapshot: liveSnapshot,
    });
  };

  const handleSubmit = () => {
    const liveSnapshot = getLiveSceneSnapshot();
    const sub: LabSubmission = {
      id: activeSubmission?.id || `sub_${activeAssignment.id}_${currentUser.id}`,
      assignmentId: activeAssignment.id,
      assignmentTitle: activeAssignment.title,
      studentId: currentUser.id,
      studentName: currentUser.name,
      studentEmail: currentUser.email,
      classId: currentUser.classId,
      className: currentUser.className,
      status: 'submitted',
      submittedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      hypothesis,
      dataTable,
      analysisExplanation,
      conclusion,
      studentComments: activeSubmission?.studentComments || '',
      comments: activeSubmission?.comments || [],
      sceneSnapshot: liveSnapshot,
    };
    onSubmitLab(sub);
  };

  const handlePostStudentComment = () => {
    if (!newCommentText.trim()) return;
    onAddComment?.(activeAssignment.id, activeSubmission?.id || null, newCommentText.trim());
    setNewCommentText('');
  };

  const previewBadge = snapshotPreview ? getSimulationBadgeInfo(snapshotPreview.mode) : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 select-none">
      <div
        className={`border max-w-3xl w-full rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] transition-colors ${
          isMechanics
            ? 'bg-[#050f0c] border-emerald-500/30 shadow-emerald-950/40 text-slate-200'
            : 'bg-[#060c18] border-sky-500/30 shadow-sky-950/40 text-slate-200'
        }`}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between gap-3 ${
            isMechanics ? 'bg-[#030907] border-emerald-500/20' : 'bg-[#040810] border-sky-500/20'
          }`}
        >
          <div className="flex items-center space-x-3 min-w-0">
            <ClipboardList
              className={`w-5 h-5 shrink-0 ${isMechanics ? 'text-emerald-400' : 'text-sky-400'}`}
            />
            <div className="min-w-0">
              <div className="flex items-center flex-wrap gap-2">
                <h2 className="text-base font-bold text-white tracking-tight truncate">
                  {activeAssignment.title}
                </h2>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded font-bold uppercase ${
                    isMechanics ? 'bg-emerald-500/20 text-emerald-300' : 'bg-sky-500/20 text-sky-300'
                  }`}
                >
                  {isMechanics ? 'Mechanics Lab' : 'E&M Lab'}
                </span>
                <span
                  className={`text-[10px] font-mono px-2 py-0.5 rounded ${
                    isGraded
                      ? 'bg-emerald-950 text-emerald-400 border border-emerald-800/60'
                      : isSubmitted
                      ? 'bg-amber-950 text-amber-400 border border-amber-800/60'
                      : 'bg-white/10 text-slate-300'
                  }`}
                >
                  {isGraded
                    ? `Graded (${activeSubmission?.grade}/100)`
                    : isSubmitted
                    ? 'Submitted (Pending Review)'
                    : 'Draft In Progress'}
                </span>
              </div>
              <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5">
                {activeAssignment.subtitle && <span>{activeAssignment.subtitle}</span>}
                {activeAssignment.dueDate && (
                  <span className="flex items-center gap-1 font-mono text-slate-400">
                    <Calendar className="w-3 h-3" />
                    Due: {activeAssignment.dueDate}
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Assignment Switcher when user has multiple assigned lab reports */}
        {assignments.length > 1 && (
          <div className="px-6 py-2.5 border-b border-white/10 bg-black/30 flex items-center gap-2 overflow-x-auto">
            <span className="text-[10px] font-mono uppercase text-slate-400 shrink-0">
              Assigned ({assignments.length}):
            </span>
            {assignments.map(a => {
              const active = a.id === activeAssignment.id;
              return (
                <button
                  key={a.id}
                  onClick={() => setSelectedAssignmentId(a.id)}
                  className={`px-3 py-1 rounded-xl text-xs font-semibold shrink-0 transition border ${
                    active
                      ? isMechanics
                        ? 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40'
                        : 'bg-sky-500/20 text-sky-200 border-sky-500/40'
                      : 'bg-white/5 text-slate-400 border-white/10 hover:text-white'
                  }`}
                >
                  {a.title}
                </button>
              );
            })}
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {activeAssignment.description && (
            <div
              className={`p-4 rounded-2xl border text-xs leading-relaxed ${
                isMechanics
                  ? 'bg-[#071610] border-emerald-500/25 text-emerald-100/90'
                  : 'bg-[#081224] border-sky-500/25 text-sky-100/90'
              }`}
            >
              <div className="text-[10px] font-mono uppercase tracking-wider font-bold mb-1 opacity-80 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Instructor Assignment Description &amp; Directives</span>
              </div>
              <div>{activeAssignment.description}</div>
              {activeAssignment.objectives?.length > 0 && (
                <ul className="mt-2.5 pt-2.5 border-t border-white/10 space-y-1 text-[11px] text-slate-300 list-disc pl-4">
                  {activeAssignment.objectives.map((obj, idx) => (
                    <li key={idx}>{obj}</li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {/* Graded Feedback Banner (if graded) */}
          {isGraded && activeSubmission?.feedback && (
            <div className="p-4 rounded-xl bg-emerald-950/40 border border-emerald-700/60 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 font-bold text-emerald-400 text-sm">
                  <GraduationCap className="w-4 h-4" />
                  <span>Instructor Evaluation &amp; Grade</span>
                </div>
                <span className="font-mono text-base font-bold text-emerald-300">
                  Score: {activeSubmission.grade} / {activeAssignment.rubric?.totalMax || 100}
                </span>
              </div>
              <p className="text-slate-300 leading-relaxed italic bg-slate-900/60 p-3 rounded-lg border border-slate-800">
                &ldquo;{activeSubmission.feedback}&rdquo;
              </p>
              <div className="text-[10px] text-slate-400 font-mono">
                Graded by {activeSubmission.gradedBy} on{' '}
                {new Date(activeSubmission.gradedAt || '').toLocaleString()}
              </div>
            </div>
          )}

          {/* Section 1: Hypothesis */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-200 uppercase tracking-wide text-[11px]">
              1. Hypothesis &amp; Mathematical Prediction
            </label>
            <textarea
              rows={2}
              value={hypothesis}
              onChange={e => setHypothesis(e.target.value)}
              disabled={isSubmitted}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 disabled:opacity-75"
              placeholder="State your testable hypothesis and calculus prediction..."
            />
          </div>

          {/* Section 2: Data Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-200 uppercase tracking-wide text-[11px]">
                2. Experimental Data Collection Table
              </label>
              {!isSubmitted && (
                <div className="flex items-center space-x-2">
                  <button
                    onClick={handleCaptureLiveReading}
                    className="px-2.5 py-1 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-800/60 transition flex items-center space-x-1"
                    title="Capture live reading from active 3D simulation"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>Capture Active Reading</span>
                  </button>
                  <button
                    onClick={handleAddManualRow}
                    className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition flex items-center space-x-1"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Row</span>
                  </button>
                </div>
              )}
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left font-mono text-[11px]">
                <thead className="bg-slate-950 text-slate-400 uppercase text-[10px] border-b border-slate-800">
                  <tr>
                    <th className="py-2 px-3">Trial</th>
                    <th className="py-2 px-3">Distance r (m)</th>
                    <th className="py-2 px-3">r² (m²)</th>
                    <th className="py-2 px-3">Measured |F| (N)</th>
                    <th className="py-2 px-3">Theory F (N)</th>
                    <th className="py-2 px-3">% Error</th>
                    {!isSubmitted && <th className="py-2 px-3 text-right">Action</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 bg-slate-950/40">
                  {dataTable.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-slate-500">
                        No trial measurements recorded yet. Click &quot;Add Row&quot; or &quot;Capture Active Reading&quot;.
                      </td>
                    </tr>
                  ) : (
                    dataTable.map((row, idx) => (
                      <tr key={idx} className="hover:bg-slate-900/50 transition">
                        <td className="py-2 px-3 text-slate-400 font-bold">#{row.trial}</td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            value={row.distanceR}
                            disabled={isSubmitted}
                            onChange={e =>
                              handleRowChange(idx, 'distanceR', parseFloat(e.target.value) || 1)
                            }
                            className="w-20 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-cyan-300"
                          />
                        </td>
                        <td className="py-2 px-3 text-slate-400">{row.rSquared.toFixed(2)}</td>
                        <td className="py-2 px-3">
                          <input
                            type="number"
                            step="0.1"
                            value={row.measuredForce}
                            disabled={isSubmitted}
                            onChange={e =>
                              handleRowChange(idx, 'measuredForce', parseFloat(e.target.value) || 0)
                            }
                            className="w-24 bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-amber-300 font-bold"
                          />
                        </td>
                        <td className="py-2 px-3 text-slate-400">
                          {row.calculatedForce.toFixed(2)}
                        </td>
                        <td className="py-2 px-3">
                          <span
                            className={`font-semibold ${
                              row.percentError < 5.0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {row.percentError.toFixed(2)}%
                          </span>
                        </td>
                        {!isSubmitted && (
                          <td className="py-2 px-3 text-right">
                            <button
                              onClick={() => handleDeleteRow(idx)}
                              className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-slate-900"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Section 3: Physical Explanation */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-200 uppercase tracking-wide text-[11px]">
              3. Physical Explanation &amp; Calculus Analysis
            </label>
            <textarea
              rows={2}
              value={analysisExplanation}
              onChange={e => setAnalysisExplanation(e.target.value)}
              disabled={isSubmitted}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 disabled:opacity-75"
              placeholder="Explain your derivation, regression analysis, and sources of error..."
            />
          </div>

          {/* Section 4: Conclusion */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-200 uppercase tracking-wide text-[11px]">
              4. Experimental Conclusion
            </label>
            <textarea
              rows={2}
              value={conclusion}
              onChange={e => setConclusion(e.target.value)}
              disabled={isSubmitted}
              className="w-full bg-slate-950 border border-slate-700 rounded-lg p-2.5 text-slate-200 focus:outline-none focus:border-cyan-500 disabled:opacity-75"
              placeholder="State your final experimental conclusion..."
            />
          </div>

          {/* Section 5: Submission Comments */}
          <div className="space-y-3 pt-3 border-t border-white/10">
            <div className="flex items-center justify-between">
              <label className="font-semibold text-slate-200 uppercase tracking-wide text-[11px] flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                <span>5. Submission Comments &amp; Dialogue with Instructor</span>
              </label>
              <span className="text-[10px] text-slate-400">
                Ask questions or provide notes to your instructor
              </span>
            </div>

            {activeSubmission?.comments && activeSubmission.comments.length > 0 && (
              <div className="space-y-2 p-3 rounded-2xl bg-black/40 border border-white/10 max-h-48 overflow-y-auto">
                {activeSubmission.comments.map(c => (
                  <div
                    key={c.id}
                    className={`p-2.5 rounded-xl text-xs space-y-1 ${
                      c.authorRole === 'instructor'
                        ? 'bg-amber-500/10 border border-amber-500/20 text-amber-200'
                        : isMechanics
                        ? 'bg-emerald-500/10 border border-emerald-500/20 text-emerald-200'
                        : 'bg-sky-500/10 border border-sky-500/20 text-sky-200'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
                      <span className="font-bold text-white flex items-center gap-1">
                        {formatRoleLabel(c.authorRole)}: {c.authorName}
                      </span>
                      <span>
                        {new Date(c.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{c.text}</p>
                  </div>
                ))}
              </div>
            )}

            <div className="flex gap-2">
              <input
                type="text"
                value={newCommentText}
                onChange={e => setNewCommentText(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handlePostStudentComment();
                  }
                }}
                className={`flex-1 px-3 py-2 bg-black/50 border rounded-xl text-white text-xs placeholder-slate-500 focus:outline-none ${
                  isMechanics
                    ? 'border-emerald-500/30 focus:border-emerald-400'
                    : 'border-sky-500/30 focus:border-sky-400'
                }`}
                placeholder="Add a comment or inquiry about your lab report..."
              />
              <button
                type="button"
                onClick={handlePostStudentComment}
                disabled={!newCommentText.trim()}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition disabled:opacity-50 flex items-center gap-1.5 ${
                  isMechanics
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : 'bg-sky-400 hover:bg-sky-300 text-slate-950'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Post</span>
              </button>
            </div>
          </div>

          {/* Snapshot Notice */}
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 text-[11px] flex flex-wrap items-center justify-between gap-2 text-slate-400">
            <div className="flex items-center space-x-2">
              <Camera className={`w-4 h-4 ${isMechanics ? 'text-emerald-400' : 'text-sky-400'}`} />
              <span>
                On submission, the active simulation state snapshot is attached for instructor evaluation.
              </span>
            </div>
            {snapshotPreview && previewBadge && (
              <span className="text-emerald-400 font-mono text-[10px]">
                ✓ {previewBadge.fullLabel} ({getSceneSnapshotSummary(snapshotPreview)})
              </span>
            )}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-3.5 border-t border-white/10 bg-black/60 flex items-center justify-between">
          <div className="text-[11px] text-slate-400">
            Account: <span className="text-white font-medium">{currentUser.name}</span> (
            {currentUser.className})
          </div>

          <div className="flex items-center space-x-2">
            {!isSubmitted && (
              <button
                onClick={handleSaveDraft}
                className="px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 font-semibold transition flex items-center space-x-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Draft</span>
              </button>
            )}

            {!isSubmitted ? (
              <button
                onClick={handleSubmit}
                className={`px-4 py-1.5 rounded-xl font-bold transition flex items-center space-x-1.5 shadow-md ${
                  isMechanics
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950 shadow-emerald-600/30'
                    : 'bg-sky-400 hover:bg-sky-300 text-slate-950 shadow-sky-600/30'
                }`}
              >
                <Send className="w-3.5 h-3.5" />
                <span>Submit Final Lab</span>
              </button>
            ) : (
              <button
                onClick={onClose}
                className="px-4 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-slate-200 transition"
              >
                Close Lab Card
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

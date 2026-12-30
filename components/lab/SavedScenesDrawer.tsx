'use client';

import React, { useState, useRef } from 'react';
import { SavedExperiment, SceneSnapshot } from '@/lib/types/lab';
import {
  getSceneSnapshotSummary,
  getSimulationBadgeInfo,
  isValidSimulationMode,
} from '@/lib/catalog/simulation-meta';
import { getUnitThemePalette } from '@/lib/ui/unit-selection-data';
import {
  FolderOpen,
  X,
  Plus,
  Download,
  Upload,
  Trash2,
  Play,
  RotateCcw,
  Clock,
  Layers,
  LogIn,
  Lock,
  Share2,
  Check,
} from 'lucide-react';

interface SavedScenesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  course?: 'mechanics' | 'em';
  savedExperiments: SavedExperiment[];
  onSaveCurrentScene: (title: string, description: string) => void;
  onLoadExperiment: (snapshot: SceneSnapshot) => void;
  onDeleteExperiment: (id: string) => void;
  onExportCurrentScene: () => void;
  onImportSceneJSON: (snapshot: SceneSnapshot) => void;
  lastAutoSave?: SceneSnapshot | null;
  onRestoreAutoSave?: () => void;
  isGuest?: boolean;
  isInSimulation?: boolean;
  onRequireSignIn?: () => void;
  onShareCopied?: (url: string) => void;
}

export const SavedScenesDrawer: React.FC<SavedScenesDrawerProps> = ({
  isOpen,
  onClose,
  course = 'mechanics',
  savedExperiments,
  onSaveCurrentScene,
  onLoadExperiment,
  onDeleteExperiment,
  onExportCurrentScene,
  onImportSceneJSON,
  lastAutoSave,
  onRestoreAutoSave,
  isGuest = false,
  isInSimulation = true,
  onRequireSignIn,
  onShareCopied,
}) => {
  const [newTitle, setNewTitle] = useState('');
  const [newDescription, setNewDescription] = useState('');
  const [isSavingNew, setIsSavingNew] = useState(false);
  const [copiedSceneId, setCopiedSceneId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const palette = getUnitThemePalette(course);

  const handleCreateSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !isInSimulation) return;
    onSaveCurrentScene(newTitle, newDescription);
    setNewTitle('');
    setNewDescription('');
    setIsSavingNew(false);
  };

  const handleShareScene = async (exp: SavedExperiment) => {
    if (!exp.shareCode || typeof window === 'undefined') return;
    const url = `${window.location.origin}/SavedScenes/${exp.shareCode}`;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else {
        const ta = document.createElement('textarea');
        ta.value = url;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      }
      setCopiedSceneId(exp.id);
      onShareCopied?.(url);
      setTimeout(() => {
        setCopiedSceneId(prev => (prev === exp.id ? null : prev));
      }, 2200);
    } catch {
      onShareCopied?.(url);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = event => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text) as SceneSnapshot;
        if (parsed && isValidSimulationMode(parsed.mode)) {
          onImportSceneJSON(parsed);
          onClose();
        } else {
          alert('Invalid experiment snapshot file format: unrecognized simulation mode.');
        }
      } catch {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div
      data-course={course}
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4 font-ui"
    >
      <div
        className={`border max-w-3xl w-full rounded-[24px] overflow-hidden flex flex-col max-h-[85vh] backdrop-blur-2xl ${palette.modalPanelClass}`}
      >
        {/* Header */}
        <div
          className={`px-6 py-4 border-b flex items-center justify-between ${palette.modalHeaderClass}`}
        >
          <div className="flex items-center space-x-3">
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center ${palette.accentPillClass}`}>
              <FolderOpen className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-display text-xl text-[color:var(--ink-primary)] tracking-[-0.018em] leading-tight">
                Saved Scenes &amp; Shareable Links
              </h2>
              <p className="text-xs text-[color:var(--ink-secondary)] mt-0.5">
                Cloud snapshots across all 73 simulations, shareable URLs, and portable JSON
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-[color:var(--ink-muted)] hover:text-white hover:bg-white/[0.06] transition cursor-pointer"
            aria-label="Close Saved Scenes"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-[color:var(--ink-secondary)]">
          {isGuest && (
            <div
              className={`p-4 rounded-2xl border flex flex-wrap items-center justify-between gap-3 ${palette.modalInsetClass}`}
            >
              <div className="flex items-start gap-2.5 max-w-md">
                <Lock className={`w-4 h-4 shrink-0 mt-0.5 ${palette.accentTextClass}`} />
                <div>
                  <div className="font-medium text-[color:var(--ink-primary)] text-xs">
                    Guest Session — Cloud Saving Disabled
                  </div>
                  <p className="text-[11px] text-[color:var(--ink-secondary)] mt-0.5 leading-relaxed">
                    Sign in to save 3D experiments, generate shareable links, and sync auto-saves
                    across devices. Guests can still import or export local JSON files.
                  </p>
                </div>
              </div>
              {onRequireSignIn && (
                <button
                  onClick={() => {
                    onClose();
                    onRequireSignIn();
                  }}
                  className={`px-4 py-2 rounded-full font-semibold text-xs flex items-center gap-1.5 transition cursor-pointer ${palette.accentSolidClass}`}
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In / Sign Up</span>
                </button>
              )}
            </div>
          )}

          {/* Top Actions: Save New, Export, Import */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 p-3 rounded-2xl border ${palette.modalInsetClass}`}
          >
            <div className="flex items-center space-x-2">
              {isInSimulation ? (
                <>
                  <button
                    disabled={isGuest}
                    onClick={() => {
                      if (isGuest) {
                        onRequireSignIn?.();
                        return;
                      }
                      setIsSavingNew(prev => !prev);
                    }}
                    className={`px-3.5 py-1.5 rounded-full disabled:opacity-40 disabled:cursor-not-allowed font-semibold transition flex items-center space-x-1.5 cursor-pointer ${palette.accentSolidClass}`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Save Current 3D Scene</span>
                  </button>
                  {!isGuest && lastAutoSave && onRestoreAutoSave && (
                    <button
                      onClick={() => {
                        onRestoreAutoSave();
                        onClose();
                      }}
                      className={`px-3 py-1.5 rounded-full transition flex items-center space-x-1.5 cursor-pointer ${palette.secondaryButtonClass}`}
                      title="Reload state automatically cached from last session"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-[color:var(--course-warm)]" />
                      <span>Restore Auto-Save</span>
                    </button>
                  )}
                </>
              ) : (
                <span className="text-[11px] text-[color:var(--ink-muted)] px-1.5">
                  Open any simulation to save a new snapshot, or load any saved scene below.
                </span>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {isInSimulation && (
                <button
                  onClick={onExportCurrentScene}
                  className={`px-3 py-1.5 rounded-full transition flex items-center space-x-1.5 cursor-pointer ${palette.secondaryButtonClass}`}
                  title="Download scene snapshot as a JSON file"
                >
                  <Download className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                  <span>Export JSON</span>
                </button>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                className={`px-3 py-1.5 rounded-full transition flex items-center space-x-1.5 cursor-pointer ${palette.secondaryButtonClass}`}
                title="Upload and restore a saved JSON experiment file"
              >
                <Upload className={`w-3.5 h-3.5 ${palette.accentTextClass}`} />
                <span>Import JSON</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>
          </div>

          {/* New Save Form */}
          {isInSimulation && isSavingNew && (
            <form
              onSubmit={handleCreateSave}
              className={`p-4 rounded-2xl border space-y-3 ${palette.modalInsetClass}`}
            >
              <div className={`font-medium flex items-center space-x-1.5 ${palette.accentTextClass}`}>
                <Plus className="w-4 h-4" />
                <span>Create Permanent Scene Snapshot</span>
              </div>
              <div>
                <label className="block text-[color:var(--ink-muted)] mb-1">Experiment Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Custom Sliders & 2D View Configuration"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className={`w-full border rounded-xl px-3 py-2 text-xs transition ${palette.modalInputClass}`}
                  required
                />
              </div>
              <div>
                <label className="block text-[color:var(--ink-muted)] mb-1">Notes / Description (Optional)</label>
                <textarea
                  placeholder="e.g. Verified equilibrium condition with custom parameters."
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  rows={2}
                  className={`w-full border rounded-xl px-3 py-2 text-xs transition ${palette.modalInputClass}`}
                />
              </div>
              <div className="flex justify-end space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsSavingNew(false)}
                  className="px-3.5 py-1.5 rounded-full text-[color:var(--ink-secondary)] hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className={`px-4 py-1.5 rounded-full font-semibold cursor-pointer ${palette.accentSolidClass}`}
                >
                  Confirm &amp; Save
                </button>
              </div>
            </form>
          )}

          {/* Saved Experiments List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-[color:var(--ink-muted)] font-tech uppercase text-[10px] tracking-[0.14em]">
              <span>Saved Experiment Versions ({savedExperiments.length})</span>
              <span>Server Cloud Storage</span>
            </div>

            {savedExperiments.length === 0 ? (
              <div
                className={`p-10 text-center rounded-2xl border text-[color:var(--ink-muted)] space-y-2.5 ${palette.modalInsetClass}`}
              >
                <Layers className="w-7 h-7 mx-auto opacity-50" />
                <p className="max-w-sm mx-auto leading-relaxed">
                  {isInSimulation
                    ? 'No saved snapshots yet. Click "Save Current 3D Scene" to bookmark your simulation state.'
                    : 'No saved scenes yet. Open any simulation and save a snapshot to access it from anywhere.'}
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {savedExperiments.map(exp => {
                  const snap = exp.snapshot;
                  const badge = getSimulationBadgeInfo(snap?.mode || exp.mode);
                  const summaryText = getSceneSnapshotSummary(snap);
                  const isCopied = copiedSceneId === exp.id;

                  return (
                    <div
                      key={exp.id}
                      className={`p-3.5 rounded-2xl border hover:border-white/[0.15] transition flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 group ${palette.modalInsetClass}`}
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-medium text-[color:var(--ink-primary)] text-sm truncate">
                            {exp.title}
                          </span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md font-tech font-medium ${badge.badgeClass}`}
                          >
                            {badge.fullLabel}
                          </span>
                        </div>
                        {exp.description && (
                          <p className="text-[color:var(--ink-secondary)] text-[11px] line-clamp-1">
                            {exp.description}
                          </p>
                        )}
                        <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[10px] text-[color:var(--ink-muted)] font-tech">
                          <span className="flex items-center space-x-1">
                            <Clock className="w-3 h-3" />
                            <span>{new Date(exp.updatedAt).toLocaleDateString()}</span>
                          </span>
                          <span>·</span>
                          <span>{summaryText}</span>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 shrink-0">
                        {exp.shareCode && (
                          <button
                            onClick={() => void handleShareScene(exp)}
                            className={`px-3 py-1.5 rounded-full border font-medium transition flex items-center space-x-1 cursor-pointer ${
                              isCopied
                                ? palette.accentPillClass
                                : palette.secondaryButtonClass
                            }`}
                            title="Copy shareable scene link to clipboard"
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Copied!</span>
                              </>
                            ) : (
                              <>
                                <Share2 className={`w-3 h-3 ${palette.accentTextClass}`} />
                                <span>Share</span>
                              </>
                            )}
                          </button>
                        )}
                        <button
                          onClick={() => {
                            onLoadExperiment(snap);
                            onClose();
                          }}
                          className={`px-3.5 py-1.5 rounded-full font-semibold transition flex items-center space-x-1 cursor-pointer ${palette.accentSolidClass}`}
                          title="Jump to this simulation and restore its exact configuration"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Load Scene</span>
                        </button>
                        <button
                          onClick={() => onDeleteExperiment(exp.id)}
                          className="p-1.5 rounded-full text-[color:var(--ink-muted)] hover:text-[#f0b6a9] hover:bg-[#e8917f]/[0.12] transition cursor-pointer"
                          title="Permanently delete snapshot and retire its share link"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div
          className={`px-6 py-3 border-t flex items-center justify-between text-[11px] text-[color:var(--ink-muted)] ${palette.modalHeaderClass}`}
        >
          <span>
            Preserves simulation parameters, sub-modes, 2D/3D view mode, and 3D camera framing.
          </span>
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

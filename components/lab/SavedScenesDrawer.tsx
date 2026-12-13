'use client';

import React, { useState, useRef } from 'react';
import { SavedExperiment, SceneSnapshot } from '@/lib/types/lab';
import {
  getSceneSnapshotSummary,
  getSimulationBadgeInfo,
  isValidSimulationMode,
} from '@/lib/catalog/simulation-meta';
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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700/80 max-w-3xl w-full rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/70">
          <div className="flex items-center space-x-2.5">
            <FolderOpen className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-base font-bold text-white tracking-tight">
                Saved Scenes &amp; Shareable Links
              </h2>
              <p className="text-xs text-slate-400">
                Cloud scene persistence across all 73 simulations, shareable URLs, and JSON portability
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-slate-300">
          {isGuest && (
            <div className="p-4 rounded-xl bg-cyan-950/35 border border-cyan-500/35 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 max-w-md">
                <Lock className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-xs">
                    Guest Session — Cloud Saving Disabled
                  </div>
                  <p className="text-[11px] text-slate-300 mt-0.5 leading-relaxed">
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
                  className="px-3.5 py-2 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In / Sign Up</span>
                </button>
              )}
            </div>
          )}

          {/* Top Actions: Save New, Export, Import */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-950 border border-slate-800">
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
                    className="px-3 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-semibold transition flex items-center space-x-1.5"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Save Current 3D Scene</span>
                  </button>
                  {!isGuest && lastAutoSave && onRestoreAutoSave && (
                    <button
                      onClick={() => {
                        onRestoreAutoSave();
                        onClose();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center space-x-1.5"
                      title="Reload state automatically cached from last session"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                      <span>Restore Auto-Save</span>
                    </button>
                  )}
                </>
              ) : (
                <span className="text-[11px] text-slate-400 px-1">
                  Open any simulation to save a new snapshot, or load any saved scene below.
                </span>
              )}
            </div>

            <div className="flex items-center space-x-2">
              {isInSimulation && (
                <button
                  onClick={onExportCurrentScene}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition flex items-center space-x-1"
                  title="Download scene snapshot as a JSON file"
                >
                  <Download className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Export JSON</span>
                </button>
              )}
              <button
                onClick={() => fileInputRef.current?.click()}
                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition flex items-center space-x-1"
                title="Upload and restore a saved JSON experiment file"
              >
                <Upload className="w-3.5 h-3.5 text-emerald-400" />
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
              className="p-4 rounded-xl bg-slate-950 border border-cyan-500/30 space-y-3"
            >
              <div className="font-semibold text-cyan-400 flex items-center space-x-1.5">
                <Plus className="w-4 h-4" />
                <span>Create Permanent Scene Snapshot</span>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Experiment Title *</label>
                <input
                  type="text"
                  placeholder="e.g. Custom Sliders & 2D View Configuration"
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                  required
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Notes / Description (Optional)</label>
                <textarea
                  placeholder="e.g. Verified equilibrium condition with custom parameters."
                  value={newDescription}
                  onChange={e => setNewDescription(e.target.value)}
                  rows={2}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-slate-200 focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-1">
                <button
                  type="button"
                  onClick={() => setIsSavingNew(false)}
                  className="px-3 py-1 rounded-lg text-slate-400 hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-slate-950 font-semibold"
                >
                  Confirm &amp; Save
                </button>
              </div>
            </form>
          )}

          {/* Saved Experiments List */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-slate-400 uppercase font-semibold text-[10px] tracking-wider">
              <span>Saved Experiment Versions ({savedExperiments.length})</span>
              <span>Server Cloud Storage</span>
            </div>

            {savedExperiments.length === 0 ? (
              <div className="p-8 text-center bg-slate-950/60 rounded-xl border border-slate-800 text-slate-500 space-y-2">
                <Layers className="w-8 h-8 mx-auto text-slate-600" />
                <p>
                  {isInSimulation
                    ? 'No saved snapshots yet. Click "Save Current 3D Scene" to bookmark your simulation state!'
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
                      className="p-3.5 rounded-xl bg-slate-950 border border-slate-800/90 hover:border-slate-700 transition flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 group"
                    >
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex items-center flex-wrap gap-2">
                          <span className="font-bold text-white text-sm truncate">{exp.title}</span>
                          <span
                            className={`text-[10px] px-2 py-0.5 rounded-md font-mono font-semibold ${badge.badgeClass}`}
                          >
                            {badge.fullLabel}
                          </span>
                        </div>
                        {exp.description && (
                          <p className="text-slate-400 text-[11px] line-clamp-1">
                            {exp.description}
                          </p>
                        )}
                        <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-[10px] text-slate-500 font-mono">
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
                            className={`px-2.5 py-1.5 rounded-lg border font-semibold transition flex items-center space-x-1 ${
                              isCopied
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : 'bg-white/5 hover:bg-white/10 text-slate-200 border-white/15'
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
                                <Share2 className="w-3 h-3 text-sky-400" />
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
                          className="px-3 py-1.5 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-300 border border-cyan-500/40 font-semibold transition flex items-center space-x-1"
                          title="Jump to this simulation and restore its exact configuration"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Load Scene</span>
                        </button>
                        <button
                          onClick={() => onDeleteExperiment(exp.id)}
                          className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-slate-900 transition"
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
        <div className="px-6 py-3 border-t border-slate-800 bg-slate-950/80 flex items-center justify-between text-[11px] text-slate-400">
          <span>
            Preserves simulation parameters, sub-modes, 2D/3D view mode, and 3D camera framing.
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

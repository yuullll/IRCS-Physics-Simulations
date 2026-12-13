'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, ArrowLeft, Compass, Loader2 } from 'lucide-react';
import SimulationCockpit from '@/components/SimulationCockpit';
import { isValidSimulationMode } from '@/lib/catalog/simulation-meta';
import { getSimulationRouteByMode } from '@/lib/routes';
import type { PublicSharedScene } from '@/lib/types/lab';

const SHARE_PATH_REGEX = /^\/SavedScenes\/([A-Za-z0-9_-]{11})\/?$/;

type LoadState =
  | { status: 'loading' }
  | { status: 'not_found'; message: string }
  | { status: 'ready'; scene: PublicSharedScene };

export function SharedSceneLoader() {
  const [state, setState] = useState<LoadState>({ status: 'loading' });

  useEffect(() => {
    let cancelled = false;
    const pathname = typeof window !== 'undefined' ? window.location.pathname : '';
    const match = pathname.match(SHARE_PATH_REGEX);

    (async () => {
      if (!match) {
        await Promise.resolve();
        if (!cancelled) {
          setState({
            status: 'not_found',
            message: 'This shared scene link is invalid or incomplete.',
          });
        }
        return;
      }

      const shareCode = match[1];
      try {
        const res = await fetch(`/api/shared-scenes/${encodeURIComponent(shareCode)}`, {
          method: 'GET',
          credentials: 'same-origin',
          headers: { Accept: 'application/json' },
        });
        const data = await res.json().catch(() => ({}));
        if (cancelled) return;

        if (!res.ok || !data?.scene || !isValidSimulationMode(data.scene.mode)) {
          setState({
            status: 'not_found',
            message:
              data?.error ||
              'This shared scene was deleted or is no longer available.',
          });
          return;
        }

        const scene: PublicSharedScene = {
          ...data.scene,
          snapshot: {
            ...(data.scene.snapshot || {}),
            mode: data.scene.mode,
            title: data.scene.title,
          },
        };
        setState({ status: 'ready', scene });
      } catch {
        if (!cancelled) {
          setState({
            status: 'not_found',
            message: 'Unable to load this shared scene right now. Please try again shortly.',
          });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status === 'loading') {
    return (
      <div className="w-screen h-screen bg-[#050811] text-slate-200 flex flex-col items-center justify-center gap-4 px-6">
        <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
        <div className="text-sm font-mono text-slate-300">
          Loading shared 3D physics scene…
        </div>
      </div>
    );
  }

  if (state.status === 'not_found') {
    return (
      <div className="w-screen h-screen bg-[#050811] text-slate-200 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-[#091224] border border-white/10 shadow-2xl p-8 text-center space-y-5">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-amber-500/15 border border-amber-500/35 flex items-center justify-center text-amber-400">
            <AlertTriangle className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold text-white tracking-tight">
              Scene Deleted or Unavailable
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              {state.message}
            </p>
          </div>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <Link
              href="/"
              className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-xs transition flex items-center justify-center gap-2"
            >
              <Compass className="w-4 h-4" />
              <span>Open Simulation Catalog</span>
            </Link>
            <Link
              href="/EM/"
              className="w-full sm:w-auto px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 text-xs font-semibold transition flex items-center justify-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Browse E&amp;M</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const simRoute = getSimulationRouteByMode(state.scene.mode);
  if (!simRoute) {
    return (
      <div className="w-screen h-screen bg-[#050811] text-slate-200 flex items-center justify-center p-6">
        <div className="text-sm text-rose-300">
          Unsupported simulation mode in shared scene.
        </div>
      </div>
    );
  }

  return (
    <SimulationCockpit
      initialRoute={{
        kind: 'simulation',
        mode: simRoute.mode,
        unitId: simRoute.unitId,
      }}
      sharedScene={state.scene}
    />
  );
}

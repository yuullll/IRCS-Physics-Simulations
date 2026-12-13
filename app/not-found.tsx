import Link from 'next/link';
import { Compass, Orbit, Zap } from 'lucide-react';
import { getCoursePath } from '@/lib/routes';

export default function NotFoundPage() {
  return (
    <main className="min-h-screen w-full bg-[#050811] text-slate-100 flex items-center justify-center px-6 py-16">
      <div className="max-w-lg w-full rounded-3xl bg-[#0a1224]/90 border border-white/15 p-8 sm:p-10 shadow-2xl space-y-6 text-center">
        <div className="mx-auto w-12 h-12 rounded-2xl bg-sky-500/15 border border-sky-400/30 flex items-center justify-center text-sky-300">
          <Compass className="w-6 h-6" />
        </div>

        <div className="space-y-2">
          <p className="text-xs font-mono uppercase tracking-[0.18em] text-sky-400">
            404 · Route Not Found
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
            Simulation page not found
          </h1>
          <p className="text-sm text-slate-300/85 leading-relaxed">
            This URL does not match a course, unit, or simulation in the AP Physics C catalog.
            Choose a course below to return to the laboratory.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
          <Link
            href={getCoursePath('mechanics')}
            className="px-4 py-3 rounded-xl bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-2"
          >
            <Orbit className="w-4 h-4" />
            <span>AP Physics C: Mechanics</span>
          </Link>
          <Link
            href={getCoursePath('em')}
            className="px-4 py-3 rounded-xl bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-bold transition flex items-center justify-center gap-2"
          >
            <Zap className="w-4 h-4" />
            <span>AP Physics C: E&amp;M</span>
          </Link>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="text-xs font-mono text-slate-400 hover:text-white underline underline-offset-4 transition"
          >
            Return to Home Catalog (/)
          </Link>
        </div>
      </div>
    </main>
  );
}

import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Camera, Download, Printer, RotateCcw } from 'lucide-react';
import { PAPERS, SONGS, type PaperId, type StripSession } from '../../shared/types';
import { exportStripAsJpg } from '../lib/camera';
import { loadLocalSession, saveLocalSession } from '../lib/session';
import {
  formatStripTimestamp,
  generateSampleHalfFrame,
  getPaperBackgroundStyle,
  isDarkPaper,
} from '../lib/textures';
import { DashedHeart, StarMark } from '../components/BrandMarks';
import { SandalRoseBackdrop } from '../components/SandalRoseBackdrop';

function buildSampleSession(): StripSession {
  return {
    id: 'sample',
    songId: 'la-vie-en-rose',
    paper: 'roses',
    filterA: 'natural',
    filterB: 'natural',
    framesA: [0, 1, 2, 3].map((i) => generateSampleHalfFrame(i, 'left')),
    framesB: [0, 1, 2, 3].map((i) => generateSampleHalfFrame(i, 'right')),
    status: 'completed',
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
  };
}

export function SharePage({ isSample = false }: { isSample?: boolean }) {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const stateSession = (location.state as { session?: StripSession } | null)?.session ?? null;

  const sampleSession = useMemo(() => (isSample ? buildSampleSession() : null), [isSample]);
  const initialSession = sampleSession ?? stateSession ?? loadLocalSession(id);

  const [session, setSession] = useState<StripSession | null>(initialSession);
  const [paper, setPaper] = useState<PaperId>(initialSession?.paper ?? 'roses');
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (isSample) {
      const sample = buildSampleSession();
      setSession(sample);
      setPaper(sample.paper);
      return;
    }

    const found = stateSession ?? loadLocalSession(id);
    if (found) {
      setSession(found);
      setPaper(found.paper);
    }
  }, [id, isSample, stateSession]);

  if (!session) {
    return (
      <div className="relative min-h-screen flex flex-col items-center justify-center px-6 gap-4 text-center">
        <SandalRoseBackdrop />
        <div className="relative z-10 flex flex-col items-center gap-4 bg-[#FFE9A8]/90 rounded-lg p-6 border border-[#C7C2B8]">
          <h1 className="font-display text-4xl font-bold text-[#141413]">No strip developed yet</h1>
          <p className="text-sm text-[#4A4641] max-w-md">
            Step into the booth together to capture 4 poses and create your photo strip right here.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/booth"
              className="px-6 py-2.5 rounded-full bg-[#141413] text-[#FFFFFF] text-sm font-semibold"
            >
              Open Filmbooth
            </Link>
            <Link
              to="/sample"
              className="px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] text-sm font-semibold"
            >
              View sample strip
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const song = SONGS.find((s) => s.id === session.songId) ?? SONGS[0];
  const darkPaper = isDarkPaper(paper);

  const handlePaperChange = (nextPaper: PaperId) => {
    setPaper(nextPaper);
    if (!isSample) {
      const updated: StripSession = { ...session, paper: nextPaper };
      setSession(updated);
      saveLocalSession(updated);
    }
  };

  const handleExportJpg = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportStripAsJpg(session, paper);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-between px-6 lg:px-12 py-6 max-w-6xl mx-auto gap-8">
      <SandalRoseBackdrop />
      {/* Header */}
      <header className="no-print relative z-10 flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#C7C2B8]">
        <Link to="/" className="inline-flex items-center gap-2 text-[#141413] hover:opacity-80">
          <StarMark size={22} />
          <span className="font-display text-[26px] leading-8 font-bold">FILMBOOTH</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#EAE5DC] border border-[#C7C2B8] font-mono text-[11px] uppercase text-[#141413]">
            <span>4 POSES · SAME PLACE</span>
          </span>
          <button
            type="button"
            onClick={() => navigate('/booth')}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] text-xs font-medium hover:bg-[#EAE5DC]"
          >
            <Camera className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
            <span>New booth</span>
          </button>
        </div>
      </header>

      {/* Main Two-Column Showcase */}
      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start flex-1 bg-[#FFE9A8]/85 rounded-lg p-3 -m-3">
        {/* Left: Completed Square Split Strip */}
        <section className="lg:col-span-6 flex justify-center">
          <div
            style={getPaperBackgroundStyle(paper)}
            className="paper-elevation w-full max-w-[440px] aspect-square p-4 sm:p-5 border border-[#C7C2B8] flex flex-col justify-between gap-2.5 transition-colors duration-250"
          >
            <div className="grid grid-cols-2 grid-rows-2 gap-2 flex-1 min-h-0">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="relative grid grid-cols-2 bg-[#141413] h-full min-h-0 border border-[#FFFFFF]"
                >
                  <div className="border-r border-[#FFFFFF] overflow-hidden">
                    {session.framesA[idx] && (
                      <img
                        src={session.framesA[idx]}
                        alt={`Pose ${idx + 1} left half`}
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="overflow-hidden flex items-center justify-center">
                    {session.framesB[idx] ? (
                      <img
                        src={session.framesB[idx]}
                        alt={`Pose ${idx + 1} right half`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-mono text-[11px] text-[#FFFFFF]/70">person 2</span>
                    )}
                  </div>
                  {idx === 0 && (
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                      <DashedHeart width={26} height={22} />
                    </div>
                  )}
                </div>
              ))}
            </div>

            {/* Strip Footer Stamp */}
            <div
              className={`shrink-0 px-4 py-2 border flex flex-col gap-0.5 ${
                darkPaper
                  ? 'bg-[#1E1B18] border-[#4A4641] text-[#EFECE6]'
                  : 'bg-[#FFFFFF] border-[#C7C2B8] text-[#141413]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-[22px] leading-7 font-bold">Filmbooth</span>
                <span className="font-mono text-[11px] uppercase opacity-80">35MM FILM</span>
              </div>
              <span className="font-mono text-[10px] opacity-65 tabular-nums">
                {formatStripTimestamp(session.completedAt ?? session.createdAt)}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Collage Background Switcher & Export Card */}
        <section className="no-print lg:col-span-6 flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[32px] leading-[38px] lg:text-[44px] lg:leading-[50px] font-bold text-[#141413] text-balance">
              Your Photo Strip is Ready
            </h1>
            <p className="text-sm leading-[21px] text-[#4A4641] max-w-prose text-pretty">
              Both halves captured together to {song.title} in natural color. Pick a vintage collage
              paper background for your keepsake strip.
            </p>
          </div>

          {/* Selectable Vintage Collage Paper Backgrounds */}
          <div className="flex flex-col gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#4A4641]">
              Strip background
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {PAPERS.map((p) => {
                const active = p.id === paper;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handlePaperChange(p.id)}
                    className={`bg-[#FFFFFF] p-2 rounded-md flex flex-col gap-1.5 text-left transition-colors duration-150 ${
                      active
                        ? 'border-2 border-[#141413]'
                        : 'border border-[#C7C2B8] hover:border-[#141413]'
                    }`}
                  >
                    <div
                      style={getPaperBackgroundStyle(p.id)}
                      className="w-full h-24 rounded-sm border border-[#C7C2B8]"
                    />
                    <span className="text-xs font-medium text-[#141413]">{p.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Keepsake Download & Print Card */}
          <article className="bg-[#F7F4EE] p-6 rounded-md border border-[#C7C2B8] flex flex-col gap-4">
            <header>
              <h2 className="text-xl font-semibold text-[#141413]">Save your keepsake strip</h2>
              <p className="text-sm text-[#4A4641]">
                Download your finished strip as a high-resolution JPG, print or save as PDF, or
                take another round together.
              </p>
            </header>

            <footer className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={exporting}
                onClick={handleExportJpg}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#141413] text-[#FFFFFF] text-sm font-semibold tracking-[0.5px] uppercase transition-transform duration-100 hover:opacity-90 active:scale-95 disabled:opacity-50"
              >
                <Download className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>{exporting ? 'Exporting...' : 'Download JPG'}</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] text-sm font-semibold transition-colors duration-150 hover:bg-[#EAE5DC] active:scale-95"
              >
                <Printer className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Print / PDF</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/booth')}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] text-sm font-semibold transition-colors duration-150 hover:bg-[#EAE5DC]"
              >
                <RotateCcw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Retake strip</span>
              </button>
            </footer>
          </article>
        </section>
      </main>
    </div>
  );
}

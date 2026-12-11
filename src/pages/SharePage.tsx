import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Camera, Check, Download, Link2, Printer, RotateCcw } from 'lucide-react';
import { PAPERS, SONGS, type PaperId, type StripSession } from '../../shared/types';
import { exportStripAsJpg } from '../lib/camera';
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
    id: 'sf-tyo-492',
    cityA: 'San Francisco',
    cityB: 'Tokyo',
    songId: 'la-vie-en-rose',
    paper: 'roses',
    filterA: 'bw-classic',
    filterB: 'bw-classic',
    framesA: [0, 1, 2, 3].map((i) => generateSampleHalfFrame(i, 'left')),
    framesB: [0, 1, 2, 3].map((i) => generateSampleHalfFrame(i, 'right')),
    status: 'completed',
    createdAt: new Date().toISOString(),
    completedAt: new Date().toISOString(),
  };
}

export function SharePage({ isSample = false }: { isSample?: boolean }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const sampleSession = useMemo(() => (isSample ? buildSampleSession() : null), [isSample]);
  const [session, setSession] = useState<StripSession | null>(sampleSession);
  const [paper, setPaper] = useState<PaperId>(sampleSession?.paper ?? 'roses');
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    if (isSample || !id) return;
    let cancelled = false;
    fetch(`/api/sessions/${encodeURIComponent(id)}`)
      .then(async (res) => {
        if (!res.ok) throw new Error('Strip session not found.');
        return (await res.json()) as StripSession;
      })
      .then((data) => {
        if (cancelled) return;
        setSession(data);
        setPaper(data.paper);
      })
      .catch((err: Error) => {
        if (!cancelled) setError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, isSample]);

  if (error) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 gap-4 text-center">
        <h1 className="font-display text-4xl font-bold text-[#141413]">Strip not found</h1>
        <p className="text-sm text-[#4A4641]">{error}</p>
        <Link
          to="/"
          className="px-6 py-2.5 rounded-full bg-[#141413] text-[#FFFFFF] text-sm font-semibold"
        >
          Back to Filmbooth
        </Link>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center text-sm text-[#4A4641]">
        Developing strip...
      </div>
    );
  }

  const song = SONGS.find((s) => s.id === session.songId) ?? SONGS[0];
  const isWaiting = session.status === 'waiting_for_friend';
  const sharePath = isWaiting ? `/join/${session.id}` : `/strip/${session.id}`;
  const shareUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${sharePath}` : sharePath;
  const darkPaper = isDarkPaper(paper);

  const handlePaperChange = async (nextPaper: PaperId) => {
    setPaper(nextPaper);
    if (!isSample) {
      await fetch(`/api/sessions/${encodeURIComponent(session.id)}/paper`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paper: nextPaper }),
      }).catch(() => {});
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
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
            <span>
              {session.cityA} × {session.cityB ?? 'WAITING'}
            </span>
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
        {/* Left: Completed (or Pending) B&W Split Strip */}
        <section className="lg:col-span-6 flex justify-center">
          <div
            style={getPaperBackgroundStyle(paper)}
            className="paper-elevation w-80 sm:w-96 p-6 border border-[#C7C2B8] flex flex-col gap-2 transition-colors duration-250"
          >
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="relative grid grid-cols-2 bg-[#141413] aspect-[4/3] border border-[#FFFFFF]"
              >
                <div className="border-r border-[#FFFFFF] overflow-hidden">
                  {session.framesA[idx] && (
                    <img
                      src={session.framesA[idx]}
                      alt={`Pose ${idx + 1} left half`}
                      className="w-full h-full object-cover bw-classic"
                    />
                  )}
                </div>
                <div className="overflow-hidden flex items-center justify-center">
                  {session.framesB[idx] ? (
                    <img
                      src={session.framesB[idx]}
                      alt={`Pose ${idx + 1} right half`}
                      className="w-full h-full object-cover bw-classic"
                    />
                  ) : (
                    <span className="font-mono text-[11px] text-[#FFFFFF]/70">their half</span>
                  )}
                </div>
                {idx === 0 && (
                  <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                    <DashedHeart width={30} height={26} />
                  </div>
                )}
              </div>
            ))}

            {/* Strip Footer Stamp */}
            <div
              className={`px-4 py-2.5 border flex flex-col gap-1 ${
                darkPaper
                  ? 'bg-[#1E1B18] border-[#4A4641] text-[#EFECE6]'
                  : 'bg-[#FFFFFF] border-[#C7C2B8] text-[#141413]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-[24px] leading-8 font-bold">Filmbooth</span>
                <span className="font-mono text-[11px] uppercase opacity-80">
                  {session.cityA.slice(0, 8)} × {(session.cityB ?? 'WAIT').slice(0, 8)} · B&amp;W 35MM
                </span>
              </div>
              <span className="font-mono text-[10px] opacity-65 tabular-nums">
                {formatStripTimestamp(session.completedAt ?? session.createdAt)}
              </span>
            </div>
          </div>
        </section>

        {/* Right: Collage Background Switcher & Share Card */}
        <section className="no-print lg:col-span-6 flex flex-col gap-8">
          <div className="flex flex-col gap-2">
            <h1 className="font-display text-[32px] leading-[38px] lg:text-[44px] lg:leading-[50px] font-bold text-[#141413] text-balance">
              {isWaiting
                ? 'Your Half is Ready to Send'
                : 'Your 2-City Strip is Developed'}
            </h1>
            <p className="text-sm leading-[21px] text-[#4A4641] max-w-prose text-pretty">
              {isWaiting
                ? `Send the invite link below so your friend can record their half to ${song.title}.`
                : `Both halves synced to ${song.title} and developed in silver-gelatin black-and-white. Pick a vintage collage paper background for your keepsake strip.`}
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

          {/* Share & Keepsake Action Card */}
          <article className="bg-[#F7F4EE] p-6 rounded-md border border-[#C7C2B8] flex flex-col gap-4">
            <header>
              <h2 className="text-xl font-semibold text-[#141413]">
                {isWaiting ? 'Invite your friend' : 'Share this strip'}
              </h2>
              <p className="text-sm text-[#4A4641]">
                {isWaiting
                  ? 'Anyone with this link can add the matching right half.'
                  : 'Send the keepsake link or save your monochrome strip.'}
              </p>
            </header>

            <div>
              <p className="font-mono text-[13px] text-[#141413] bg-[#FFFFFF] px-4 py-2 rounded-sm border border-[#C7C2B8] break-all">
                {shareUrl}
              </p>
            </div>

            <footer className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#141413] text-[#FFFFFF] text-sm font-semibold tracking-[0.5px] uppercase transition-transform duration-100 hover:opacity-90 active:scale-95"
              >
                {copied ? (
                  <Check className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                ) : (
                  <Link2 className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                )}
                <span>{copied ? 'Copied' : isWaiting ? 'Copy invite link' : 'Copy link'}</span>
              </button>

              {isWaiting && (
                <button
                  type="button"
                  onClick={() => navigate(`/join/${session.id}`)}
                  className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#8A1B1E] text-[#FFFFFF] text-sm font-semibold tracking-[0.5px] hover:opacity-90 active:scale-95"
                >
                  <span>Open friend booth</span>
                </button>
              )}

              <button
                type="button"
                disabled={exporting}
                onClick={handleExportJpg}
                className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] text-sm font-semibold transition-colors duration-150 hover:bg-[#EAE5DC] active:scale-95"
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

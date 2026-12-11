import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Contrast, Heart } from 'lucide-react';
import { PAPERS, type PaperId } from '../../shared/types';
import {
  SAMPLE_LEFT_FRAMES,
  SAMPLE_RIGHT_FRAMES,
  formatStripTimestamp,
  getPaperBackgroundStyle,
  isDarkPaper,
} from '../lib/textures';
import { DashedHeart, StarMark } from '../components/BrandMarks';
import { OpeningSplash } from '../components/OpeningSplash';
import { SandalRoseBackdrop } from '../components/SandalRoseBackdrop';

export function LandingPage() {
  const navigate = useNavigate();
  const [selectedPaper, setSelectedPaper] = useState<PaperId>('classic');
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('filmbooth_seen_intro') !== '1';
  });
  const darkPaper = isDarkPaper(selectedPaper);

  const handleSplashDone = () => {
    sessionStorage.setItem('filmbooth_seen_intro', '1');
    setShowSplash(false);
    window.dispatchEvent(new Event('filmbooth:welcome-done'));
  };

  return (
    <div className="relative min-h-screen flex flex-col justify-start gap-6 px-6 lg:px-12 pt-6 pb-28 max-w-6xl mx-auto">
      <SandalRoseBackdrop />
      {showSplash && <OpeningSplash onDone={handleSplashDone} />}
      {/* Top utility bar */}
      <header className="relative z-10 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium tracking-[0.5px] text-[#2D2A26]">
            FILMBOOTH
          </span>
          <span className="font-mono text-[11px] tracking-[0.5px] text-[#2D2A26]">
            · B&amp;W FILM BOOTH
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#FAF7F2] border border-[#C7C2B8] font-mono text-[11px] tracking-[0.5px] text-[#141413]">
            <Contrast className="w-4 h-4 text-[#2D2A26]" strokeWidth={1.5} aria-hidden="true" />
            <span>MONOCHROME ONLY</span>
          </span>
        </div>
      </header>

      {/* Main editorial split */}
      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-2 pb-4">
        {/* Left: Brand & Editorial Statement */}
        <section className="lg:col-span-5 flex flex-col items-start gap-5 bg-[#FFE9A8]/90 rounded-lg p-4 -m-4 lg:p-5 lg:-m-5">
          <div className="flex flex-col items-start gap-3">
            <span className="font-display text-[26px] leading-8 font-bold text-[#2D2A26]">
              FILMBOOTH
            </span>

            <StarMark size={32} />

            <h1 className="font-display text-[40px] leading-[46px] lg:text-[64px] lg:leading-[68px] font-bold text-[#141413] text-balance">
              4 Poses
              <br />
              1 Song
              <br />2 Cities
            </h1>

            <p className="text-sm leading-[22px] text-[#2D2A26] max-w-prose text-pretty">
              Take your half of every photo to the song, then send the link. Your friend finishes
              each pose on the same beat, from wherever they are. Every frame develops strictly in
              black-and-white film.
            </p>
          </div>

          {/* Primary CTA */}
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => navigate(`/booth?paper=${selectedPaper}`)}
              className="inline-flex items-center justify-center gap-2 px-8 py-2.5 rounded-full bg-[#141413] text-[#FFFFFF] text-sm font-semibold tracking-[0.5px] uppercase transition-transform duration-100 ease-out hover:opacity-90 active:scale-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141413]"
            >
              <span>START</span>
              <Heart className="w-4 h-4 fill-current" strokeWidth={1.5} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/sample')}
              className="inline-flex items-center justify-center gap-1.5 px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] text-sm font-semibold tracking-[0.5px] transition-colors duration-150 ease-out hover:bg-[#EAE5DC]"
            >
              <span>View sample strip</span>
            </button>
          </div>

          {/* Strip Paper Background Preview Selector */}
          <div className="w-full pt-4 border-t border-[#C7C2B8] flex flex-col gap-2">
            <span className="font-mono text-[11px] tracking-[0.5px] text-[#2D2A26]">
              Strip paper preview
            </span>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Choose photo strip paper">
              {PAPERS.map((paper) => {
                const active = selectedPaper === paper.id;
                return (
                  <button
                    key={paper.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSelectedPaper(paper.id)}
                    className={
                      active
                        ? 'inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#141413] text-[#FFFFFF] border border-[#141413] text-xs font-medium tracking-[0.5px] transition-colors duration-150 ease-out'
                        : 'inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#FFFFFF] text-[#141413] border border-[#C7C2B8] text-xs font-medium tracking-[0.5px] transition-colors duration-150 ease-out hover:bg-[#EAE5DC]'
                    }
                  >
                    <span>{paper.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right: Torn-edge 4-Pose Split Strip Preview */}
        <section className="lg:col-span-7 flex justify-center">
          <div
            style={getPaperBackgroundStyle(selectedPaper)}
            className="paper-elevation relative w-80 p-4 border border-[#C7C2B8] transition-colors duration-250"
          >
            <div className="flex flex-col gap-2">
              {/* Frame 1 with center dashed heart */}
              <div className="relative grid grid-cols-2 bg-[#141413] aspect-[4/3] border border-[#C7C2B8]">
                <div className="relative border-r border-[#C7C2B8]/50 overflow-hidden">
                  <img
                    src={SAMPLE_LEFT_FRAMES[0]}
                    alt="Sample pose 1 left half"
                    className="w-full h-full object-cover bw-classic opacity-80"
                  />
                  <div className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 bg-[#141413]/80">
                    <span className="font-mono text-[11px] text-[#FFFFFF]">your half</span>
                  </div>
                </div>
                <div className="relative overflow-hidden">
                  <img
                    src={SAMPLE_RIGHT_FRAMES[0]}
                    alt="Sample pose 1 right half"
                    className="w-full h-full object-cover bw-classic opacity-80"
                  />
                  <div className="absolute inset-1.5 border border-dashed border-[#FFFFFF]/70 flex items-end justify-center pb-1.5 bg-[#141413]/35">
                    <span className="text-xs font-medium text-[#FFFFFF]">their half</span>
                  </div>
                </div>
                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                  <DashedHeart width={38} height={34} />
                </div>
              </div>

              {/* Frames 2-4 */}
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-2 bg-[#141413] aspect-[4/3] border border-[#C7C2B8]"
                >
                  <div className="relative border-r border-[#C7C2B8]/50 overflow-hidden">
                    <img
                      src={SAMPLE_LEFT_FRAMES[idx]}
                      alt={`Sample pose ${idx + 1} left half`}
                      className="w-full h-full object-cover bw-classic opacity-85"
                    />
                    <span className="absolute bottom-1 left-1.5 font-mono text-[10px] text-[#FFFFFF]/80 tabular-nums">
                      0{idx + 1}
                    </span>
                  </div>
                  <div className="relative overflow-hidden">
                    <img
                      src={SAMPLE_RIGHT_FRAMES[idx]}
                      alt={`Sample pose ${idx + 1} right half`}
                      className="w-full h-full object-cover bw-classic opacity-85"
                    />
                  </div>
                </div>
              ))}
            </div>

            <div
              className={`mt-2 px-3 py-2 border flex flex-col gap-0.5 ${
                darkPaper
                  ? 'bg-[#1E1B18] border-[#4A4641] text-[#EFECE6]'
                  : 'bg-[#FFFFFF] border-[#C7C2B8] text-[#141413]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold">Filmbooth</span>
                <span className="font-mono text-[11px] opacity-75">B&amp;W 35MM</span>
              </div>
              <span className="font-mono text-[10px] opacity-65 tabular-nums">
                {formatStripTimestamp()}
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="relative z-10 flex items-center justify-between px-3 py-2 rounded-md bg-[#FFE9A8]/90 border-t border-[#C7C2B8]">
        <span className="font-mono text-[11px] tracking-[0.5px] text-[#2D2A26]">
          4 SPLIT FRAMES · SILVER GELATIN B&amp;W
        </span>
        <span className="font-mono text-[11px] tracking-[0.5px] text-[#2D2A26]">
          NO COLOR FILTERS
        </span>
      </footer>
    </div>
  );
}

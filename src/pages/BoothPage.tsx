import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  Music,
  RefreshCw,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  PAPERS,
  SONGS,
  type PaperId,
  type SongId,
  type StripSession,
} from '../../shared/types';
import { captureCameraFrame } from '../lib/camera';
import { playShutterSound, playTickSound, startSongBeat } from '../lib/audio';
import { generateLocalSessionId, saveLocalSession } from '../lib/session';
import { formatStripTimestamp, getPaperBackgroundStyle, isDarkPaper } from '../lib/textures';
import { DashedHeart } from '../components/BrandMarks';
import { SandalRoseBackdrop } from '../components/SandalRoseBackdrop';

type BoothSide = 'left' | 'right';

export function BoothPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const initialPaper = (searchParams.get('paper') as PaperId) || 'classic';

  const [songId, setSongId] = useState<SongId>('la-vie-en-rose');
  const [paper, setPaper] = useState<PaperId>(
    PAPERS.some((p) => p.id === initialPaper) ? initialPaper : 'classic'
  );

  const [framesA, setFramesA] = useState<(string | null)[]>([null, null, null, null]);
  const [framesB, setFramesB] = useState<(string | null)[]>([null, null, null, null]);
  const [activeSide, setActiveSide] = useState<BoothSide>('left');
  const [activePose, setActivePose] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [beatPlaying, setBeatPlaying] = useState(false);

  const [cameraMode, setCameraMode] = useState<'webcam' | 'studio'>('webcam');
  const streamRef = useRef<MediaStream | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const simCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stopBeatRef = useRef<(() => void) | null>(null);

  const currentSong = SONGS.find((s) => s.id === songId) ?? SONGS[0];
  const capturedCountA = framesA.filter((f) => f !== null).length;
  const capturedCountB = framesB.filter((f) => f !== null).length;
  const allCaptured = capturedCountA === 4 && capturedCountB === 4;

  // Initialize webcam or fallback to Studio Simulator Canvas
  useEffect(() => {
    let active = true;

    async function initCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (active) setCameraMode('studio');
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setCameraMode('webcam');
      } catch {
        if (active) setCameraMode('studio');
      }
    }

    initCamera();
    return () => {
      active = false;
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
    };
  }, []);

  // Re-attach existing MediaStream whenever switching between Left & Right viewfinder halves
  useEffect(() => {
    if (cameraMode !== 'webcam') return;
    const video = videoRef.current;
    const stream = streamRef.current;
    if (video && stream) {
      if (video.srcObject !== stream) {
        video.srcObject = stream;
      }
      void video.play().catch(() => {});
    }
  }, [activeSide, cameraMode]);

  // Animate Studio Simulator Canvas when no webcam is attached
  useEffect(() => {
    if (cameraMode !== 'studio') return;
    let rafId = 0;
    const start = performance.now();

    const drawFrame = (now: number) => {
      const canvas = simCanvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const t = (now - start) / 1000;
      const w = canvas.width;
      const h = canvas.height;

      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#5A4A42');
      bg.addColorStop(1, '#2D2420');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const swayX = Math.sin(t * 1.1) * 8;
      const swayY = Math.cos(t * 0.8) * 5;

      // Warm key light
      const light = ctx.createRadialGradient(
        w * 0.45 + swayX,
        h * 0.35 + swayY,
        15,
        w * 0.5,
        h * 0.4,
        220
      );
      light.addColorStop(0, 'rgba(255, 226, 194, 0.42)');
      light.addColorStop(1, 'rgba(40, 26, 20, 0.45)');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, h);

      // Subject silhouette in warm natural tones
      ctx.save();
      ctx.translate(w / 2 + swayX, h * 0.4 + swayY);
      ctx.fillStyle = activeSide === 'left' ? '#7A2E2E' : '#2E4F7A';
      ctx.beginPath();
      ctx.ellipse(0, 175, 125, 140, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#E8BE9E';
      ctx.fillRect(-18, 44, 36, 52);
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 66, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#2B1F1B';
      ctx.beginPath();
      ctx.ellipse(-4, -22, 56, 44, 0, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [cameraMode, activeSide]);

  // Cleanup song beat on unmount
  useEffect(() => {
    return () => {
      if (stopBeatRef.current) stopBeatRef.current();
    };
  }, []);

  const toggleBeat = () => {
    if (beatPlaying) {
      if (stopBeatRef.current) stopBeatRef.current();
      stopBeatRef.current = null;
      setBeatPlaying(false);
    } else {
      stopBeatRef.current = startSongBeat(currentSong);
      setBeatPlaying(true);
    }
  };

  const switchSide = (nextSide: BoothSide) => {
    if (countdown !== null) return;
    setActiveSide(nextSide);
    const arr = nextSide === 'left' ? framesA : framesB;
    if (arr[activePose] !== null) {
      const nextEmpty = arr.findIndex((f) => f === null);
      if (nextEmpty !== -1) {
        setActivePose(nextEmpty);
      }
    }
  };

  const snapNow = (poseIndex: number, side: BoothSide) => {
    const source = cameraMode === 'webcam' ? videoRef.current : simCanvasRef.current;
    if (!source) return;

    playShutterSound();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 140);

    const dataUrl = captureCameraFrame(source, 'natural', cameraMode === 'webcam');
    if (!dataUrl) return;

    const nextA = [...framesA];
    const nextB = [...framesB];
    if (side === 'left') {
      nextA[poseIndex] = dataUrl;
      setFramesA(nextA);
    } else {
      nextB[poseIndex] = dataUrl;
      setFramesB(nextB);
    }

    const currentArr = side === 'left' ? nextA : nextB;
    const otherArr = side === 'left' ? nextB : nextA;
    const otherSide: BoothSide = side === 'left' ? 'right' : 'left';

    const nextEmptyAfter = currentArr.findIndex((f, idx) => idx > poseIndex && f === null);
    const anyEmptyCurrent = currentArr.findIndex((f) => f === null);
    const firstEmptyOther = otherArr.findIndex((f) => f === null);

    if (nextEmptyAfter !== -1) {
      setActivePose(nextEmptyAfter);
    } else if (anyEmptyCurrent !== -1) {
      setActivePose(anyEmptyCurrent);
    } else if (firstEmptyOther !== -1) {
      // One person finished all 4 poses — hand over to the other half in the same booth
      setActiveSide(otherSide);
      setActivePose(firstEmptyOther);
    }
  };

  const handleTimedSnap = () => {
    if (countdown !== null) return;
    const targetPose = activePose;
    const targetSide = activeSide;
    let remaining = 3;
    setCountdown(remaining);
    playTickSound();

    const interval = window.setInterval(() => {
      remaining -= 1;
      if (remaining > 0) {
        setCountdown(remaining);
        playTickSound();
      } else {
        window.clearInterval(interval);
        setCountdown(null);
        snapNow(targetPose, targetSide);
      }
    }, 650);
  };

  const handleRetake = () => {
    if (countdown !== null) return;
    const currentArr = activeSide === 'left' ? framesA : framesB;
    const targetPose = currentArr[activePose] ? activePose : Math.max(0, activePose - 1);
    if (activeSide === 'left') {
      setFramesA((prev) => prev.map((f, idx) => (idx === targetPose ? null : f)));
    } else {
      setFramesB((prev) => prev.map((f, idx) => (idx === targetPose ? null : f)));
    }
    setActivePose(targetPose);
  };

  const handleDevelopStrip = () => {
    if (!allCaptured) return;
    const id = generateLocalSessionId();
    const nowIso = new Date().toISOString();
    const session: StripSession = {
      id,
      songId,
      paper,
      filterA: 'natural',
      filterB: 'natural',
      framesA: framesA as string[],
      framesB: framesB as string[],
      status: 'completed',
      createdAt: nowIso,
      completedAt: nowIso,
    };
    saveLocalSession(session);
    navigate(`/strip/${id}`, { state: { session } });
  };

  const renderLiveCamera = () => (
    <>
      {cameraMode === 'webcam' ? (
        <video
          ref={videoRef}
          playsInline
          muted
          className="w-full h-full object-cover -scale-x-100 transition-opacity duration-100"
        />
      ) : (
        <canvas
          ref={simCanvasRef}
          width={360}
          height={480}
          className="w-full h-full object-cover transition-opacity duration-100"
        />
      )}
      <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141413] text-[#FFFFFF] font-mono text-[11px]">
        {cameraMode === 'webcam' ? 'LIVE' : 'STUDIO'}
      </div>
      <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-sm bg-[#141413] text-[#FFFFFF] font-mono text-[11px] tabular-nums">
        ISO 400 · 35MM
      </div>
    </>
  );

  return (
    <div className="relative min-h-screen flex flex-col justify-between px-6 lg:px-12 py-6 max-w-6xl mx-auto gap-6">
      <SandalRoseBackdrop />
      {/* Booth Header */}
      <header className="relative z-10 flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#C7C2B8]">
        <Link to="/" className="inline-flex items-center gap-2 text-[#141413] hover:opacity-80">
          <ArrowLeft className="w-5 h-5" strokeWidth={1.5} aria-hidden="true" />
          <span className="font-display text-[26px] leading-8 font-bold">FILMBOOTH</span>
        </Link>

        {/* Active Song Beat Pill */}
        <button
          type="button"
          onClick={toggleBeat}
          className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#F7F4EE] border border-[#C7C2B8] text-[#141413] text-xs font-medium tracking-[0.5px] transition-colors duration-150 hover:bg-[#EAE5DC]"
        >
          <Music className="w-4 h-4 text-[#4A4641]" strokeWidth={1.5} aria-hidden="true" />
          <span>
            {currentSong.title} · {currentSong.beatLabel}
          </span>
          {beatPlaying ? (
            <Volume2 className="w-3.5 h-3.5 text-[#8A1B1E]" strokeWidth={1.5} aria-hidden="true" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-[#625E58]" strokeWidth={1.5} aria-hidden="true" />
          )}
        </button>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-4 py-1 rounded-full bg-[#EAE5DC] border border-[#C7C2B8] text-[#141413] font-mono text-[11px] tracking-[0.5px]">
            <Camera className="w-4 h-4 text-[#4A4641]" strokeWidth={1.5} aria-hidden="true" />
            <span>LIVE CAMERA</span>
          </span>
        </div>
      </header>

      {/* Studio Workspace */}
      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start flex-1 bg-[#FFE9A8]/85 rounded-lg p-3 -m-3">
        {/* Left: Live Camera Viewfinder & Controls */}
        <section className="lg:col-span-8 flex flex-col gap-5">
          {/* Person Turn Switcher & Song Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F4EE] p-3 rounded-md border border-[#C7C2B8]">
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Select who is posing">
              <button
                type="button"
                onClick={() => switchSide('left')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium tracking-[0.3px] transition-colors ${
                  activeSide === 'left'
                    ? 'bg-[#141413] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#141413] border border-[#C7C2B8] hover:bg-[#EAE5DC]'
                }`}
              >
                <span>Person 1 · Left ({capturedCountA}/4)</span>
              </button>
              <button
                type="button"
                onClick={() => switchSide('right')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium tracking-[0.3px] transition-colors ${
                  activeSide === 'right'
                    ? 'bg-[#141413] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#141413] border border-[#C7C2B8] hover:bg-[#EAE5DC]'
                }`}
              >
                <span>Person 2 · Right ({capturedCountB}/4)</span>
              </button>
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-[#4A4641]">
              <span>Song</span>
              <select
                value={songId}
                onChange={(e) => setSongId(e.target.value as SongId)}
                className="px-3 py-1 rounded-sm bg-[#FFFFFF] border border-[#C7C2B8] text-sm text-[#141413] focus:outline-2 focus:outline-[#141413]"
              >
                {SONGS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.title}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Viewfinder Status Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8A1B1E] inline-block" aria-hidden="true" />
              <span className="font-display text-[26px] leading-8 font-bold text-[#141413] tabular-nums">
                Pose 0{activePose + 1} of 04 · {activeSide === 'left' ? 'Person 1' : 'Person 2'}
              </span>
            </div>
            <span className="font-mono text-[13px] text-[#4A4641] tabular-nums uppercase">
              SAME PLACE · 0:0{countdown ?? 3}
            </span>
          </div>

          {/* Split Viewfinder Frame */}
          <div className="paper-elevation relative bg-[#FFFFFF] p-4 rounded-sm border border-[#C7C2B8]">
            <div className="grid grid-cols-2 bg-[#141413] aspect-[4/3] overflow-hidden border border-[#C7C2B8] relative">
              {/* Left Half: Live when shooting left, or Person 1 captured frame / switch button */}
              {activeSide === 'left' ? (
                <div className="relative overflow-hidden border-r border-[#C7C2B8]/50">
                  {renderLiveCamera()}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => switchSide('left')}
                  className="relative overflow-hidden border-r border-[#C7C2B8]/50 bg-[#1C1C1A] text-left group"
                >
                  {framesA[activePose] ? (
                    <>
                      <img
                        src={framesA[activePose]!}
                        alt={`Person 1 Pose ${activePose + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 left-2 px-2 py-0.5 rounded-sm bg-[#141413]/85 text-[#FFFFFF] font-mono text-[11px] uppercase">
                        PERSON 1
                      </span>
                    </>
                  ) : (
                    <div className="w-full h-full p-5 flex items-center justify-center">
                      <div className="w-full h-full border border-dashed border-[#C7C2B8]/60 flex flex-col items-center justify-center gap-2 p-4 text-center text-[#FFFFFF] group-hover:border-[#FFFFFF]">
                        <Users className="w-7 h-7 opacity-75" strokeWidth={1.5} aria-hidden="true" />
                        <span className="text-sm font-semibold">Person 1 · Left</span>
                        <span className="font-mono text-[11px] text-[#E5E2E0]">
                          Tap to shoot this half
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              )}

              {/* Right Half: Live when shooting right, or Person 2 captured frame / switch button */}
              {activeSide === 'right' ? (
                <div className="relative overflow-hidden">{renderLiveCamera()}</div>
              ) : (
                <button
                  type="button"
                  onClick={() => switchSide('right')}
                  className="relative overflow-hidden bg-[#1C1C1A] text-left group"
                >
                  {framesB[activePose] ? (
                    <>
                      <img
                        src={framesB[activePose]!}
                        alt={`Person 2 Pose ${activePose + 1}`}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-sm bg-[#141413]/85 text-[#FFFFFF] font-mono text-[11px] uppercase">
                        PERSON 2
                      </span>
                    </>
                  ) : (
                    <div className="w-full h-full p-5 flex items-center justify-center">
                      <div className="w-full h-full border border-dashed border-[#C7C2B8]/60 flex flex-col items-center justify-center gap-2 p-4 text-center text-[#FFFFFF] group-hover:border-[#FFFFFF]">
                        <Users className="w-7 h-7 opacity-75" strokeWidth={1.5} aria-hidden="true" />
                        <span className="text-sm font-semibold">Person 2 · Right</span>
                        <span className="font-mono text-[11px] text-[#E5E2E0]">
                          Tap to shoot this half
                        </span>
                      </div>
                    </div>
                  )}
                </button>
              )}

              {/* Countdown Badge */}
              {countdown !== null && (
                <div className="absolute top-3 right-3 w-11 h-11 rounded-full bg-[#FFFFFF] text-[#141413] border border-[#C7C2B8] flex items-center justify-center font-display text-[26px] font-bold tabular-nums">
                  {countdown}
                </div>
              )}

              {/* Shutter Flash */}
              {flash && (
                <div className="absolute inset-0 bg-[#FFFFFF] pointer-events-none transition-opacity duration-100" />
              )}
            </div>
          </div>

          {/* Shutter Action Row */}
          <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] text-sm font-semibold tracking-[0.5px] transition-colors duration-150 hover:bg-[#EAE5DC]"
            >
              <RefreshCw className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
              <span>Retake Pose {activePose + 1}</span>
            </button>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={countdown !== null}
                onClick={handleTimedSnap}
                className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-[#141413] text-[#FFFFFF] text-sm font-semibold tracking-[0.5px] uppercase transition-transform duration-100 ease-out hover:opacity-90 active:scale-95 disabled:opacity-50"
              >
                <Camera className="w-4 h-4" strokeWidth={1.5} aria-hidden="true" />
                <span>
                  {countdown !== null
                    ? `Snapping in ${countdown}`
                    : `Snap Pose ${activePose + 1}`}
                </span>
              </button>

              {allCaptured && (
                <button
                  type="button"
                  onClick={handleDevelopStrip}
                  className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-[#8A1B1E] text-[#FFFFFF] text-sm font-semibold tracking-[0.5px] uppercase transition-transform duration-100 ease-out hover:opacity-90 active:scale-95"
                >
                  <span>Develop Photo Strip</span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Live Strip Progress & Collage Paper Selector */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          {/* Strip Paper Selector */}
          <div className="bg-[#F7F4EE] p-4 rounded-md border border-[#C7C2B8] flex flex-col gap-2">
            <span className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#4A4641]">
              Strip background paper
            </span>
            <div className="grid grid-cols-4 gap-2">
              {PAPERS.map((p) => {
                const active = p.id === paper;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaper(p.id)}
                    className={`flex flex-col items-center gap-1 p-1 rounded-sm bg-[#FFFFFF] ${
                      active
                        ? 'border-2 border-[#141413]'
                        : 'border border-[#C7C2B8] hover:border-[#141413]'
                    }`}
                  >
                    <div
                      style={getPaperBackgroundStyle(p.id)}
                      className="w-full h-12 border border-[#C7C2B8]"
                    />
                    <span className="text-[11px] font-medium text-[#141413]">{p.shortName}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live 4-Pose Strip Preview */}
          <div
            style={getPaperBackgroundStyle(paper)}
            className="paper-elevation p-4 border border-[#C7C2B8] flex flex-col gap-2"
          >
            {[0, 1, 2, 3].map((idx) => {
              const isCurrentPose = idx === activePose;
              const leftSrc = framesA[idx];
              const rightSrc = framesB[idx];

              return (
                <div
                  key={idx}
                  className={`relative grid grid-cols-2 bg-[#141413] aspect-[4/3] ${
                    isCurrentPose ? 'border-2 border-[#8A1B1E]' : 'border border-[#C7C2B8]'
                  }`}
                >
                  <button
                    type="button"
                    disabled={countdown !== null}
                    onClick={() => {
                      setActivePose(idx);
                      setActiveSide('left');
                    }}
                    className={`border-r border-[#C7C2B8]/50 overflow-hidden flex items-center justify-center text-left disabled:cursor-not-allowed ${
                      isCurrentPose && activeSide === 'left' ? 'ring-2 ring-inset ring-[#8A1B1E]' : ''
                    }`}
                  >
                    {leftSrc ? (
                      <img
                        src={leftSrc}
                        alt={`Pose ${idx + 1} left half`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-mono text-[11px] text-[#FFFFFF]/80 tabular-nums">
                        {isCurrentPose && activeSide === 'left' ? `0${idx + 1} · LIVE` : `0${idx + 1}`}
                      </span>
                    )}
                  </button>

                  <button
                    type="button"
                    disabled={countdown !== null}
                    onClick={() => {
                      setActivePose(idx);
                      setActiveSide('right');
                    }}
                    className={`overflow-hidden flex items-center justify-center text-left disabled:cursor-not-allowed ${
                      isCurrentPose && activeSide === 'right' ? 'ring-2 ring-inset ring-[#8A1B1E]' : ''
                    }`}
                  >
                    {rightSrc ? (
                      <img
                        src={rightSrc}
                        alt={`Pose ${idx + 1} right half`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-mono text-[10px] text-[#FFFFFF]/55">
                        {isCurrentPose && activeSide === 'right' ? 'LIVE' : 'person 2'}
                      </span>
                    )}
                  </button>

                  {idx === 0 && (
                    <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                      <DashedHeart width={26} height={24} />
                    </div>
                  )}
                </div>
              );
            })}

            <div
              className={`px-3 py-2 border flex flex-col gap-0.5 ${
                isDarkPaper(paper)
                  ? 'bg-[#1E1B18] border-[#4A4641] text-[#EFECE6]'
                  : 'bg-[#FFFFFF] border-[#C7C2B8] text-[#141413]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-display text-lg font-bold">Filmbooth</span>
                <span className="font-mono text-[10px] uppercase opacity-75">35MM FILM</span>
              </div>
              <span className="font-mono text-[10px] opacity-65 tabular-nums">
                {formatStripTimestamp()}
              </span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

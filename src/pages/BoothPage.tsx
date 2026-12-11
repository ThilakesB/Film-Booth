import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Camera,
  Contrast,
  Music,
  RefreshCw,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  FILTERS,
  PAPERS,
  SONGS,
  type FilterId,
  type PaperId,
  type SongId,
  type StripSession,
} from '../../shared/types';
import { captureMonochromeFrame } from '../lib/camera';
import { playShutterSound, playTickSound, startSongBeat } from '../lib/audio';
import { formatStripTimestamp, getPaperBackgroundStyle, isDarkPaper } from '../lib/textures';
import { DashedHeart } from '../components/BrandMarks';
import { SandalRoseBackdrop } from '../components/SandalRoseBackdrop';

export function BoothPage() {
  const { id: joinId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const isJoining = Boolean(joinId);
  const initialPaper = (searchParams.get('paper') as PaperId) || 'classic';

  const [existingSession, setExistingSession] = useState<StripSession | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [city, setCity] = useState(isJoining ? 'Tokyo' : 'San Francisco');
  const [songId, setSongId] = useState<SongId>('la-vie-en-rose');
  const [paper, setPaper] = useState<PaperId>(
    PAPERS.some((p) => p.id === initialPaper) ? initialPaper : 'classic'
  );
  const [filterId, setFilterId] = useState<FilterId>('bw-classic');

  const [frames, setFrames] = useState<(string | null)[]>([null, null, null, null]);
  const [activePose, setActivePose] = useState(0);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [flash, setFlash] = useState(false);
  const [beatPlaying, setBeatPlaying] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const [cameraMode, setCameraMode] = useState<'webcam' | 'studio'>('webcam');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const simCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const stopBeatRef = useRef<(() => void) | null>(null);

  const currentSong = SONGS.find((s) => s.id === songId) ?? SONGS[0];
  const currentFilter = FILTERS.find((f) => f.id === filterId) ?? FILTERS[0];
  const allCaptured = frames.every((f) => f !== null);

  // Load existing session when joining via /join/:id
  useEffect(() => {
    if (!joinId) return;
    let cancelled = false;
    fetch(`/api/sessions/${encodeURIComponent(joinId)}`)
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('This booth link could not be found.');
        }
        return (await res.json()) as StripSession;
      })
      .then((data) => {
        if (cancelled) return;
        if (data.status === 'completed') {
          navigate(`/strip/${data.id}`, { replace: true });
          return;
        }
        setExistingSession(data);
        setSongId(data.songId);
        setPaper(data.paper);
      })
      .catch((err: Error) => {
        if (!cancelled) setLoadError(err.message);
      });
    return () => {
      cancelled = true;
    };
  }, [joinId, navigate]);

  // Initialize webcam or fallback to Studio Simulator Canvas
  useEffect(() => {
    let stream: MediaStream | null = null;
    let active = true;

    async function initCamera() {
      if (!navigator.mediaDevices?.getUserMedia) {
        if (active) setCameraMode('studio');
        return;
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 960 } },
          audio: false,
        });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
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
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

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
      bg.addColorStop(0, '#363532');
      bg.addColorStop(1, '#1A1918');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      const swayX = Math.sin(t * 1.1) * 8;
      const swayY = Math.cos(t * 0.8) * 5;

      // Key light
      const light = ctx.createRadialGradient(w * 0.45 + swayX, h * 0.35 + swayY, 15, w * 0.5, h * 0.4, 220);
      light.addColorStop(0, 'rgba(245, 243, 238, 0.36)');
      light.addColorStop(1, 'rgba(15, 15, 14, 0.5)');
      ctx.fillStyle = light;
      ctx.fillRect(0, 0, w, h);

      // Subject silhouette
      ctx.save();
      ctx.translate(w / 2 + swayX, h * 0.4 + swayY);
      ctx.fillStyle = '#181817';
      ctx.beginPath();
      ctx.ellipse(0, 175, 125, 140, 0, Math.PI, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#DBD8D2';
      ctx.fillRect(-18, 44, 36, 52);
      ctx.beginPath();
      ctx.ellipse(0, 0, 52, 66, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1C1B1A';
      ctx.beginPath();
      ctx.ellipse(-4, -22, 56, 44, 0, Math.PI * 0.9, Math.PI * 2.1);
      ctx.fill();
      ctx.restore();

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, [cameraMode]);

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

  const snapNow = (poseIndex: number) => {
    const source = cameraMode === 'webcam' ? videoRef.current : simCanvasRef.current;
    if (!source) return;

    playShutterSound();
    setFlash(true);
    window.setTimeout(() => setFlash(false), 140);

    const dataUrl = captureMonochromeFrame(source, filterId, cameraMode === 'webcam');
    if (!dataUrl) return;

    setFrames((prev) => {
      const next = [...prev];
      next[poseIndex] = dataUrl;
      const nextEmpty = next.findIndex((f, idx) => idx > poseIndex && f === null);
      const anyEmpty = next.findIndex((f) => f === null);
      if (nextEmpty !== -1) {
        setActivePose(nextEmpty);
      } else if (anyEmpty !== -1) {
        setActivePose(anyEmpty);
      }
      return next;
    });
  };

  const handleTimedSnap = () => {
    if (countdown !== null) return;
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
        snapNow(activePose);
      }
    }, 650);
  };

  const handleRetake = () => {
    const targetPose = frames[activePose] ? activePose : Math.max(0, activePose - 1);
    setFrames((prev) => {
      const next = [...prev];
      next[targetPose] = null;
      return next;
    });
    setActivePose(targetPose);
  };

  const handleSubmitStrip = async () => {
    if (!allCaptured || submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    try {
      if (isJoining && existingSession) {
        const res = await fetch(`/api/sessions/${encodeURIComponent(existingSession.id)}/complete`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cityB: city.trim() || 'Tokyo',
            filterB: filterId,
            framesB: frames,
          }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errData.error || 'Could not complete strip');
        }
        const completed = (await res.json()) as StripSession;
        navigate(`/strip/${completed.id}`);
      } else {
        const res = await fetch('/api/sessions', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            cityA: city.trim() || 'San Francisco',
            songId,
            paper,
            filterA: filterId,
            framesA: frames,
          }),
        });
        if (!res.ok) {
          const errData = (await res.json().catch(() => ({}))) as { error?: string };
          throw new Error(errData.error || 'Could not save strip');
        }
        const created = (await res.json()) as StripSession;
        navigate(`/strip/${created.id}`);
      }
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadError) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center px-6 gap-4 text-center">
        <h1 className="font-display text-4xl font-bold text-[#141413]">Booth not found</h1>
        <p className="text-sm text-[#4A4641] max-w-md">{loadError}</p>
        <Link
          to="/"
          className="px-6 py-2.5 rounded-full bg-[#141413] text-[#FFFFFF] text-sm font-semibold"
        >
          Back to Filmbooth
        </Link>
      </div>
    );
  }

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
            <Contrast className="w-4 h-4 text-[#4A4641]" strokeWidth={1.5} aria-hidden="true" />
            <span>B&amp;W LOCKED</span>
          </span>
        </div>
      </header>

      {/* Studio Workspace */}
      <main className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start flex-1 bg-[#FFE9A8]/85 rounded-lg p-3 -m-3">
        {/* Left: Live B&W Camera Viewfinder & Controls */}
        <section className="lg:col-span-8 flex flex-col gap-5">
          {/* City & Song Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-[#F7F4EE] p-3 rounded-md border border-[#C7C2B8]">
            <label className="flex items-center gap-2 text-xs font-medium text-[#4A4641]">
              <span>Your city</span>
              <input
                type="text"
                maxLength={40}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City name"
                className="px-3 py-1 rounded-sm bg-[#FFFFFF] border border-[#C7C2B8] text-sm text-[#141413] focus:outline-2 focus:outline-[#141413]"
              />
            </label>

            {!isJoining ? (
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
            ) : (
              <span className="font-mono text-xs text-[#4A4641]">
                Joining {existingSession?.cityA}
              </span>
            )}
          </div>

          {/* Viewfinder Status Row */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-[#8A1B1E] inline-block" aria-hidden="true" />
              <span className="font-display text-[26px] leading-8 font-bold text-[#141413] tabular-nums">
                Pose 0{activePose + 1} of 04 · {isJoining ? 'Their Half' : 'Your Half'}
              </span>
            </div>
            <span className="font-mono text-[13px] text-[#4A4641] tabular-nums uppercase">
              {city.trim() || 'CITY'} · 0:0{countdown ?? 3}
            </span>
          </div>

          {/* Split Viewfinder Frame */}
          <div className="paper-elevation relative bg-[#FFFFFF] p-4 rounded-sm border border-[#C7C2B8]">
            <div className="grid grid-cols-2 bg-[#141413] aspect-[4/3] overflow-hidden border border-[#C7C2B8] relative">
              {/* Left Half: Person 1 (Live if !isJoining, or Person 1's captured pose if isJoining) */}
              {!isJoining ? (
                <div className="relative overflow-hidden border-r border-[#C7C2B8]/50">
                  {cameraMode === 'webcam' ? (
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className={`w-full h-full object-cover -scale-x-100 transition-opacity duration-100 ${filterId}`}
                    />
                  ) : (
                    <canvas
                      ref={simCanvasRef}
                      width={360}
                      height={480}
                      className={`w-full h-full object-cover transition-opacity duration-100 ${filterId}`}
                    />
                  )}
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141413] text-[#FFFFFF] font-mono text-[11px]">
                    {cameraMode === 'webcam' ? 'LIVE B&W' : 'STUDIO B&W'}
                  </div>
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-sm bg-[#141413] text-[#FFFFFF] font-mono text-[11px] tabular-nums">
                    ISO 400 · 35MM
                  </div>
                </div>
              ) : (
                <div className="relative overflow-hidden border-r border-[#C7C2B8]/50 bg-[#1C1C1A]">
                  {existingSession?.framesA[activePose] && (
                    <img
                      src={existingSession.framesA[activePose]}
                      alt={`${existingSession.cityA} Pose ${activePose + 1}`}
                      className="w-full h-full object-cover"
                    />
                  )}
                  <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded-sm bg-[#141413] text-[#FFFFFF] font-mono text-[11px] uppercase">
                    {existingSession?.cityA}
                  </div>
                </div>
              )}

              {/* Right Half: Waiting slot if !isJoining, or Live camera if isJoining */}
              {!isJoining ? (
                <div className="flex flex-col items-center justify-center p-6 bg-[#1C1C1A] text-[#FFFFFF]">
                  <div className="w-full h-full border border-dashed border-[#C7C2B8]/60 flex flex-col items-center justify-center gap-2 p-4 text-center">
                    <UserPlus className="w-7 h-7 opacity-75" strokeWidth={1.5} aria-hidden="true" />
                    <span className="text-sm font-semibold">their half</span>
                    <span className="font-mono text-[11px] text-[#E5E2E0]">
                      Joins via link after 4 poses
                    </span>
                  </div>
                </div>
              ) : (
                <div className="relative overflow-hidden">
                  {cameraMode === 'webcam' ? (
                    <video
                      ref={videoRef}
                      playsInline
                      muted
                      className={`w-full h-full object-cover -scale-x-100 transition-opacity duration-100 ${filterId}`}
                    />
                  ) : (
                    <canvas
                      ref={simCanvasRef}
                      width={360}
                      height={480}
                      className={`w-full h-full object-cover transition-opacity duration-100 ${filterId}`}
                    />
                  )}
                  <div className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-[#141413] text-[#FFFFFF] font-mono text-[11px]">
                    {cameraMode === 'webcam' ? 'LIVE B&W' : 'STUDIO B&W'}
                  </div>
                </div>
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

          {/* Strictly Monochrome Filter Presets */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="font-mono text-[11px] uppercase tracking-[0.5px] text-[#4A4641]">
                Monochrome film filter (Black &amp; White only)
              </span>
              <span className="text-xs text-[#4A4641]">{currentFilter.caption}</span>
            </div>
            <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Black and white film filters">
              {FILTERS.map((f) => {
                const active = f.id === filterId;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setFilterId(f.id)}
                    className={
                      active
                        ? 'inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#141413] text-[#FFFFFF] border border-[#141413] text-xs font-medium tracking-[0.5px]'
                        : 'inline-flex items-center gap-1 px-4 py-1.5 rounded-full bg-[#FFFFFF] text-[#141413] border border-[#C7C2B8] text-xs font-medium tracking-[0.5px] hover:bg-[#EAE5DC]'
                    }
                  >
                    <span>{f.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shutter Action Row */}
          {submitError && (
            <p className="text-xs text-[#BA1A1A] font-medium" role="alert">
              {submitError}
            </p>
          )}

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
                  disabled={submitting}
                  onClick={handleSubmitStrip}
                  className="inline-flex items-center justify-center gap-2 px-7 py-2.5 rounded-full bg-[#8A1B1E] text-[#FFFFFF] text-sm font-semibold tracking-[0.5px] uppercase transition-transform duration-100 ease-out hover:opacity-90 active:scale-95 disabled:opacity-50"
                >
                  <span>
                    {submitting
                      ? 'Developing...'
                      : isJoining
                        ? 'Develop 2-City Strip'
                        : 'Save & Get Invite Link'}
                  </span>
                </button>
              )}
            </div>
          </div>
        </section>

        {/* Right: Live Strip Progress & Collage Paper Selector */}
        <aside className="lg:col-span-4 flex flex-col gap-6">
          {/* Strip Paper Selector */}
          {!isJoining && (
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
          )}

          {/* Live 4-Pose Strip Preview */}
          <div
            style={getPaperBackgroundStyle(paper)}
            className="paper-elevation p-4 border border-[#C7C2B8] flex flex-col gap-2"
          >
            {[0, 1, 2, 3].map((idx) => {
              const isCurrent = idx === activePose;
              const leftSrc = isJoining ? existingSession?.framesA[idx] : frames[idx];
              const rightSrc = isJoining ? frames[idx] : null;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActivePose(idx)}
                  className={`relative grid grid-cols-2 bg-[#141413] aspect-[4/3] text-left ${
                    isCurrent ? 'border-2 border-[#8A1B1E]' : 'border border-[#C7C2B8]'
                  }`}
                >
                  <div className="border-r border-[#C7C2B8]/50 overflow-hidden flex items-center justify-center">
                    {leftSrc ? (
                      <img
                        src={leftSrc}
                        alt={`Pose ${idx + 1} left half`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-mono text-[11px] text-[#FFFFFF]/80 tabular-nums">
                        {isCurrent ? `0${idx + 1} · LIVE` : `0${idx + 1}`}
                      </span>
                    )}
                  </div>
                  <div className="overflow-hidden flex items-center justify-center">
                    {rightSrc ? (
                      <img
                        src={rightSrc}
                        alt={`Pose ${idx + 1} right half`}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="font-mono text-[10px] text-[#FFFFFF]/50">
                        {isJoining && isCurrent ? 'LIVE' : 'their half'}
                      </span>
                    )}
                  </div>
                  {idx === 0 && (
                    <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
                      <DashedHeart width={26} height={24} />
                    </div>
                  )}
                </button>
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
                <span className="font-mono text-[10px] uppercase opacity-75">
                  {city.trim() || 'CITY'} · B&amp;W 35MM
                </span>
              </div>
              <span className="font-mono text-[10px] opacity-65 tabular-nums">
                {formatStripTimestamp(existingSession?.createdAt)}
              </span>
            </div>
          </div>
        </aside>
      </main>
    </div>
  );
}

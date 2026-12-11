import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';

export function ThemeAudio() {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.volume = 0.55;

    let welcomeDone = sessionStorage.getItem('filmbooth_seen_intro') === '1';

    const tryPlay = async () => {
      try {
        await audio.play();
        setPlaying(true);
        return true;
      } catch {
        setPlaying(false);
        return false;
      }
    };

    const primeAudio = async () => {
      if (!audio.paused) return;
      try {
        audio.muted = true;
        await audio.play();
        audio.pause();
        audio.currentTime = 0;
        audio.muted = false;
      } catch {
        audio.muted = false;
      }
    };

    const onWelcomeDone = async () => {
      welcomeDone = true;
      await tryPlay();
    };

    const onUserInteraction = async (e: Event) => {
      if (buttonRef.current && e.target instanceof Node && buttonRef.current.contains(e.target)) {
        return;
      }
      if (!welcomeDone) {
        // Unlock the audio element during the welcome screen so it auto-plays when welcome ends
        await primeAudio();
        return;
      }
      const ok = await tryPlay();
      if (ok) {
        window.removeEventListener('pointerdown', onUserInteraction);
        window.removeEventListener('keydown', onUserInteraction);
      }
    };

    if (welcomeDone) {
      tryPlay();
    }

    window.addEventListener('filmbooth:welcome-done', onWelcomeDone);
    window.addEventListener('pointerdown', onUserInteraction, { passive: true });
    window.addEventListener('keydown', onUserInteraction, { passive: true });

    return () => {
      window.removeEventListener('filmbooth:welcome-done', onWelcomeDone);
      window.removeEventListener('pointerdown', onUserInteraction);
      window.removeEventListener('keydown', onUserInteraction);
    };
  }, []);

  const toggle = async () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (playing) {
      audio.pause();
      setPlaying(false);
    } else {
      try {
        audio.muted = false;
        await audio.play();
        setPlaying(true);
      } catch {
        setPlaying(false);
      }
    }
  };

  return (
    <div className="no-print fixed bottom-5 right-5 z-40">
      <audio
        ref={audioRef}
        src={`${import.meta.env.BASE_URL}audio/theme.mp3`}
        loop
        preload="auto"
      />
      <button
        ref={buttonRef}
        type="button"
        onClick={toggle}
        aria-label={playing ? 'Mute soundtrack' : 'Play soundtrack'}
        className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#FFFFFF] border border-[#C7C2B8] text-[#141413] font-mono text-[11px] tracking-[0.5px] paper-elevation transition-colors duration-150 hover:bg-[#EAE5DC]"
      >
        {playing ? (
          <Volume2 className="w-4 h-4 text-[#8A1B1E]" strokeWidth={1.5} aria-hidden="true" />
        ) : (
          <VolumeX className="w-4 h-4 text-[#625E58]" strokeWidth={1.5} aria-hidden="true" />
        )}
        <span>{playing ? 'SOUND ON' : 'PLAY SONG'}</span>
      </button>
    </div>
  );
}

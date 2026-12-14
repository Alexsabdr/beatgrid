import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { renderWav } from '@/audio/render';
import { downloadBlob, fileName } from '@/lib/files';
import { encodeSong } from '@/music/codec';
import { randomLane, seeded } from '@/music/random';
import { TapTempo } from '@/music/tap';
import { Display } from '@/ui/Display';
import { Icon } from '@/ui/Icon';
import { Inspector } from '@/ui/Inspector';
import { Knob } from '@/ui/Knob';
import { PatternBank } from '@/ui/PatternBank';
import { Sequencer } from '@/ui/Sequencer';
import { Toast } from '@/ui/Toast';
import styles from './App.module.css';
import { useBeat } from './useBeat';
import { usePlayhead } from './usePlayhead';

const typing = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

export function App() {
  const beat = useBeat();
  const { song, engine, change, seal, undo, redo } = beat;
  const playhead = usePlayhead(engine);
  const [selected, setSelected] = useState(song.tracks[0].id);
  const [toast, setToast] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);
  const playing = useSyncExternalStore(engine.subscribe, () => engine.playing);
  const tap = useRef(new TapTempo());
  const [recording, setRecording] = useState(false);
  const [metronome, setMetronome] = useState(false);
  const [flash, setFlash] = useState<{ track: string; n: number } | null>(null);

  const say = (text: string) => setToast(text);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  const toggle = () => void engine.toggle();
  const audition = (track: string, vel: 1 | 2, note = 0) => {
    void engine.audition(track, vel, note);
    setFlash((f) => ({ track, n: (f?.n ?? 0) + 1 }));
  };

  /** Finger drumming: a key plays its track and, while recording, writes the hit into the nearest step. */
  const hit = (index: number, accent: boolean) => {
    const track = song.tracks[index];
    if (!track) return;
    audition(track.id, accent ? 2 : 1);
    const at = recording ? engine.nearestStep() : null;
    if (at) change({ type: 'step', track: track.id, step: at.step, vel: accent ? 2 : 1, pattern: at.pattern }, 'rec');
  };

  const toggleRecording = () => {
    // one take is one undo step: sealing at the end closes it
    if (recording) seal();
    setRecording(!recording);
    if (!recording && !engine.playing) void engine.start();
  };

  const toggleMetronome = () => {
    engine.setMetronome(!metronome);
    setMetronome(!metronome);
  };

  useEffect(() => {
    document.title = `${song.name} — Beatgrid`;
  }, [song.name]);

  // the key handler is set up once; it reaches the latest closures through these
  const hitRef = useRef(hit);
  const toggleRecordingRef = useRef(toggleRecording);
  const toggleMetronomeRef = useRef(toggleMetronome);
  useEffect(() => {
    hitRef.current = hit;
    toggleRecordingRef.current = toggleRecording;
    toggleMetronomeRef.current = toggleMetronome;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (typing(e.target)) return;
      const mod = e.metaKey || e.ctrlKey;
      if (e.code === 'Space' && !mod) {
        e.preventDefault();
        void engine.toggle();
      } else if (mod && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (!mod && !e.altKey && /^Digit[1-8]$/.test(e.code)) {
        if (!e.repeat) hitRef.current(Number(e.code.slice(5)) - 1, e.shiftKey);
      } else if (!mod && e.code === 'KeyR') {
        toggleRecordingRef.current();
      } else if (!mod && e.code === 'KeyK') {
        toggleMetronomeRef.current();
      } else if (mod && e.code === 'KeyY') {
        e.preventDefault();
        redo();
      }
    };
    // a focused button also acts on Space when the key comes up: cancel that, Space is always Play
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !typing(e.target)) e.preventDefault();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [engine, undo, redo]);

  const share = async () => {
    const url = `${location.origin}${location.pathname}#b=${encodeSong(song)}`;
    try {
      await navigator.clipboard.writeText(url);
      say('Ссылка на бит скопирована');
    } catch {
      window.prompt('Ссылка на бит', url);
    }
  };

  const exportWav = async () => {
    setExporting(true);
    try {
      const { blob, silent } = await renderWav(song);
      if (silent) say('В паттерне тишина — нечего сохранять');
      else {
        downloadBlob(blob, fileName(song.name, 'wav'));
        say('WAV готов');
      }
    } catch {
      say('Не получилось собрать WAV');
    } finally {
      setExporting(false);
    }
  };

  const randomBeat = () => {
    const random = seeded(Date.now());
    let first = true;
    for (const track of song.tracks) {
      change(
        { type: 'lane', track: track.id, lane: randomLane(track.voice, random, 0.5) },
        first ? undefined : 'random',
      );
      first = false;
    }
    seal();
  };

  return (
    <div className={styles.app}>
      <header className={styles.top}>
        <div className={styles.brand}>
          <svg className={styles.logo} viewBox="0 0 32 32" aria-hidden="true">
            <rect x="3" y="3" width="12" height="12" rx="3" fill="#3a3c43" />
            <rect x="17" y="3" width="12" height="12" rx="3" fill="var(--accent)" />
            <rect x="3" y="17" width="12" height="12" rx="3" fill="#41d1a8" />
            <rect x="17" y="17" width="12" height="12" rx="3" fill="#3a3c43" />
          </svg>
          <input
            className={styles.title}
            aria-label="Название бита"
            defaultValue={song.name}
            key={song.name}
            onBlur={(e) => change({ type: 'name', name: e.currentTarget.value })}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
        </div>

        <div className={styles.transport}>
          <button
            type="button"
            className={styles.play}
            data-on={playing || undefined}
            onClick={toggle}
            aria-label={playing ? 'Стоп' : 'Играть'}
            title="Пробел"
          >
            <Icon name={playing ? 'stop' : 'play'} size={22} />
          </button>
          <div className={styles.small}>
            <button
              type="button"
              className={styles.rec}
              aria-pressed={recording}
              onClick={toggleRecording}
              title="Запись с клавиш 1–8 · R"
            >
              <Icon name="rec" size={14} />
              <span className="visually-hidden">Запись</span>
            </button>
            <button
              type="button"
              className={styles.metro}
              aria-pressed={metronome}
              onClick={toggleMetronome}
              title="Метроном · K"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 3.5h6l3.5 17h-13zM12 15l5-9M7.5 15.5h9" />
              </svg>
              <span className="visually-hidden">Метроном</span>
            </button>
          </div>
          <Display
            song={song}
            playhead={playhead}
            analyser={engine.analyser}
            onTempo={(bpm) => change({ type: 'bpm', bpm }, 'bpm')}
            onSwing={(swing) => change({ type: 'swing', swing }, 'swing')}
            onCommit={seal}
            onTap={() => {
              const bpm = tap.current.tap(performance.now());
              if (bpm) {
                change({ type: 'bpm', bpm }, 'tap');
                seal();
              }
            }}
          />
          <Knob
            label="Мастер"
            value={song.master}
            min={0}
            max={1}
            reset={0.8}
            format={(v) => `${Math.round(v * 100)}`}
            onChange={(master) => change({ type: 'master', master }, 'master')}
            onCommit={seal}
          />
        </div>

        <div className={styles.actions}>
          <button type="button" onClick={undo} disabled={!beat.canUndo} aria-label="Отменить" title="Отменить · Ctrl+Z">
            <Icon name="undo" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!beat.canRedo}
            aria-label="Повторить"
            title="Повторить · Ctrl+Shift+Z"
          >
            <Icon name="redo" />
          </button>
          <span className={styles.sep} />
          <button type="button" onClick={randomBeat} aria-label="Случайный бит" title="Случайный бит">
            <Icon name="dice" />
          </button>
          <button type="button" onClick={share} aria-label="Скопировать ссылку" title="Ссылка на бит">
            <Icon name="link" />
          </button>
          <button type="button" className={styles.export} onClick={exportWav} disabled={exporting}>
            <Icon name="download" size={16} /> {exporting ? 'Собираю…' : 'WAV'}
          </button>
        </div>
      </header>

      <main className={styles.deck}>
        <div className={styles.machine}>
          <div className={styles.scroll}>
            <Sequencer
              flash={flash}
              song={song}
              playhead={playhead}
              selected={selected}
              onSelect={setSelected}
              change={change}
              seal={seal}
              audition={audition}
            />
          </div>
          <PatternBank song={song} playhead={playhead} change={change} />
        </div>
        <aside className={styles.side}>
          <Inspector song={song} track={selected} change={change} seal={seal} audition={audition} />
        </aside>
      </main>
      <Toast text={toast} />
    </div>
  );
}

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { renderWav } from '@/audio/render';
import { downloadBlob, fileName } from '@/lib/files';
import { saveBeat } from '@/lib/library';
import { loadPrefs, savePrefs } from '@/lib/prefs';
import { encodeSong } from '@/music/codec';
import { randomLane, seeded } from '@/music/random';
import { TapTempo } from '@/music/tap';
import { PATTERN_NAMES, type Pattern } from '@/music/types';
import { Display } from '@/ui/Display';
import { Help } from '@/ui/Help';
import { Icon } from '@/ui/Icon';
import { Inspector } from '@/ui/Inspector';
import { Knob } from '@/ui/Knob';
import { Library } from '@/ui/Library';
import { Meter } from '@/ui/Meter';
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
  const [prefs] = useState(loadPrefs);
  const [selected, setSelected] = useState(() =>
    song.tracks.some((t) => t.id === prefs.track) ? prefs.track : song.tracks[0].id,
  );
  // a beat that came by link is announced once, so nobody wonders where their own one went
  const [toast, setToast] = useState<string | null>(() =>
    beat.fromLink ? `Открыт бит по ссылке: «${song.name}»` : null,
  );
  const [exporting, setExporting] = useState(false);
  const playing = useSyncExternalStore(engine.subscribe, () => engine.playing);
  const tap = useRef(new TapTempo());
  const [taps, setTaps] = useState(0);
  const [recording, setRecording] = useState(false);
  const [metronome, setMetronome] = useState(prefs.metronome);
  useEffect(() => engine.setMetronome(metronome), [engine, metronome]);
  useEffect(() => savePrefs({ metronome, track: selected }), [metronome, selected]);
  const [library, setLibrary] = useState(false);
  const [help, setHelp] = useState(false);
  const closeHelp = useCallback(() => setHelp(false), []);
  const closeLibrary = useCallback(() => setLibrary(false), []);
  const [flash, setFlash] = useState<{ track: string; n: number } | null>(null);

  const say = (text: string) => setToast(text);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2200);
    return () => window.clearTimeout(t);
  }, [toast]);

  // without Web Audio (a very old browser, or one with it switched off) the machine can still be edited
  const noSound = () => say('Этот браузер не умеет играть звук');
  const toggle = () => void engine.toggle().catch(noSound);
  const audition = (track: string, vel: 1 | 2, note = 0) => {
    engine.audition(track, vel, note).catch(noSound);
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
    else say('Запись: стучите клавишами 1–8, Esc — стоп');
    setRecording(!recording);
    if (!recording && !engine.playing) engine.start({ countIn: true }).catch(noSound);
  };

  const toggleMetronome = () => {
    setMetronome(!metronome);
  };

  useEffect(() => {
    document.title = `${song.name} — Beatgrid`;
  }, [song.name]);

  // the key handler is set up once; it reaches the latest closures through these
  const stepPattern = (by: number) =>
    change({ type: 'select', pattern: (song.current + by + song.patterns.length) % song.patterns.length });
  const stepPatternRef = useRef(stepPattern);
  const save = () => {
    saveBeat(song);
    say(`«${song.name}» сохранён в библиотеку`);
  };
  const saveRef = useRef(save);
  const mute = (index: number) => {
    const track = song.tracks[index];
    if (track) change({ type: 'track', track: track.id, patch: { mute: !track.mute } });
  };
  const muteRef = useRef(mute);
  // a pattern on the machine's own clipboard: copy here, open another pattern, paste
  const copied = useRef<Pattern | null>(null);
  const patternClipboard = (copy: boolean) => {
    const name = PATTERN_NAMES[song.current];
    if (copy) {
      copied.current = structuredClone(song.patterns[song.current]);
      say(`Паттерн ${name} скопирован`);
    } else if (copied.current) {
      change({ type: 'paste', pattern: copied.current });
      say(`Вставлено в паттерн ${name}`);
    }
  };
  const clipboardRef = useRef(patternClipboard);
  const hitRef = useRef(hit);
  const noSoundRef = useRef(noSound);
  const toggleRecordingRef = useRef(toggleRecording);
  const recordingRef = useRef(recording);
  const toggleMetronomeRef = useRef(toggleMetronome);
  useEffect(() => {
    hitRef.current = hit;
    saveRef.current = save;
    muteRef.current = mute;
    clipboardRef.current = patternClipboard;
    noSoundRef.current = noSound;
    stepPatternRef.current = stepPattern;
    toggleRecordingRef.current = toggleRecording;
    recordingRef.current = recording;
    toggleMetronomeRef.current = toggleMetronome;
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // with the key card open, keys belong to it
      if (typing(e.target) || document.querySelector('dialog[open]')) return;
      const mod = e.metaKey || e.ctrlKey;
      if (e.code === 'Space' && !mod) {
        e.preventDefault();
        engine.toggle().catch(noSoundRef.current);
      } else if (mod && e.code === 'KeyZ') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (!mod && e.altKey && /^Digit[1-8]$/.test(e.code)) {
        // mutes by key, for dropping a part out and back in while the beat plays
        e.preventDefault();
        muteRef.current(Number(e.code.slice(5)) - 1);
      } else if (!mod && !e.altKey && /^Digit[1-8]$/.test(e.code)) {
        if (!e.repeat) hitRef.current(Number(e.code.slice(5)) - 1, e.shiftKey);
      } else if (e.key === '?') {
        setHelp(true);
      } else if (!mod && (e.code === 'BracketLeft' || e.code === 'BracketRight')) {
        stepPatternRef.current(e.code === 'BracketLeft' ? -1 : 1);
      } else if (e.key === 'Escape' && recordingRef.current) {
        toggleRecordingRef.current();
      } else if (!mod && e.code === 'KeyR') {
        toggleRecordingRef.current();
      } else if (!mod && e.code === 'KeyK') {
        toggleMetronomeRef.current();
      } else if (mod && (e.code === 'KeyC' || e.code === 'KeyV') && !window.getSelection()?.toString()) {
        e.preventDefault();
        clipboardRef.current(e.code === 'KeyC');
      } else if (mod && e.code === 'KeyS') {
        e.preventDefault();
        saveRef.current();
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
      const { blob, silent, seconds } = await renderWav(song);
      if (silent) say('В паттерне тишина — нечего сохранять');
      else {
        downloadBlob(blob, fileName(`${song.name} ${song.bpm}`, 'wav'));
        const what = song.mode === 'chain' ? 'песня целиком' : 'четыре такта';
        say(`WAV готов: ${what}, ${seconds.toFixed(1).replace('.', ',')} с`);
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

  const tapTempo = () => {
    setTaps((n) => n + 1);
    const bpm = tap.current.tap(performance.now());
    if (bpm) {
      change({ type: 'bpm', bpm }, 'tap');
      seal();
    }
  };

  return (
    <div className={styles.desk}>
      <div className={styles.machine}>
        <div className={styles.plate}>
          {/* four countersunk screws hold the plate to the case */}
          {['tl', 'tr', 'bl', 'br'].map((corner) => (
            <i key={corner} className={styles.screw} data-corner={corner} aria-hidden="true" />
          ))}
          <header className={styles.top}>
            <div className={styles.brand}>
              <span className={styles.logo}>beatgrid</span>
              <span className={styles.model}>BG-8 · ритм-машина</span>
            </div>
            {/* the beat's name on a strip of masking tape stuck to the panel */}
            <label className={styles.tape}>
              <span className="visually-hidden">Название бита</span>
              <input
                defaultValue={song.name}
                key={song.name}
                spellCheck={false}
                maxLength={60}
                onBlur={(e) => change({ type: 'name', name: e.currentTarget.value })}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
              />
            </label>
            <div className={styles.actions}>
              <div className={styles.libraryWrap}>
                <button
                  type="button"
                  className="key"
                  aria-expanded={library}
                  aria-label="Библиотека битов"
                  onClick={() => setLibrary(!library)}
                  // the card closes on any press outside it; this keeps the press on the key itself from reopening it
                  onPointerDown={(e) => library && e.stopPropagation()}
                >
                  <span>
                    <Icon name="folder" size={16} />
                  </span>
                  <small>Биты</small>
                </button>
                {library && (
                  <Library
                    song={song}
                    say={say}
                    onClose={closeLibrary}
                    onOpen={(next, label) => {
                      change({ type: 'load', song: next });
                      setSelected(next.tracks[0].id);
                      setLibrary(false);
                      say(label);
                    }}
                  />
                )}
              </div>
              <button
                type="button"
                className="key"
                onClick={undo}
                disabled={!beat.canUndo}
                aria-label="Отменить"
                title="Ctrl+Z"
              >
                <span>
                  <Icon name="undo" size={16} />
                </span>
                <small>Отмена</small>
              </button>
              <button
                type="button"
                className="key"
                onClick={redo}
                disabled={!beat.canRedo}
                aria-label="Повторить"
                title="Ctrl+Shift+Z"
              >
                <span>
                  <Icon name="redo" size={16} />
                </span>
                <small>Повтор</small>
              </button>
              <button type="button" className="key" onClick={share} aria-label="Скопировать ссылку на бит">
                <span>
                  <Icon name="link" size={16} />
                </span>
                <small>Ссылка</small>
              </button>
              <button
                type="button"
                className="key dark"
                onClick={exportWav}
                disabled={exporting}
                aria-label="Сохранить в WAV"
              >
                <span>
                  <Icon name="download" size={16} />
                </span>
                <small>{exporting ? 'Собираю…' : 'В WAV'}</small>
              </button>
            </div>
          </header>

          <div className={styles.controls}>
            <section className={`frame ${styles.transport}`} aria-labelledby="transport-legend">
              <h2 className="legend" id="transport-legend">
                Транспорт
              </h2>
              <button
                type="button"
                className={`key dark ${styles.play}`}
                data-on={playing || undefined}
                onClick={toggle}
                aria-label={playing ? 'Стоп' : 'Играть'}
                title="Пробел"
              >
                <span>
                  <i className="pip" />
                  <Icon name={playing ? 'stop' : 'play'} size={20} />
                </span>
                <small>Пуск / стоп</small>
              </button>
              <button
                type="button"
                className="key"
                data-on={recording || undefined}
                style={{ '--lamp': 'var(--lamp-red)' } as React.CSSProperties}
                aria-pressed={recording}
                onClick={toggleRecording}
                title="Запись с клавиш 1–8 · R"
              >
                <span>
                  <i className="pip" />
                  <Icon name="rec" size={12} />
                </span>
                <small>Запись</small>
              </button>
              <button
                type="button"
                className="key"
                data-on={metronome || undefined}
                style={{ '--lamp': 'var(--lamp-amber)' } as React.CSSProperties}
                aria-pressed={metronome}
                onClick={toggleMetronome}
                title="K"
              >
                <span>
                  <i className="pip" />
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <path d="M7 20.5h10L14.5 6h-5zM12 16.5 18.5 3.5M6.5 20.5h11" />
                  </svg>
                </span>
                <small>Метроном</small>
              </button>
              <button
                type="button"
                className="key"
                onClick={tapTempo}
                title="Стучите в такт, чтобы задать темп"
                style={{ '--lamp': 'var(--lamp-red)' } as React.CSSProperties}
              >
                {/* the lamp blinks on every tap, like the tempo light on a hardware unit */}
                <span key={taps}>
                  <i className="pip" data-blink={taps > 0 || undefined} />
                  Тап
                </span>
                <small>Темп</small>
              </button>
            </section>

            <Display
              song={song}
              playhead={playhead}
              onTempo={(bpm) => change({ type: 'bpm', bpm }, 'bpm')}
              onSwing={(swing) => change({ type: 'swing', swing }, 'swing')}
              onCommit={seal}
            />

            <section className={`frame ${styles.master}`} aria-labelledby="master-legend">
              <h2 className="legend" id="master-legend">
                Выход
              </h2>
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
              <Meter analyser={engine.analyser} active={playing} />
            </section>
          </div>

          <div className={styles.deck}>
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
            <Inspector song={song} track={selected} change={change} seal={seal} audition={audition} />
          </div>

          <footer className={styles.bottom}>
            <PatternBank song={song} playhead={playhead} change={change} onRandom={randomBeat} />
            <span className={styles.badge} aria-hidden="true">
              8 голосов · синтез · 16 шагов
            </span>
          </footer>
        </div>
      </div>
      <p className={styles.caption}>
        Звуки синтезируются в браузере, сэмплов нет. Пробел — пуск, 1–8 — играть дорожки, R — запись.{' '}
        <button type="button" className={styles.helpLink} onClick={() => setHelp(true)}>
          Все клавиши
        </button>
      </p>
      {/* for screen readers: what the transport is doing, said once when it changes */}
      <p className="visually-hidden" aria-live="polite">
        {recording ? 'Идёт запись' : playing ? 'Играет' : 'Остановлено'}
      </p>
      {help && <Help onClose={closeHelp} />}
      <Toast text={toast} />
    </div>
  );
}

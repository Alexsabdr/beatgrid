import { useCallback, useEffect, useReducer, useState } from 'react';
import { Engine } from '@/audio/engine';
import { decodeSong } from '@/music/codec';
import type { Edit } from '@/music/edit';
import { apply, redo, seal, start, undo, type History } from '@/music/history';
import { PRESETS } from '@/music/presets';
import type { Song } from '@/music/types';
import { loadWorking, saveWorking } from '@/lib/library';

type Action = { type: 'edit'; edit: Edit; group?: string } | { type: 'undo' } | { type: 'redo' } | { type: 'seal' };

function reducer(h: History, a: Action): History {
  switch (a.type) {
    case 'edit':
      return apply(h, a.edit, a.group ?? null);
    case 'undo':
      return undo(h);
    case 'redo':
      return redo(h);
    case 'seal':
      return seal(h);
  }
}

/** A beat from a shared link wins over the one left from last time; a first visit starts on a preset. */
export function initialSong(hash = location.hash): { song: Song; fromLink: boolean } {
  const code = new URLSearchParams(hash.slice(1)).get('b');
  if (code) {
    try {
      return { song: decodeSong(code), fromLink: true };
    } catch {
      // a broken link falls through to the usual start
    }
  }
  return { song: loadWorking() ?? PRESETS[0].build(), fromLink: false };
}

export function useBeat() {
  const [init] = useState(() => initialSong());
  const [h, dispatch] = useReducer(reducer, init.song, start);
  const song = h.present;
  const [engine] = useState(() => new Engine(song));

  // the link has done its job once read: edits from here on are this browser's own beat
  useEffect(() => {
    if (init.fromLink) window.history.replaceState(null, '', location.pathname + location.search);
  }, [init]);

  useEffect(() => engine.setSong(song), [engine, song]);
  useEffect(() => () => void engine.close(), [engine]);

  // keep the beat across reloads; a short pause so a knob turn is one write, not sixty
  useEffect(() => {
    const t = window.setTimeout(() => saveWorking(song), 300);
    // closing the tab inside that pause must not lose the last edit
    const flush = () => saveWorking(song);
    window.addEventListener('pagehide', flush);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('pagehide', flush);
    };
  }, [song]);

  const change = useCallback((edit: Edit, group?: string) => dispatch({ type: 'edit', edit, group }), []);

  return {
    song,
    engine,
    fromLink: init.fromLink,
    canUndo: h.past.length > 0,
    canRedo: h.future.length > 0,
    change,
    undo: useCallback(() => dispatch({ type: 'undo' }), []),
    redo: useCallback(() => dispatch({ type: 'redo' }), []),
    seal: useCallback(() => dispatch({ type: 'seal' }), []),
  };
}

import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { edit } from '@/music/edit';
import { newSong } from '@/music/kit';
import type { Song } from '@/music/types';
import { PatternBank } from './PatternBank';

function Harness({ initial }: { initial: Song }) {
  const [song, setSong] = useState(initial);
  return (
    <>
      <PatternBank song={song} playhead={null} change={(e) => setSong((s) => edit(s, e))} />
      <output data-testid="state">{JSON.stringify({ current: song.current, chain: song.chain })}</output>
    </>
  );
}

const state = () => JSON.parse(screen.getByTestId('state').textContent!);

describe('PatternBank', () => {
  it('marks filled patterns and opens one on click', () => {
    render(<Harness initial={edit(newSong(), { type: 'fill', track: 'kick', every: 4 })} />);
    expect(screen.getByRole('button', { name: 'Паттерн A' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Паттерн B, пустой' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Паттерн B, пустой' }));
    expect(state().current).toBe(1);
  });

  it('copies the open pattern with Alt+click', () => {
    render(<Harness initial={edit(newSong(), { type: 'fill', track: 'kick', every: 4 })} />);
    fireEvent.click(screen.getByRole('button', { name: 'Паттерн E, пустой' }), { altKey: true });
    expect(screen.getByRole('button', { name: 'Паттерн E' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('builds the song chain in song mode and never empties it', () => {
    render(<Harness initial={newSong()} />);
    expect(screen.queryByRole('list', { name: 'Цепочка песни' })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('radio', { name: 'Песня' }));
    fireEvent.click(screen.getByRole('button', { name: /Паттерн C/ }));
    fireEvent.click(screen.getByRole('button', { name: 'C' }));
    expect(state().chain).toEqual([0, 2]);
    fireEvent.click(screen.getByRole('button', { name: /Паттерн F/ }), { shiftKey: true });
    expect(state().chain).toEqual([0, 2, 5]);
    expect(state().current).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: 'Убрать F с места 3' }));
    fireEvent.click(screen.getByRole('button', { name: 'Убрать A с места 1' }));
    fireEvent.click(screen.getByRole('button', { name: 'Убрать C с места 1' }));
    expect(state().chain).toEqual([2]);
  });
});

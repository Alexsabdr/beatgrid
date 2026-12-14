import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { newSong } from '@/music/kit';
import { Display } from './Display';

const setup = (playhead: Parameters<typeof Display>[0]['playhead'] = null) => {
  const onTempo = vi.fn();
  const onSwing = vi.fn();
  render(<Display song={newSong()} playhead={playhead} onTempo={onTempo} onSwing={onSwing} onCommit={() => {}} />);
  return { onTempo, onSwing };
};

describe('Display', () => {
  it('reads out the position being played', () => {
    setup({ step: 6, pattern: 0, bar: 2, time: 0 });
    expect(screen.getByRole('img', { name: 'Такт 3, доля 2, шаг 3' })).toBeInTheDocument();
  });

  it('turns the tempo by dragging, with keys, and back to 120 on double click', () => {
    const { onTempo } = setup();
    const tempo = screen.getByRole('slider', { name: 'Темп' });
    fireEvent.pointerDown(tempo, { clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(tempo, { clientY: 60, pointerId: 1 });
    expect(onTempo).toHaveBeenLastCalledWith(122);
    fireEvent.pointerUp(tempo, { pointerId: 1 });
    fireEvent.keyDown(tempo, { key: 'PageDown' });
    expect(onTempo).toHaveBeenLastCalledWith(102);
    fireEvent.doubleClick(tempo);
    expect(onTempo).toHaveBeenLastCalledWith(120);
  });

  it('keeps swing within its range', () => {
    const { onSwing } = setup();
    const swing = screen.getByRole('slider', { name: 'Свинг' });
    fireEvent.keyDown(swing, { key: 'ArrowDown' });
    expect(onSwing).toHaveBeenLastCalledWith(0);
    fireEvent.keyDown(swing, { key: 'PageUp', shiftKey: true });
    expect(onSwing).toHaveBeenLastCalledWith(0.6);
  });
});

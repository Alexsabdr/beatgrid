import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { apply, seal, start } from '@/music/history';
import { newSong } from '@/music/kit';
import { Sequencer } from './Sequencer';

function Harness({ audition = vi.fn() }: { audition?: () => void }) {
  const [h, setH] = useState(() => start(newSong()));
  return (
    <>
      <Sequencer
        song={h.present}
        playhead={null}
        selected="kick"
        onSelect={() => {}}
        change={(e, group) => setH((x) => apply(x, e, group ?? null))}
        seal={() => setH(seal)}
        audition={audition}
      />
      <output data-testid="steps">{h.past.length}</output>
    </>
  );
}

const pad = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}:`) });

describe('Sequencer', () => {
  it('switches a pad on with a click and plays it', () => {
    const audition = vi.fn();
    render(<Harness audition={audition} />);
    fireEvent.pointerDown(pad('Бочка, шаг 1'), { button: 0, pointerId: 1 });
    fireEvent.pointerUp(pad('Бочка, шаг 1'), { pointerId: 1 });
    expect(pad('Бочка, шаг 1')).toHaveAttribute('aria-pressed', 'true');
    expect(audition).toHaveBeenCalledWith('kick', 1, 0);
  });

  it('paints across pads in one drag, as one undo step', () => {
    render(<Harness />);
    document.elementFromPoint = (x: number) => pad(`Хэт, шаг ${x}`);
    fireEvent.pointerDown(pad('Хэт, шаг 1'), { button: 0, pointerId: 1 });
    for (const x of [2, 3, 4]) fireEvent.pointerMove(pad('Хэт, шаг 1'), { clientX: x, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(pad('Хэт, шаг 4'), { pointerId: 1 });
    for (const x of [1, 2, 3, 4]) expect(pad(`Хэт, шаг ${x}`)).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId('steps')).toHaveTextContent('1');
  });

  it('makes an accent with a right click and walks the pads with arrows', () => {
    render(<Harness />);
    fireEvent.contextMenu(pad('Малый, шаг 5'));
    expect(pad('Малый, шаг 5')).toHaveAccessibleName('Малый, шаг 5: акцент');
    pad('Бочка, шаг 1').focus();
    fireEvent.keyDown(pad('Бочка, шаг 1'), { key: 'ArrowDown' });
    expect(pad('Малый, шаг 1')).toHaveFocus();
    fireEvent.keyDown(pad('Малый, шаг 1'), { key: 'ArrowLeft' });
    expect(pad('Малый, шаг 16')).toHaveFocus();
    fireEvent.keyDown(pad('Малый, шаг 16'), { key: 'Enter' });
    expect(pad('Малый, шаг 16')).toHaveAttribute('aria-pressed', 'true');
  });

  it('greys out a muted track', () => {
    render(<Harness />);
    fireEvent.click(screen.getByRole('button', { name: 'Заглушить: Том' }));
    expect(screen.getByRole('button', { name: 'Заглушить: Том' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: 'Том' }).parentElement).toHaveAttribute('data-quiet');
  });
});

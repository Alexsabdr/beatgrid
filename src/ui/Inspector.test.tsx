import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { edit } from '@/music/edit';
import { newSong } from '@/music/kit';
import { hitsText, Inspector } from './Inspector';

function Harness({ track, audition = vi.fn() }: { track: string; audition?: () => void }) {
  const [song, setSong] = useState(newSong());
  const lane = song.patterns[0].lanes[track];
  return (
    <>
      <Inspector
        song={song}
        track={track}
        change={(e) => setSong((s) => edit(s, e))}
        seal={() => {}}
        audition={audition}
      />
      <output data-testid="lane">{lane.vel.join('')}</output>
      <output data-testid="notes">{lane.note.join(',')}</output>
    </>
  );
}

describe('Inspector', () => {
  it('counts hits in Russian', () => {
    expect([1, 2, 5, 11, 12, 21, 22].map(hitsText)).toEqual([
      '1 удар',
      '2 удара',
      '5 ударов',
      '11 ударов',
      '12 ударов',
      '21 удар',
      '22 удара',
    ]);
  });

  it('fills and nudges the open track', () => {
    render(<Harness track="hat" />);
    fireEvent.click(screen.getByRole('button', { name: 'Заполнить: удар на каждый 4-й шаг' }));
    expect(screen.getByTestId('lane')).toHaveTextContent('1000100010001000');
    fireEvent.click(screen.getByRole('button', { name: 'Сдвинуть вправо' }));
    expect(screen.getByTestId('lane')).toHaveTextContent('0100010001000100');
    fireEvent.click(screen.getByRole('button', { name: 'Очистить дорожку' }));
    expect(screen.getByTestId('lane')).toHaveTextContent('0000000000000000');
    expect(screen.getByRole('button', { name: 'Очистить дорожку' })).toBeDisabled();
  });

  it('shows the note roll for pitched tracks only and plays the note you set', () => {
    const audition = vi.fn();
    const { unmount } = render(<Harness track="kick" />);
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
    unmount();
    render(<Harness track="tom" />).unmount();
    render(<Harness track="bass" audition={audition} />);
    expect(screen.getByRole('grid', { name: 'Ноты: Бас' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('gridcell', { name: 'Шаг 3, E' }));
    expect(screen.getByTestId('notes')).toHaveTextContent(/^0,0,7,/);
    expect(screen.getByTestId('lane')).toHaveTextContent('0010000000000000');
    expect(audition).toHaveBeenCalledWith('bass', 2, 7);
    fireEvent.click(screen.getByRole('gridcell', { name: 'Шаг 3, E' }));
    expect(screen.getByTestId('lane')).toHaveTextContent('0000000000000000');
  });
});

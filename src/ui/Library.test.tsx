import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { listBeats, saveBeat } from '@/lib/library';
import { newSong } from '@/music/kit';
import { Library } from './Library';

beforeEach(() => localStorage.clear());

const setup = () => {
  const onOpen = vi.fn();
  const onClose = vi.fn();
  render(<Library song={newSong('Черновик')} onOpen={onOpen} onClose={onClose} say={() => {}} />);
  return { onOpen, onClose };
};

describe('Library', () => {
  it('says the list is empty until something is saved', () => {
    setup();
    expect(screen.getByText(/Пока пусто/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Сохранить «Черновик»/ }));
    expect(screen.queryByText(/Пока пусто/)).not.toBeInTheDocument();
    expect(listBeats()).toHaveLength(1);
  });

  it('deletes a beat only after asking', () => {
    saveBeat(newSong('Старый'));
    setup();
    const confirm = vi.spyOn(window, 'confirm').mockReturnValueOnce(false).mockReturnValueOnce(true);
    fireEvent.click(screen.getByRole('button', { name: 'Удалить «Старый»' }));
    expect(listBeats()).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Удалить «Старый»' }));
    expect(listBeats()).toHaveLength(0);
    expect(confirm).toHaveBeenCalledTimes(2);
  });

  it('opens a saved beat, and closes on Escape or a press outside', () => {
    saveBeat(newSong('Мой'));
    const { onOpen, onClose } = setup();
    fireEvent.click(screen.getByRole('button', { name: /^Мой/ }));
    expect(onOpen.mock.calls[0][0].name).toBe('Мой');
    fireEvent.keyDown(window, { key: 'Escape' });
    fireEvent.pointerDown(document.body);
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

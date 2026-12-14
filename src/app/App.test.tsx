import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { encodeSong } from '@/music/codec';
import { edit } from '@/music/edit';
import { newSong } from '@/music/kit';
import { FakeAudioContext } from '@/test/fakeAudio';
import { App } from './App';

beforeEach(() => {
  vi.stubGlobal('AudioContext', FakeAudioContext);
  localStorage.clear();
  location.hash = '';
});

const pad = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}:`) });

describe('App', () => {
  it('starts on a preset beat the first time', () => {
    render(<App />);
    expect(screen.getByLabelText('Название бита')).toHaveValue('Хаус');
    expect(pad('Бочка, шаг 1')).toHaveAttribute('aria-pressed', 'true');
  });

  it('opens a beat from a link and then tidies the address', async () => {
    const song = edit(edit(newSong('Из ссылки'), { type: 'step', track: 'rim', step: 6, vel: 2 }), {
      type: 'bpm',
      bpm: 97,
    });
    location.hash = `#b=${encodeSong(song)}`;
    render(<App />);
    expect(screen.getByLabelText('Название бита')).toHaveValue('Из ссылки');
    expect(pad('Римшот, шаг 7')).toHaveAccessibleName('Римшот, шаг 7: акцент');
    expect(screen.getByRole('slider', { name: 'Темп' })).toHaveAttribute('aria-valuenow', '97');
    expect(screen.getByText('Открыт бит по ссылке: «Из ссылки»')).toBeInTheDocument();
    await waitFor(() => expect(location.hash).toBe(''));
  });

  it('undoes and redoes with the keys and the buttons', () => {
    render(<App />);
    fireEvent.pointerDown(pad('Том, шаг 3'), { button: 0, pointerId: 1 });
    fireEvent.pointerUp(pad('Том, шаг 3'), { pointerId: 1 });
    expect(pad('Том, шаг 3')).toHaveAttribute('aria-pressed', 'true');
    fireEvent.keyDown(window, { code: 'KeyZ', ctrlKey: true });
    expect(pad('Том, шаг 3')).toHaveAttribute('aria-pressed', 'false');
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(pad('Том, шаг 3')).toHaveAttribute('aria-pressed', 'true');
  });

  it('switches patterns with the bank and the bracket keys', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: /^Паттерн C/ }));
    expect(screen.getByRole('region', { name: 'Паттерн C' })).toBeInTheDocument();
    fireEvent.keyDown(window, { code: 'BracketRight' });
    expect(screen.getByRole('region', { name: 'Паттерн D' })).toBeInTheDocument();
  });

  it('copies a link to the beat', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.assign(navigator, { clipboard: { writeText } });
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Скопировать ссылку на бит' }));
    await screen.findByText('Ссылка на бит скопирована');
    expect(writeText.mock.calls[0][0]).toMatch(/#b=[\w-]+$/);
  });

  it('saves a beat to the library and opens a preset from it', () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Библиотека битов' }));
    const card = screen.getByRole('dialog', { name: 'Библиотека битов' });
    fireEvent.click(within(card).getByRole('button', { name: /Сохранить «Хаус»/ }));
    expect(within(card).getByRole('button', { name: /^Хаус.*уд\/мин/ })).toBeInTheDocument();
    fireEvent.click(within(card).getByRole('button', { name: 'Хип-хоп 90' }));
    expect(screen.getByLabelText('Название бита')).toHaveValue('Хип-хоп');
    expect(screen.queryByRole('dialog', { name: 'Библиотека битов' })).not.toBeInTheDocument();
  });

  it('shows the key card on «?»', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: '?', code: 'Slash', shiftKey: true });
    expect(screen.getByRole('dialog', { name: 'Памятка по клавишам' })).toBeInTheDocument();
  });

  it('says so when the browser cannot make sound', async () => {
    vi.stubGlobal('AudioContext', undefined);
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Бочка' }));
    await screen.findByText(/не умеет играть звук/);
  });
});

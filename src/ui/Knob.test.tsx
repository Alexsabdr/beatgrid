import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Knob } from './Knob';

const setup = (value = 0.5) => {
  const onChange = vi.fn();
  const onCommit = vi.fn();
  render(
    <Knob
      label="Громкость"
      value={value}
      min={0}
      max={1}
      reset={0.8}
      format={(v) => `${Math.round(v * 100)}%`}
      onChange={onChange}
      onCommit={onCommit}
    />,
  );
  return { onChange, onCommit, dial: screen.getByRole('slider', { name: 'Громкость' }) };
};

describe('Knob', () => {
  it('reads as a slider with its value in words', () => {
    const { dial } = setup();
    expect(dial).toHaveAttribute('aria-valuetext', '50%');
  });

  it('steps with arrows, jumps with Home and End, and ends the turn each time', () => {
    const { dial, onChange, onCommit } = setup();
    fireEvent.keyDown(dial, { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(0.51);
    fireEvent.keyDown(dial, { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(onCommit).toHaveBeenCalledTimes(2);
  });

  it('turns right when dragged up and resets on double click', () => {
    const { dial, onChange } = setup();
    fireEvent.pointerDown(dial, { clientY: 200, pointerId: 1 });
    fireEvent.pointerMove(dial, { clientY: 160, pointerId: 1 });
    expect(onChange).toHaveBeenLastCalledWith(0.75);
    fireEvent.pointerUp(dial, { pointerId: 1 });
    fireEvent.doubleClick(dial);
    expect(onChange).toHaveBeenLastCalledWith(0.8);
  });

  it('does not report a value it already has', () => {
    const { dial, onChange } = setup(1);
    fireEvent.keyDown(dial, { key: 'ArrowUp' });
    expect(onChange).not.toHaveBeenCalled();
  });
});

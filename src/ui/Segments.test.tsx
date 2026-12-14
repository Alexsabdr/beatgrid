import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Segments } from './Segments';

const lit = (container: HTMLElement) =>
  [...container.querySelectorAll('svg')].map((svg) => svg.querySelectorAll('.seg-on').length);

describe('Segments', () => {
  it('lights the right number of segments for each figure', () => {
    const { container } = render(<Segments text="0123456789" />);
    expect(lit(container)).toEqual([6, 2, 5, 5, 4, 5, 6, 3, 7, 6]);
  });

  it('shows pattern letters and blanks, and keeps the unlit segments', () => {
    const { container } = render(<Segments text="A b" />);
    expect(lit(container)).toEqual([6, 0, 5]);
    expect(container.querySelectorAll('.seg-off')).toHaveLength(7 * 3 - 11);
  });

  it('can be read as one label', () => {
    const { getByRole } = render(<Segments text="124" label="Темп 124" />);
    expect(getByRole('img', { name: 'Темп 124' })).toBeInTheDocument();
  });
});

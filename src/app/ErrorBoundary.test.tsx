import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Broken(): never {
  throw new Error('сломалось');
}

describe('ErrorBoundary', () => {
  it('shows a way out instead of a blank page', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Машина заглохла');
    expect(screen.getByRole('button', { name: 'Чистый лист' })).toBeInTheDocument();
  });
});

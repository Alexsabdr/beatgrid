import { Component, type ReactNode } from 'react';

/**
 * If a panel throws, the page says so instead of going blank. The open beat is saved on every edit, so a
 * reload brings it back; a beat that itself breaks the screen can be thrown away for a clean machine.
 */
export class ErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };

  static getDerivedStateFromError(error: Error) {
    return { error };
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        style={{
          display: 'grid',
          placeContent: 'center',
          gap: 12,
          minHeight: '100vh',
          padding: 24,
          textAlign: 'center',
        }}
      >
        <h1 style={{ margin: 0, fontSize: 22 }}>Машина заглохла</h1>
        <p style={{ margin: 0, color: 'var(--ink-soft)', maxWidth: '46ch' }}>
          Бит сохранён в браузере. Обновите страницу — он вернётся. Если ошибка повторяется, начните с чистого листа:
          сохранённые в библиотеке биты останутся.
        </p>
        <code style={{ font: '12px var(--mono)', color: 'var(--ink-faint)' }}>{this.state.error.message}</code>
        <p style={{ margin: 0, display: 'flex', gap: 16, justifyContent: 'center' }}>
          <button type="button" onClick={() => location.reload()}>
            Обновить
          </button>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem('beatgrid.working');
              location.hash = '';
              location.reload();
            }}
          >
            Чистый лист
          </button>
        </p>
      </div>
    );
  }
}

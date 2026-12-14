import styles from './Toast.module.css';

/** A one-line message at the bottom; read out by screen readers as it appears. */
export function Toast({ text }: { text: string | null }) {
  return (
    <div className={styles.toast} role="status" aria-live="polite" data-shown={text ? true : undefined}>
      {text}
    </div>
  );
}

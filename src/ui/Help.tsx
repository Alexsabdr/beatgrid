import { useEffect, useRef } from 'react';
import styles from './Help.module.css';

const KEYS: [string, string][] = [
  ['Пробел', 'Пуск и стоп'],
  ['1 … 8', 'Сыграть дорожку; при записи удар ложится на ближайший шаг'],
  ['Shift + 1 … 8', 'То же с акцентом'],
  ['Alt + 1 … 8', 'Заглушить дорожку и вернуть'],
  ['R, Esc', 'Запись и её остановка'],
  ['K', 'Метроном'],
  ['[ и ]', 'Предыдущий и следующий паттерн'],
  ['Ctrl+Z, Ctrl+Shift+Z', 'Отменить, повторить'],
  ['Ctrl+S', 'Сохранить бит в библиотеку'],
  ['Ctrl+C, Ctrl+V', 'Скопировать паттерн и вставить в открытый'],
  ['Стрелки', 'Ходить по клавишам шагов'],
  ['Enter, A', 'Включить шаг, сделать акцентом'],
  ['Правая кнопка, Shift+щелчок', 'Акцент мышью'],
  ['Протяжка, Shift+протяжка', 'Рисовать или стирать шаги подряд, рисовать акцентами'],
  ['Alt+щелчок по паттерну', 'Скопировать открытый паттерн туда'],
  ['Shift+щелчок по паттерну', 'В режиме песни — дописать его в конец'],
  ['Двойной щелчок по крутилке', 'Вернуть как было'],
  ['?', 'Эта памятка'],
];

/** The keys, printed like the reference card glued under a machine's lid. */
export function Help({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (typeof el.showModal === 'function') el.showModal();
    else el.setAttribute('open', '');
  }, []);

  return (
    <dialog
      ref={dialog}
      className={styles.help}
      aria-labelledby="help-title"
      onClose={onClose}
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className={styles.sheet}>
        <h2 id="help-title">Памятка по клавишам</h2>
        <dl>
          {KEYS.map(([keys, what]) => (
            <div key={keys}>
              <dt>{keys}</dt>
              <dd>{what}</dd>
            </div>
          ))}
        </dl>
        <button type="button" className={styles.close} onClick={onClose}>
          Понятно
        </button>
      </div>
    </dialog>
  );
}

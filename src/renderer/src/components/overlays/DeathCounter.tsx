import React from 'react';
import { useApi, apiDelete, apiPost } from '../../hooks/useApi';
import { useWebSocket } from '../../hooks/useWebSocket';
import { useToast } from '../../contexts/ToastContext';

/** The death counter's row: where it stands, one more, one back, and to zero. */
export default function DeathCounter() {
  const { toast } = useToast();
  const { data, refetch } = useApi<{ count: number }>('/deaths');
  // Every change is broadcast, the hotkey's and these buttons' alike.
  useWebSocket((event) => { if (event === 'deaths-changed') refetch(); });
  const count = data?.count ?? 0;

  const step = async (by: 1 | -1) => {
    if (!await apiPost('/deaths', { by })) toast.error('Nicht gezählt');
  };
  const reset = async () => {
    if (!window.confirm(`Den Deathcounter auf 0 setzen? Der Stand von ${count} geht verloren.`)) return;
    if (!await apiDelete('/deaths')) toast.error('Zurücksetzen fehlgeschlagen');
  };

  return (
    <div className="chat-box-row">
      <div className="ovl-box-text"><b>Stand: {data ? count : '…'}</b><span>F9 zählt hoch, Umschalt+F9 nimmt einen zurück.</span></div>
      <div className="ovl-deaths">
        <button type="button" className="card-secondary" aria-label="Einen Tod zurücknehmen" disabled={count === 0} onClick={() => step(-1)}>−</button>
        <button type="button" className="card-secondary" aria-label="Einen Tod dazuzählen" onClick={() => step(1)}>+</button>
        <button type="button" className="card-secondary" disabled={count === 0} onClick={reset}>Auf 0 setzen</button>
      </div>
    </div>
  );
}

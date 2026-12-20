'use client';

import { useRef, useState } from 'react';
import { FlauraState } from '@/types/flaura';
import { normalizeState } from '@/lib/state';

interface BackupModalProps {
  state: FlauraState;
  onRestore: (next: FlauraState) => void;
  onClose: () => void;
}

export function BackupModal({ state, onRestore, onClose }: BackupModalProps) {
  const [restoreText, setRestoreText] = useState('');
  const [copyNote, setCopyNote] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const exportRef = useRef<HTMLTextAreaElement>(null);

  const exportJson = JSON.stringify(state);

  const handleCopy = async () => {
    exportRef.current?.select();
    try {
      await navigator.clipboard.writeText(exportJson);
      setCopyNote('Copied ✓');
    } catch {
      setCopyNote('Text selected: press Ctrl+C (or Cmd+C)');
    }
  };

  const handleRestore = () => {
    try {
      const parsed = JSON.parse(restoreText);
      if (
        !Array.isArray(parsed.projects) ||
        !Array.isArray(parsed.tasks) ||
        !Array.isArray(parsed.habits)
      ) {
        throw new Error('Invalid backup structure');
      }
      onRestore(normalizeState(parsed));
      onClose();
    } catch {
      setErrorMsg(
        'That does not look like a valid backup. Copy the whole text again.'
      );
    }
  };

  return (
    <div
      className="modal"
      style={{ zIndex: 30 }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet">
        <b>Backup / Restore</b>
        <div className="meta">
          Move your data between sites or devices: copy the text below, open the
          other site, and paste it into Restore there.
        </div>
        <h4>Your data</h4>
        <textarea
          ref={exportRef}
          className="rep"
          readOnly
          value={exportJson}
        />
        <div className="row">
          <button type="button" className="btn sm" onClick={handleCopy}>
            Copy
          </button>
          <span className="meta">{copyNote}</span>
        </div>
        <h4>Restore (replaces the data on this site)</h4>
        <textarea
          className="rep"
          placeholder="Paste backup text here"
          value={restoreText}
          onChange={(e) => setRestoreText(e.target.value)}
        />
        {errorMsg && (
          <div className="meta" style={{ color: 'var(--c1)' }}>
            {errorMsg}
          </div>
        )}
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn ghost sm" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn sm" onClick={handleRestore}>
            Restore
          </button>
        </div>
      </div>
    </div>
  );
}

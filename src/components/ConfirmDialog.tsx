'use client';

import { useEffect, useRef, useState } from 'react';

interface ConfirmDialogProps {
  message: string;
  initialValue?: string | null;
  onConfirm: (value?: string) => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  message,
  initialValue = null,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const isConfirmOnly = initialValue === null;
  const [val, setVal] = useState(initialValue ?? '');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!isConfirmOnly) {
      inputRef.current?.focus();
    }
  }, [isConfirmOnly]);

  const submit = () => {
    if (isConfirmOnly) {
      onConfirm();
    } else {
      const trimmed = val.trim();
      if (trimmed) onConfirm(trimmed);
      else onCancel();
    }
  };

  return (
    <div
      className="modal"
      style={{ zIndex: 30, alignItems: 'center' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onCancel();
      }}
    >
      <div className="sheet" style={{ maxWidth: 360 }}>
        <div>{message}</div>
        {!isConfirmOnly && (
          <input
            ref={inputRef}
            value={val}
            onChange={(e) => setVal(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') submit();
              if (e.key === 'Escape') onCancel();
            }}
          />
        )}
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="btn ghost sm" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="btn sm" onClick={submit}>
            {isConfirmOnly ? 'Confirm' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useState } from 'react';
import { Project } from '@/types/flaura';
import { PROJECT_COLORS } from '@/lib/state';

interface ProjectModalProps {
  project: Project;
  onSave: (name: string, color: string) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function ProjectModal({
  project,
  onSave,
  onDelete,
  onClose,
}: ProjectModalProps) {
  const [name, setName] = useState(project.name);
  const [color, setColor] = useState(project.color);

  const handleSave = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    onSave(trimmed, color);
  };

  return (
    <div
      className="modal"
      style={{ zIndex: 30, alignItems: 'center' }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet" style={{ maxWidth: 380 }}>
        <b>Edit project</b>
        <label className="f">
          Name
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSave();
            }}
          />
        </label>
        <div className="meta">Colour</div>
        <div className="row">
          {PROJECT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`sw ${c === color ? 'on' : ''}`}
              style={{ background: c }}
              title={c}
              onClick={() => setColor(c)}
            />
          ))}
          <input
            type="color"
            value={/^#[0-9a-f]{6}$/i.test(color) ? color : '#5f7a3a'}
            onChange={(e) => setColor(e.target.value)}
            style={{ width: 42, height: 32, padding: 2 }}
            title="Custom colour"
          />
        </div>
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <button type="button" className="btn ghost sm" onClick={onDelete}>
            🗑 Delete project
          </button>
          <span className="row">
            <button type="button" className="btn ghost sm" onClick={onClose}>
              Cancel
            </button>
            <button type="button" className="btn sm" onClick={handleSave}>
              Save
            </button>
          </span>
        </div>
      </div>
    </div>
  );
}

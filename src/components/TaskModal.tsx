'use client';

import { useState } from 'react';
import { Project, Quadrant, Task } from '@/types/flaura';
import {
  applyTaskProgress,
  QUADRANTS,
  REPEAT_TAGS,
  taskTimeSpent,
  uid,
} from '@/lib/state';
import { DatePicker } from './DatePicker';

interface TaskModalProps {
  task: Task;
  projects: Project[];
  onUpdate: (updated: Task) => void;
  onDelete: () => void;
  onClose: () => void;
}

export function TaskModal({
  task,
  projects,
  onUpdate,
  onDelete,
  onClose,
}: TaskModalProps) {
  const [newSub, setNewSub] = useState('');
  const [newSubTime, setNewSubTime] = useState('');
  const [docName, setDocName] = useState('');
  const [docUrl, setDocUrl] = useState('');

  const totalSpent = taskTimeSpent(task);
  const estNum = Number(task.est) || 0;

  const patch = (partial: Partial<Task>) => {
    onUpdate({ ...task, ...partial });
  };

  const toggleDone = (checked: boolean) => {
    onUpdate(
      applyTaskProgress(task, checked ? 100 : Math.min(task.prog, 90))
    );
  };

  const changeProgress = (val: string) => {
    onUpdate(applyTaskProgress(task, val));
  };

  const toggleTag = (tag: string, checked: boolean) => {
    const next = checked
      ? Array.from(new Set([...task.tags, tag]))
      : task.tags.filter((t) => t !== tag);
    patch({ tags: next });
  };

  const addSubtask = () => {
    const text = newSub.trim();
    if (!text) return;
    patch({
      subs: [
        ...task.subs,
        { id: uid(), text, done: false, timeSpent: newSubTime },
      ],
    });
    setNewSub('');
    setNewSubTime('');
  };

  const addDoc = () => {
    const url = docUrl.trim();
    if (!url) return;
    const name = docName.trim() || url;
    patch({ docs: [...task.docs, { id: uid(), name, url }] });
    setDocName('');
    setDocUrl('');
  };

  return (
    <div
      className="modal"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="sheet">
        <div className="row">
          <input
            value={task.title}
            onChange={(e) => patch({ title: e.target.value })}
            onBlur={(e) => {
              if (!e.target.value.trim()) patch({ title: task.title || 'Untitled' });
            }}
            style={{ flex: 1, fontWeight: 600 }}
            aria-label="Task title"
          />
          <button type="button" className="x" onClick={onClose}>
            ✕
          </button>
        </div>

        <textarea
          placeholder="Description"
          rows={3}
          value={task.desc}
          onChange={(e) => patch({ desc: e.target.value })}
        />

        <div className="row">
          <select
            value={task.project}
            onChange={(e) => patch({ project: e.target.value })}
            style={{ flex: 1 }}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={task.q}
            onChange={(e) => patch({ q: e.target.value as Quadrant })}
            style={{ flex: 1 }}
          >
            {(Object.entries(QUADRANTS) as [Quadrant, [string, string]][]).map(
              ([k, v]) => (
                <option key={k} value={k}>
                  {v[1]}
                </option>
              )
            )}
          </select>
        </div>

        <div className="row">
          <span className="meta">Repeat (pick any):</span>
          {REPEAT_TAGS.map((tag) => (
            <label key={tag} className="chip tg">
              <input
                type="checkbox"
                checked={task.tags.includes(tag)}
                onChange={(e) => toggleTag(tag, e.target.checked)}
              />
              {tag}
            </label>
          ))}
        </div>

        {Number(task.est) > 4 && (
          <div className="meta" style={{ color: 'var(--c1)' }}>
            ⚠ Long task ({task.est}h): consider splitting it into subtasks.
          </div>
        )}

        <div className="row">
          <label className="f">
            Estimate (h)
            <input
              type="number"
              min="0"
              step="0.5"
              placeholder="optional"
              value={task.est}
              onChange={(e) => patch({ est: e.target.value })}
            />
          </label>
          <label className="f">
            Progress %
            <input
              type="number"
              min="0"
              max="100"
              value={task.prog}
              onChange={(e) => changeProgress(e.target.value)}
            />
          </label>
          <label className="f">
            Start
            <DatePicker
              value={task.start}
              onChange={(start) => patch({ start })}
            />
          </label>
          <label className="f">
            Deadline
            <DatePicker
              value={task.due}
              onChange={(due) => patch({ due })}
            />
          </label>
        </div>

        {(estNum > 0 || totalSpent > 0) && (
          <div
            className="row meta"
            style={{
              justifyContent: 'space-between',
              padding: '6px 10px',
              borderRadius: 10,
              background: 'var(--bg)',
              border: '1px solid var(--line)',
            }}
          >
            <span>
              Time estimated: <b>{estNum}h</b>
            </span>
            <span>
              Time spent (subtasks): <b>{totalSpent}h</b>
            </span>
            {estNum > 0 && (
              <span
                style={{
                  color: totalSpent > estNum ? 'var(--c1)' : 'var(--c2)',
                  fontWeight: 600,
                }}
              >
                {totalSpent > estNum
                  ? `+${Math.round((totalSpent - estNum) * 100) / 100}h over`
                  : totalSpent === estNum
                    ? 'On estimate ✓'
                    : `${Math.round((estNum - totalSpent) * 100) / 100}h remaining`}
              </span>
            )}
          </div>
        )}

        <label className="li">
          <input
            type="checkbox"
            checked={task.done}
            onChange={(e) => toggleDone(e.target.checked)}
          />
          <span>Mark task as done</span>
        </label>

        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h4 style={{ margin: 0 }}>Subtasks</h4>
          <span className="meta">Total spent: <b>{totalSpent}h</b></span>
        </div>
        {task.subs.length ? (
          task.subs.map((s) => (
            <div key={s.id} className={`li ${s.done ? 'd' : ''}`}>
              <input
                type="checkbox"
                checked={s.done}
                onChange={(e) =>
                  patch({
                    subs: task.subs.map((x) =>
                      x.id === s.id ? { ...x, done: e.target.checked } : x
                    ),
                  })
                }
              />
              <input
                value={s.text}
                onChange={(e) =>
                  patch({
                    subs: task.subs.map((x) =>
                      x.id === s.id ? { ...x, text: e.target.value } : x
                    ),
                  })
                }
                style={{
                  flex: 1,
                  textDecoration: s.done ? 'line-through' : undefined,
                  color: s.done ? 'var(--mut)' : undefined,
                }}
                aria-label="Subtask"
              />
              <label className="h-time-wrap meta" title="Time spent (hours)">
                <input
                  type="number"
                  min="0"
                  step="0.25"
                  placeholder="0"
                  className="h-time-in"
                  value={s.timeSpent ?? ''}
                  onChange={(e) =>
                    patch({
                      subs: task.subs.map((x) =>
                        x.id === s.id ? { ...x, timeSpent: e.target.value } : x
                      ),
                    })
                  }
                  aria-label="Subtask time spent (hours)"
                />
                <span>h</span>
              </label>
              <button
                type="button"
                className="x"
                onClick={() =>
                  patch({ subs: task.subs.filter((x) => x.id !== s.id) })
                }
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <div className="empty">No subtasks yet</div>
        )}
        <div className="row">
          <input
            placeholder="Add subtask"
            value={newSub}
            onChange={(e) => setNewSub(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSubtask();
              }
            }}
            style={{ flex: 1 }}
          />
          <input
            type="number"
            min="0"
            step="0.25"
            placeholder="Spent (h)"
            title="Time spent on subtask (hours)"
            value={newSubTime}
            onChange={(e) => setNewSubTime(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addSubtask();
              }
            }}
            style={{ width: 96 }}
          />
          <button type="button" className="btn sm" onClick={addSubtask}>
            Add
          </button>
        </div>

        <h4>Documents</h4>
        {task.docs.length ? (
          task.docs.map((x) => (
            <div key={x.id} className="li">
              <input
                value={x.name}
                onChange={(e) =>
                  patch({
                    docs: task.docs.map((d) =>
                      d.id === x.id ? { ...d, name: e.target.value } : d
                    ),
                  })
                }
                style={{ flex: 1 }}
                aria-label="Document name"
              />
              <input
                value={x.url}
                onChange={(e) =>
                  patch({
                    docs: task.docs.map((d) =>
                      d.id === x.id ? { ...d, url: e.target.value } : d
                    ),
                  })
                }
                style={{ flex: 2 }}
                aria-label="Link"
              />
              {/^https?:\/\//i.test(x.url) && (
                <a
                  href={x.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Open link"
                >
                  ↗
                </a>
              )}
              <button
                type="button"
                className="x"
                onClick={() =>
                  patch({ docs: task.docs.filter((d) => d.id !== x.id) })
                }
              >
                ✕
              </button>
            </div>
          ))
        ) : (
          <div className="empty">No documents linked</div>
        )}
        <div className="row">
          <input
            placeholder="Name"
            value={docName}
            onChange={(e) => setDocName(e.target.value)}
            style={{ flex: 1 }}
          />
          <input
            placeholder="Link (https://…)"
            value={docUrl}
            onChange={(e) => setDocUrl(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addDoc();
              }
            }}
            style={{ flex: 2 }}
          />
          <button type="button" className="btn sm" onClick={addDoc}>
            Add
          </button>
        </div>

        <div
          className="row"
          style={{ justifyContent: 'space-between', marginTop: 8 }}
        >
          <button type="button" className="btn ghost sm" onClick={onDelete}>
            Delete task
          </button>
          <button type="button" className="btn" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

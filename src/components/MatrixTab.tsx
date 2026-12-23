'use client';

import { useState } from 'react';
import { FlauraState, Project, Quadrant, Task } from '@/types/flaura';
import { today } from '@/lib/dates';
import {
  estClass,
  PROJECT_COLORS,
  projectColor,
  projectName,
  QUADRANTS,
  REPEAT_TAGS,
  taskTimeSpent,
  uid,
} from '@/lib/state';
import { DatePicker } from './DatePicker';

interface MatrixTabProps {
  state: FlauraState;
  selectedProject: string;
  onSelectProject: (id: string) => void;
  onOpenTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddTask: (task: Task) => void;
  onUpdateTask: (task: Task) => void;
  onMoveTask: (taskId: string, q: Quadrant) => void;
  onAddProject: () => void;
  onEditProject: (project: Project) => void;
  onDeleteProject: (id: string) => void;
}

export function MatrixTab({
  state,
  selectedProject,
  onSelectProject,
  onOpenTask,
  onDeleteTask,
  onAddTask,
  onUpdateTask,
  onMoveTask,
  onAddProject,
  onEditProject,
  onDeleteProject,
}: MatrixTabProps) {
  const [title, setTitle] = useState('');
  const [project, setProject] = useState('');
  const [q, setQ] = useState<Quadrant>('q1');
  const [due, setDue] = useState('');
  const [desc, setDesc] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [est, setEst] = useState('');

  const activeProjId =
    project ||
    (selectedProject !== 'all' ? selectedProject : state.projects[0]?.id || 'p1');

  const filteredTasks = state.tasks.filter(
    (t) => selectedProject === 'all' || t.project === selectedProject
  );
  const todoTasks = filteredTasks.filter((t) => !t.done);
  const doneTasks = filteredTasks
    .filter((t) => t.done)
    .sort((a, b) => (b.doneAt || '').localeCompare(a.doneAt || ''));

  const handleAdd = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask({
      id: uid(),
      title: trimmed,
      desc,
      project: activeProjId,
      q,
      done: false,
      subs: [],
      docs: [],
      prog: 0,
      start: today(),
      due,
      doneAt: '',
      log: [],
      tags,
      est,
    });
    setTitle('');
    setDesc('');
    setDue('');
    setTags([]);
    setEst('');
  };

  const toggleTag = (tag: string, checked: boolean) => {
    setTags((prev) =>
      checked ? Array.from(new Set([...prev, tag])) : prev.filter((x) => x !== tag)
    );
  };

  const currentProjectObj = state.projects.find((x) => x.id === selectedProject);

  const renderTaskCard = (t: Task, isDoneSection: boolean) => {
    const col = projectColor(state.projects, t.project);
    const subTotal = t.subs.length;
    const subDone = t.subs.filter((s) => s.done).length;
    const spent = taskTimeSpent(t);
    const estNum = Number(t.est) || 0;
    return (
      <div
        key={t.id}
        className={`task ${t.done ? 'done' : ''} ${isDoneSection ? '' : estClass(t)}`}
        draggable={!isDoneSection}
        onDragStart={(e) => {
          if (!isDoneSection) e.dataTransfer.setData('text/plain', t.id);
        }}
        onClick={() => onOpenTask(t.id)}
        style={{
          border: `2px solid ${col}`,
          borderLeftWidth: 7,
          background: `color-mix(in srgb, ${col} 13%, var(--card))`,
        }}
      >
        <div className="crow">
          <div className="t">{t.title}</div>
          <span className="td-act">
            <button
              type="button"
              className="x"
              title="Edit task"
              onClick={(e) => {
                e.stopPropagation();
                onOpenTask(t.id);
              }}
            >
              ✎
            </button>
            <button
              type="button"
              className="x"
              title="Delete task"
              onClick={(e) => {
                e.stopPropagation();
                onDeleteTask(t.id);
              }}
            >
              ✕
            </button>
          </span>
        </div>
        <div className="meta">
          {isDoneSection && <span className="tag">{QUADRANTS[t.q][0]}</span>}
          {t.tags.map((g) => (
            <span key={g} className="tag">
              {g}
            </span>
          ))}
          <span
            style={{
              background: col,
              color: '#fff',
              padding: '0 8px',
              borderRadius: 99,
            }}
          >
            {projectName(state.projects, t.project)}
          </span>
          {(estNum > 0 || spent > 0) && (
            <span
              style={{
                color: estNum > 0 && spent > estNum ? 'var(--c1)' : undefined,
              }}
              title="Time spent / Time estimated"
            >
              ⏱ {spent > 0 && estNum > 0 ? `${spent}h / ${estNum}h` : spent > 0 ? `${spent}h spent` : `${estNum}h`}
            </span>
          )}
          {subTotal > 0 && (
            <span>
              {subDone}/{subTotal} subtasks
            </span>
          )}
          {t.docs.length > 0 && <span>📎 {t.docs.length}</span>}
          {isDoneSection && t.doneAt ? (
            <span>✓ {t.doneAt.slice(5)}</span>
          ) : (
            t.due && <span>⏰ {t.due.slice(5)}</span>
          )}
          <span>{t.prog}%</span>
        </div>
        {t.subs.length > 0 && (
          <ul
            className="task-subs"
            onClick={(e) => e.stopPropagation()}
          >
            {t.subs.map((s) => (
              <li key={s.id} className={`task-sub ${s.done ? 'd' : ''}`}>
                <label className="task-sub-label">
                  <input
                    type="checkbox"
                    checked={s.done}
                    onChange={(e) =>
                      onUpdateTask({
                        ...t,
                        subs: t.subs.map((x) =>
                          x.id === s.id ? { ...x, done: e.target.checked } : x
                        ),
                      })
                    }
                  />
                  <span className="task-sub-text">{s.text}</span>
                  {Number(s.timeSpent) > 0 && (
                    <span className="task-sub-time">{s.timeSpent}h</span>
                  )}
                </label>
              </li>
            ))}
          </ul>
        )}
        <div className="bar">
          <i style={{ width: `${t.prog}%` }} />
        </div>
      </div>
    );
  };

  return (
    <>
      <div className="projbar">
        <button
          type="button"
          className={`chip ${selectedProject === 'all' ? 'on' : ''}`}
          onClick={() => onSelectProject('all')}
        >
          All projects
        </button>
        {state.projects.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`chip ${selectedProject === p.id ? 'on' : ''}`}
            onClick={() => onSelectProject(p.id)}
          >
            <i
              className="dot"
              style={{
                background: p.color || PROJECT_COLORS[0],
                marginRight: 6,
              }}
            />
            {p.name}
          </button>
        ))}
        <button type="button" className="btn ghost sm" onClick={onAddProject}>
          + Project
        </button>
        {selectedProject !== 'all' && currentProjectObj && (
          <>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => onEditProject(currentProjectObj)}
            >
              ✎ Edit project
            </button>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => onDeleteProject(selectedProject)}
            >
              🗑 Delete
            </button>
          </>
        )}
      </div>

      <div className="add">
        <input
          placeholder="New task title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAdd();
          }}
        />
        <select
          value={activeProjId}
          onChange={(e) => setProject(e.target.value)}
        >
          {state.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select value={q} onChange={(e) => setQ(e.target.value as Quadrant)}>
          {(Object.entries(QUADRANTS) as [Quadrant, [string, string]][]).map(
            ([k, v]) => (
              <option key={k} value={k}>
                {v[1]}
              </option>
            )
          )}
        </select>
        <DatePicker value={due} onChange={setDue} title="Deadline" />
        <button type="button" className="btn" onClick={handleAdd}>
          Add task
        </button>
        <textarea
          placeholder="Describe the task (optional)"
          value={desc}
          onChange={(e) => setDesc(e.target.value)}
        />
        <div className="tagrow">
          <span className="meta">Repeat (pick any):</span>
          {REPEAT_TAGS.map((tag) => (
            <label key={tag} className="chip tg">
              <input
                type="checkbox"
                checked={tags.includes(tag)}
                onChange={(e) => toggleTag(tag, e.target.checked)}
              />
              {tag}
            </label>
          ))}
          <input
            type="number"
            min="0"
            step="0.5"
            placeholder="Estimate (hours, optional)"
            style={{ width: 190 }}
            value={est}
            onChange={(e) => setEst(e.target.value)}
          />
        </div>
      </div>

      <div className="matrix-subhead">
        <h3>Tasks to do</h3>
        <span className="meta">{todoTasks.length} remaining</span>
      </div>

      <div className="axis">
        {(Object.entries(QUADRANTS) as [Quadrant, [string, string]][]).map(
          ([k, v]) => {
            const quadTasks = todoTasks.filter((t) => t.q === k);
            return (
              <div
                key={k}
                className={`quad ${k}`}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const taskId = e.dataTransfer.getData('text/plain');
                  if (taskId) onMoveTask(taskId, k);
                }}
              >
                <h3>{v[0]}</h3>
                <small>{v[1]}</small>
                {quadTasks.length ? (
                  quadTasks.map((t) => renderTaskCard(t, false))
                ) : (
                  <div className="empty">Drop tasks here</div>
                )}
              </div>
            );
          }
        )}
      </div>

      <div className="panel matrix-done-panel">
        <div className="matrix-subhead" style={{ marginTop: 0 }}>
          <h3>Tasks done</h3>
          <span className="meta">{doneTasks.length} completed</span>
        </div>
        {doneTasks.length ? (
          <div className="done-grid">
            {doneTasks.map((t) => renderTaskCard(t, true))}
          </div>
        ) : (
          <div className="empty">No completed tasks yet.</div>
        )}
      </div>
    </>
  );
}

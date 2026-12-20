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

      <div className="axis">
        {(Object.entries(QUADRANTS) as [Quadrant, [string, string]][]).map(
          ([k, v]) => {
            const quadTasks = filteredTasks.filter((t) => t.q === k);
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
                  quadTasks.map((t) => {
                    const col = projectColor(state.projects, t.project);
                    const subTotal = t.subs.length;
                    const subDone = t.subs.filter((s) => s.done).length;
                    return (
                      <div
                        key={t.id}
                        className={`task ${t.done ? 'done' : ''} ${estClass(t)}`}
                        draggable
                        onDragStart={(e) =>
                          e.dataTransfer.setData('text/plain', t.id)
                        }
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
                          {t.est !== '' && Number(t.est) > 0 && (
                            <span>⏱ {t.est}h</span>
                          )}
                          {subTotal > 0 && (
                            <span>
                              {subDone}/{subTotal} subtasks
                            </span>
                          )}
                          {t.docs.length > 0 && <span>📎 {t.docs.length}</span>}
                          {t.due && <span>⏰ {t.due.slice(5)}</span>}
                          <span>{t.prog}%</span>
                        </div>
                        <div className="bar">
                          <i style={{ width: `${t.prog}%` }} />
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty">Drop tasks here</div>
                )}
              </div>
            );
          }
        )}
      </div>
    </>
  );
}

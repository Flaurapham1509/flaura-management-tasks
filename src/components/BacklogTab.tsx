'use client';

import { useState } from 'react';
import { FlauraState, Task } from '@/types/flaura';
import {
  applyTaskProgress,
  estClass,
  projectColor,
  projectName,
  QUADRANT_INDEX,
  QUADRANTS,
  statusOf,
  taskTimeSpent,
} from '@/lib/state';
import { DatePicker } from './DatePicker';

interface BacklogTabProps {
  state: FlauraState;
  onOpenTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onUpdateTask: (task: Task) => void;
}

export function BacklogTab({
  state,
  onOpenTask,
  onDeleteTask,
  onUpdateTask,
}: BacklogTabProps) {
  const [projFilter, setProjFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [freqFilter, setFreqFilter] = useState('all');

  const tasks = state.tasks;
  const avg = tasks.length
    ? Math.round(tasks.reduce((a, t) => a + t.prog, 0) / tasks.length)
    : 0;

  const filtered = tasks
    .filter(
      (t) =>
        (projFilter === 'all' || t.project === projFilter) &&
        (statusFilter === 'all' || statusOf(t) === statusFilter) &&
        (freqFilter === 'all' ||
          (freqFilter === 'none'
            ? !t.tags.length
            : t.tags.includes(freqFilter)))
    )
    .sort(
      (a, b) =>
        Number(a.done) - Number(b.done) ||
        ((a.due || '9') < (b.due || '9') ? -1 : 1)
    );

  const overdueCount = tasks.filter((t) => statusOf(t) === 'Overdue').length;
  const openEstHours = tasks
    .filter((t) => !t.done)
    .reduce((a, t) => a + (Number(t.est) || 0), 0);

  return (
    <>
      <div className="kpis">
        <div className="kpi">
          <b>{tasks.length}</b>
          <span>Total in backlog</span>
        </div>
        <div className="kpi">
          <b>{avg}%</b>
          <span>Overall progress</span>
        </div>
        <div className="kpi">
          <b>{tasks.filter((t) => t.done).length}</b>
          <span>Done</span>
        </div>
        <div className="kpi">
          <b>{overdueCount}</b>
          <span>Overdue</span>
        </div>
        <div className="kpi">
          <b>{openEstHours}h</b>
          <span>Estimated hours open</span>
        </div>
      </div>

      <div className="row" style={{ marginBottom: 10 }}>
        <select
          value={projFilter}
          onChange={(e) => setProjFilter(e.target.value)}
          style={{ width: 'auto' }}
        >
          <option value="all">All projects</option>
          {state.projects.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          style={{ width: 'auto' }}
        >
          {['all', 'Not started', 'In progress', 'Overdue', 'Done'].map((x) => (
            <option key={x} value={x}>
              {x === 'all' ? 'All statuses' : x}
            </option>
          ))}
        </select>

        <select
          value={freqFilter}
          onChange={(e) => setFreqFilter(e.target.value)}
          style={{ width: 'auto' }}
        >
          {['all', 'Daily', 'Weekly', 'Monthly', 'none'].map((x) => (
            <option key={x} value={x}>
              {x === 'all' ? 'All repeats' : x === 'none' ? 'One-off' : x}
            </option>
          ))}
        </select>

        <span className="meta">
          Edit progress and deadline right in the table. Add tasks from the
          Matrix tab.
        </span>
      </div>

      <div className="panel tw">
        <table>
          <thead>
            <tr>
              <th>Task</th>
              <th>Project</th>
              <th>Repeat</th>
              <th>Est. (h)</th>
              <th>Spent (h)</th>
              <th>Priority</th>
              <th>Progress %</th>
              <th></th>
              <th>Start</th>
              <th>Deadline</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length ? (
              filtered.map((t) => {
                const st = statusOf(t);
                return (
                  <tr key={t.id} className={estClass(t)}>
                    <td>
                      <a onClick={() => onOpenTask(t.id)}>{t.title}</a>
                    </td>
                    <td>
                      <i
                        className="dot"
                        style={{
                          background: projectColor(state.projects, t.project),
                          marginRight: 6,
                        }}
                      />
                      {projectName(state.projects, t.project)}
                    </td>
                    <td>
                      {t.tags.length ? (
                        t.tags.map((g) => (
                          <span key={g} className="tag" style={{ marginRight: 4 }}>
                            {g}
                          </span>
                        ))
                      ) : (
                        <span className="meta">One-off</span>
                      )}
                    </td>
                    <td>
                      <input
                        className="pg"
                        type="number"
                        min="0"
                        step="0.5"
                        value={t.est}
                        onChange={(e) =>
                          onUpdateTask({ ...t, est: e.target.value })
                        }
                      />
                    </td>
                    <td>
                      {(() => {
                        const spent = taskTimeSpent(t);
                        const estNum = Number(t.est) || 0;
                        return (
                          <span
                            style={{
                              color:
                                estNum > 0 && spent > estNum
                                  ? 'var(--c1)'
                                  : undefined,
                              fontWeight: spent > 0 ? 600 : undefined,
                            }}
                          >
                            {spent > 0 ? `${spent}h` : '—'}
                          </span>
                        );
                      })()}
                    </td>
                    <td>
                      <span
                        className="dot"
                        style={{ background: `var(--c${QUADRANT_INDEX[t.q]})` }}
                      />{' '}
                      {QUADRANTS[t.q][0]}
                    </td>
                    <td>
                      <input
                        className="pg"
                        type="number"
                        min="0"
                        max="100"
                        value={t.prog}
                        onChange={(e) =>
                          onUpdateTask(applyTaskProgress(t, e.target.value))
                        }
                      />
                    </td>
                    <td style={{ width: 90 }}>
                      <div className="bar" style={{ height: 7 }}>
                        <i style={{ width: `${t.prog}%` }} />
                      </div>
                    </td>
                    <td>
                      <DatePicker
                        value={t.start}
                        onChange={(start) => onUpdateTask({ ...t, start })}
                      />
                    </td>
                    <td>
                      <DatePicker
                        value={t.due}
                        onChange={(due) => onUpdateTask({ ...t, due })}
                      />
                    </td>
                    <td>
                      <span className={`st ${st.split(' ')[0]}`}>{st}</span>
                    </td>
                    <td className="td-act">
                      <button
                        type="button"
                        className="x"
                        title="Edit task"
                        onClick={() => onOpenTask(t.id)}
                      >
                        ✎
                      </button>
                      <button
                        type="button"
                        className="x"
                        title="Delete task"
                        onClick={() => onDeleteTask(t.id)}
                      >
                        ✕
                      </button>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={12} className="empty">
                  No tasks match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

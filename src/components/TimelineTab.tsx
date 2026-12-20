'use client';

import { useState } from 'react';
import { FlauraState, Task } from '@/types/flaura';
import { addD, dayNum, dkey, fmtDate, mon, MONTHS, today } from '@/lib/dates';
import {
  projectColor,
  projectName,
  QUADRANT_INDEX,
  QUADRANTS,
  statusOf,
} from '@/lib/state';

type TimelinePeriod = 'week' | 'month' | 'year';

interface TimelineTabProps {
  state: FlauraState;
  onOpenTask?: (id: string) => void;
}

export function TimelineTab({ state, onOpenTask }: TimelineTabProps) {
  const [period, setPeriod] = useState<TimelinePeriod>('week');
  const [anchorDate, setAnchorDate] = useState(() => today());

  const n = today();

  const getRange = (): [string, string] => {
    if (period === 'week') {
      const a = mon(anchorDate);
      return [a, addD(a, 6)];
    }
    const y = Number(anchorDate.slice(0, 4));
    if (period === 'month') {
      const m = Number(anchorDate.slice(5, 7));
      const a = anchorDate.slice(0, 8) + '01';
      const lastDay = String(new Date(y, m, 0).getDate()).padStart(2, '0');
      return [a, a.slice(0, 8) + lastDay];
    }
    return [`${y}-01-01`, `${y}-12-31`];
  };

  const [rangeStart, rangeEnd] = getRange();

  const navigate = (dir: number) => {
    if (period === 'week') {
      setAnchorDate(addD(anchorDate, 7 * dir));
      return;
    }
    const y = Number(anchorDate.slice(0, 4));
    const m = Number(anchorDate.slice(5, 7)) - 1;
    if (period === 'month') {
      setAnchorDate(dkey(new Date(y, m + dir, 1)));
      return;
    }
    setAnchorDate(dkey(new Date(y + dir, m, 1)));
  };

  const periodLabel =
    period === 'week'
      ? `${fmtDate(rangeStart, { month: 'short', day: 'numeric' })} – ${fmtDate(rangeEnd, { month: 'short', day: 'numeric', year: 'numeric' })}`
      : period === 'month'
        ? `${MONTHS[Number(anchorDate.slice(5, 7)) - 1]} ${anchorDate.slice(0, 4)}`
        : anchorDate.slice(0, 4);

  const doneInPeriod = state.tasks
    .filter(
      (t) =>
        t.done &&
        t.doneAt &&
        t.doneAt >= rangeStart &&
        t.doneAt <= rangeEnd
    )
    .sort((a, b) =>
      b.doneAt > a.doneAt ? 1 : b.doneAt < a.doneAt ? -1 : 0
    );

  const doneHours = doneInPeriod.reduce(
    (sum, t) => sum + (Number(t.est) > 0 ? Number(t.est) : 0),
    0
  );

  // Group completed tasks according to the selected period
  const groups: { key: string; label: string; items: Task[] }[] = [];
  const groupMap = new Map<string, { label: string; items: Task[] }>();

  for (const t of doneInPeriod) {
    let key = t.doneAt;
    let label = t.doneAt;
    if (period === 'week') {
      key = t.doneAt;
      label = fmtDate(t.doneAt, {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
      });
    } else if (period === 'month') {
      const ws = mon(t.doneAt);
      const clampedStart = ws < rangeStart ? rangeStart : ws;
      const we = addD(ws, 6);
      const clampedEnd = we > rangeEnd ? rangeEnd : we;
      key = clampedStart;
      label = `${fmtDate(clampedStart, { month: 'short', day: 'numeric' })} – ${fmtDate(clampedEnd, { month: 'short', day: 'numeric' })}`;
    } else {
      key = t.doneAt.slice(0, 7);
      const mIdx = Number(t.doneAt.slice(5, 7)) - 1;
      label = `${MONTHS[mIdx]} ${t.doneAt.slice(0, 4)}`;
    }
    if (!groupMap.has(key)) {
      const entry = { label, items: [] as Task[] };
      groupMap.set(key, entry);
      groups.push({ key, ...entry });
    }
    groupMap.get(key)!.items.push(t);
  }

  const yearMonthCounts =
    period === 'year'
      ? MONTHS.map((name, idx) => {
          const ym = `${anchorDate.slice(0, 4)}-${String(idx + 1).padStart(2, '0')}`;
          const count = doneInPeriod.filter((t) =>
            t.doneAt.startsWith(ym)
          ).length;
          return { name: name.slice(0, 3), ym, count };
        })
      : [];

  // Schedule Gantt data
  const tasks = state.tasks
    .filter((t) => t.start || t.due)
    .sort((a, b) => ((a.start || a.due) < (b.start || b.due) ? -1 : 1));

  const startOf = (t: (typeof tasks)[number]) => {
    const a = t.start || t.due;
    const b = t.due || t.start;
    return a <= b ? a : b;
  };
  const endOf = (t: (typeof tasks)[number]) => {
    const a = t.start || t.due;
    const b = t.due || t.start;
    return a <= b ? b : a;
  };

  const mn = tasks.length
    ? addD([n, ...tasks.map(startOf)].sort()[0], -2)
    : n;
  const mx = tasks.length ? [n, ...tasks.map(endOf)].sort().pop()! : n;
  const span = Math.max(dayNum(mx) - dayNum(mn) + 3, 21);
  const pos = (x: string) => ((dayNum(x) - dayNum(mn)) / span) * 100;

  const ticks: string[] = [];
  if (tasks.length) {
    for (let d = mon(mn); dayNum(d) < dayNum(mn) + span; d = addD(d, 7)) {
      if (dayNum(d) >= dayNum(mn)) {
        ticks.push(d);
      }
    }
  }

  return (
    <>
      <div className="panel" style={{ marginBottom: 14 }}>
        <div
          className="row"
          style={{ justifyContent: 'space-between', marginBottom: 10 }}
        >
          <div>
            <h3 style={{ marginBottom: 2 }}>Completed tasks · {period}</h3>
            <div className="meta">
              <span>{doneInPeriod.length} tasks done</span>
              {doneHours > 0 && <span>⏱ {doneHours}h estimated</span>}
            </div>
          </div>

          <div className="row" style={{ gap: 10 }}>
            <div className="row">
              {(['week', 'month', 'year'] as TimelinePeriod[]).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`chip ${period === p ? 'on' : ''}`}
                  onClick={() => setPeriod(p)}
                >
                  {p[0].toUpperCase() + p.slice(1)}
                </button>
              ))}
            </div>

            <div className="row">
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => navigate(-1)}
                title="Previous"
              >
                ‹
              </button>
              <b
                style={{
                  fontFamily: 'var(--serif)',
                  minWidth: 150,
                  textAlign: 'center',
                }}
              >
                {periodLabel}
              </b>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => navigate(1)}
                title="Next"
              >
                ›
              </button>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setAnchorDate(today())}
              >
                Today
              </button>
            </div>
          </div>
        </div>

        {period === 'year' && (
          <div className="tl-year-strip">
            {yearMonthCounts.map((m) => (
              <div
                key={m.ym}
                className={`tl-month-pill ${m.count > 0 ? 'has' : ''}`}
              >
                <span>{m.name}</span>
                <b>{m.count}</b>
              </div>
            ))}
          </div>
        )}

        {groups.length ? (
          <div className="tl-groups">
            {groups.map((g) => (
              <div key={g.key} className="tl-group">
                <div className="tl-group-head">
                  <span>{g.label}</span>
                  <span className="meta">
                    {g.items.length} {g.items.length === 1 ? 'task' : 'tasks'}
                  </span>
                </div>
                {g.items.map((t) => {
                  const col = projectColor(state.projects, t.project);
                  return (
                    <div
                      key={t.id}
                      className="li tl-item"
                      onClick={() => onOpenTask?.(t.id)}
                      style={{ cursor: onOpenTask ? 'pointer' : 'default' }}
                    >
                      <span className="dot" style={{ background: col }} />
                      <span style={{ flex: 1, fontWeight: 500 }}>
                        {t.title}
                      </span>
                      <span className="tag">{QUADRANTS[t.q][0]}</span>
                      <span
                        className="meta"
                        style={{
                          background: col,
                          color: '#fff',
                          padding: '1px 8px',
                          borderRadius: 99,
                        }}
                      >
                        {projectName(state.projects, t.project)}
                      </span>
                      {t.est !== '' && Number(t.est) > 0 && (
                        <small className="meta">⏱ {t.est}h</small>
                      )}
                      <small className="meta">✓ {t.doneAt}</small>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">
            No completed tasks in this {period}.
          </div>
        )}
      </div>

      <div className="panel">
        <h3>Timeline · start to deadline</h3>
        {!tasks.length ? (
          <div className="empty">
            Give tasks a start date or deadline (in Backlog or the task window)
            and they will appear here.
          </div>
        ) : (
          <>
            <div className="meta" style={{ marginBottom: 8 }}>
              <span>Dark fill = progress</span>
              <span style={{ color: 'var(--c1)' }}>│ today</span>
              <span>Red outline = overdue</span>
            </div>
            <div className="tw">
              <div style={{ minWidth: 680 }}>
                <div className="gr">
                  <div className="gl" />
                  <div className="gk" style={{ background: 'none', height: 16 }}>
                    {ticks.map((d) => (
                      <span
                        key={d}
                        className="gt"
                        style={{ left: `${pos(d)}%` }}
                      >
                        {d.slice(5)}
                      </span>
                    ))}
                  </div>
                </div>

                {tasks.map((t) => {
                  const s = startOf(t);
                  const e = endOf(t);
                  const left = pos(s);
                  const width = Math.max(
                    ((dayNum(e) - dayNum(s) + 1) / span) * 100,
                    1.6
                  );
                  return (
                    <div key={t.id} className="gr">
                      <div className="gl" title={t.title}>
                        {t.title}
                      </div>
                      <div className="gk">
                        <div
                          className={`gb ${statusOf(t) === 'Overdue' ? 'od' : ''}`}
                          style={{
                            left: `${left}%`,
                            width: `${width}%`,
                            background: `var(--c${QUADRANT_INDEX[t.q]})`,
                          }}
                        >
                          <i style={{ width: `${t.prog}%` }} />
                        </div>
                        <div className="td" style={{ left: `${pos(n)}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </>
        )}
      </div>
    </>
  );
}

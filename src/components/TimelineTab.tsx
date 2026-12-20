'use client';

import { FlauraState } from '@/types/flaura';
import { addD, dayNum, mon, today } from '@/lib/dates';
import { QUADRANT_INDEX, statusOf } from '@/lib/state';

interface TimelineTabProps {
  state: FlauraState;
}

export function TimelineTab({ state }: TimelineTabProps) {
  const n = today();
  const tasks = state.tasks
    .filter((t) => t.start || t.due)
    .sort((a, b) => ((a.start || a.due) < (b.start || b.due) ? -1 : 1));

  if (!tasks.length) {
    return (
      <div className="panel">
        <h3>Timeline</h3>
        <div className="empty">
          Give tasks a start date or deadline (in Backlog or the task window) and
          they will appear here.
        </div>
      </div>
    );
  }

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

  const mn = addD([n, ...tasks.map(startOf)].sort()[0], -2);
  const mx = [n, ...tasks.map(endOf)].sort().pop()!;
  const span = Math.max(dayNum(mx) - dayNum(mn) + 3, 21);
  const pos = (x: string) => ((dayNum(x) - dayNum(mn)) / span) * 100;

  const ticks: string[] = [];
  for (let d = mon(mn); dayNum(d) < dayNum(mn) + span; d = addD(d, 7)) {
    if (dayNum(d) >= dayNum(mn)) {
      ticks.push(d);
    }
  }

  return (
    <div className="panel">
      <h3>Timeline · start to deadline</h3>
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
            const width = Math.max(((dayNum(e) - dayNum(s) + 1) / span) * 100, 1.6);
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
    </div>
  );
}

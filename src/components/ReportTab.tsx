'use client';

import { useRef, useState } from 'react';
import { FlauraState, Task } from '@/types/flaura';
import { addD, mon, today } from '@/lib/dates';
import { projectName, QUADRANT_INDEX } from '@/lib/state';

interface ReportTabProps {
  state: FlauraState;
}

export function ReportTab({ state }: ReportTabProps) {
  const [wk, setWk] = useState(() => mon(today()));
  const [copyStatus, setCopyStatus] = useState('Copy report');
  const repRef = useRef<HTMLTextAreaElement>(null);

  const we = addD(wk, 6);
  const n = today();
  const inW = (d: string) => Boolean(d && d >= wk && d <= we);

  const doneW = state.tasks.filter((t) => t.done && inW(t.doneAt));
  const prog = state.tasks
    .map((t) => {
      if (t.done && inW(t.doneAt)) return null;
      const logs = t.log.filter((l) => inW(l.d));
      if (!logs.length) return null;
      const before = t.log.filter((l) => l.d < wk).pop();
      const from = before ? before.p : 0;
      const to = logs[logs.length - 1].p;
      return to > from ? { t, from, to } : null;
    })
    .filter((x): x is { t: Task; from: number; to: number } => Boolean(x));

  const pend = state.tasks
    .filter((t) => !t.done)
    .sort((x, y) => ((x.due || '9') < (y.due || '9') ? -1 : 1));

  const hab = state.habits.map((h) => ({
    h,
    c: Array.from({ length: 7 }).filter((_, i) => h.log[addD(wk, i)]).length,
  }));

  const txt = `Weekly report ${wk} to ${we}

Completed (${doneW.length}):
${doneW.map((t) => `- ${t.title} [${projectName(state.projects, t.project)}]`).join('\n') || '- none'}

Progress made (${prog.length}):
${prog.map((x) => `- ${x.t.title}: ${x.from}% -> ${x.to}%`).join('\n') || '- none'}

Still pending (${pend.length}):
${pend.map((t) => `- ${t.title} · ${t.prog}%${t.due ? ' · due ' + t.due : ''}${t.due && t.due < n ? ' (OVERDUE)' : ''}`).join('\n') || '- none'}

Habits:
${hab.map((x) => `- ${x.h.name}: ${x.c}/7 days`).join('\n') || '- none'}`;

  const handleCopy = async () => {
    repRef.current?.select();
    try {
      await navigator.clipboard.writeText(txt);
      setCopyStatus('Copied ✓');
    } catch {
      setCopyStatus('Selected, press copy');
    }
  };

  const renderItem = (t: Task, extra: string) => (
    <div key={t.id} className="li">
      <span
        className="dot"
        style={{ background: `var(--c${QUADRANT_INDEX[t.q]})` }}
      />
      <span>{t.title}</span>
      <small className="meta">{extra}</small>
    </div>
  );

  return (
    <>
      <div
        className="row"
        style={{ marginBottom: 12, justifyContent: 'space-between' }}
      >
        <div className="row">
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              setWk(addD(wk, -7));
              setCopyStatus('Copy report');
            }}
          >
            ← Prev
          </button>
          <b style={{ fontFamily: 'var(--serif)' }}>
            {wk} to {we}
          </b>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              setWk(addD(wk, 7));
              setCopyStatus('Copy report');
            }}
          >
            Next →
          </button>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              setWk(mon(today()));
              setCopyStatus('Copy report');
            }}
          >
            This week
          </button>
        </div>
      </div>

      <div className="kpis">
        <div className="kpi">
          <b>{doneW.length}</b>
          <span>Completed</span>
        </div>
        <div className="kpi">
          <b>{prog.length}</b>
          <span>Moved forward</span>
        </div>
        <div className="kpi">
          <b>{pend.length}</b>
          <span>Still pending</span>
        </div>
        <div className="kpi">
          <b>{pend.filter((t) => t.due && t.due < n).length}</b>
          <span>Overdue</span>
        </div>
      </div>

      <div className="grid2">
        <div className="panel sec">
          <h3>Done this week</h3>
          {doneW.length ? (
            doneW.map((t) =>
              renderItem(t, projectName(state.projects, t.project))
            )
          ) : (
            <div className="empty">Nothing completed this week.</div>
          )}

          <h4>Progress made</h4>
          {prog.length ? (
            prog.map((x) => renderItem(x.t, `${x.from}% → ${x.to}%`))
          ) : (
            <div className="empty">No progress updates.</div>
          )}

          {hab.length > 0 && (
            <>
              <h4>Habits</h4>
              {hab.map((x) => (
                <div key={x.h.id} className="pr">
                  <div className="row">
                    <span>{x.h.name}</span>
                    <span>{x.c}/7</span>
                  </div>
                  <div className="bar" style={{ height: 6 }}>
                    <i style={{ width: `${(x.c / 7) * 100}%` }} />
                  </div>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="panel sec">
          <h3>Still pending</h3>
          {pend.length ? (
            pend.map((t) =>
              renderItem(
                t,
                `${t.est ? t.est + 'h · ' : ''}${t.prog}%${t.due ? ' · due ' + t.due.slice(5) : ''}${t.due && t.due < n ? ' · overdue' : ''}`
              )
            )
          ) : (
            <div className="empty">All clear.</div>
          )}
        </div>
      </div>

      <div className="panel">
        <h3>Copy-ready report</h3>
        <textarea ref={repRef} className="rep" readOnly value={txt} />
        <div className="row" style={{ marginTop: 8 }}>
          <button type="button" className="btn sm" onClick={handleCopy}>
            {copyStatus}
          </button>
        </div>
      </div>
    </>
  );
}

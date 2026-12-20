'use client';

import { useState } from 'react';
import { FlauraState, Habit, HabitView } from '@/types/flaura';
import { addD, dkey, fmtDate, mon, MONTHS, today } from '@/lib/dates';
import {
  categoryColor,
  formatMinutes,
  habitBestStreak,
  habitCommittedMinutes,
  habitCount,
  habitPct,
  habitStreak,
  syncCatsList,
  uid,
} from '@/lib/state';

interface HabitsTabProps {
  state: FlauraState;
  onUpdateState: (updater: (prev: FlauraState) => FlauraState) => void;
  onDeleteHabit: (id: string) => void;
}

export function HabitsTab({
  state,
  onUpdateState,
  onDeleteHabit,
}: HabitsTabProps) {
  const [view, setView] = useState<HabitView>('week');
  const [anchorDate, setAnchorDate] = useState(() => today());
  const [catFilter, setCatFilter] = useState('all');

  const [newHabitName, setNewHabitName] = useState('');
  const [newHabitCat, setNewHabitCat] = useState('General');
  const [newCustomCat, setNewCustomCat] = useState('');
  const [newHabitEst, setNewHabitEst] = useState('');
  const [newCatInput, setNewCatInput] = useState('');

  const [manageCatsOpen, setManageCatsOpen] = useState(false);
  const [catModalInput, setCatModalInput] = useState('');
  const [catModalMsg, setCatModalMsg] = useState('');
  const [catRenames, setCatRenames] = useState<Record<number, string>>({});

  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [editName, setEditName] = useState('');
  const [editCat, setEditCat] = useState('General');
  const [editCustomCat, setEditCustomCat] = useState('');
  const [editEst, setEditEst] = useState('');

  const t = today();
  const cats = syncCatsList(state.cats, state.habits);

  const getRange = (): [string, string] => {
    if (view === 'day') return [anchorDate, anchorDate];
    if (view === 'week') {
      const a = mon(anchorDate);
      return [a, addD(a, 6)];
    }
    const a = anchorDate.slice(0, 8) + '01';
    const y = Number(anchorDate.slice(0, 4));
    const m = Number(anchorDate.slice(5, 7));
    const lastDay = String(new Date(y, m, 0).getDate()).padStart(2, '0');
    return [a, a.slice(0, 8) + lastDay];
  };

  const [rangeStart, rangeEnd] = getRange();

  const navigate = (n: number) => {
    if (view === 'day') setAnchorDate(addD(anchorDate, n));
    else if (view === 'week') setAnchorDate(addD(anchorDate, 7 * n));
    else {
      const y = Number(anchorDate.slice(0, 4));
      const m = Number(anchorDate.slice(5, 7)) - 1 + n;
      setAnchorDate(dkey(new Date(y, m, 1)));
    }
  };

  const label =
    view === 'day'
      ? fmtDate(anchorDate, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          year: 'numeric',
        })
      : view === 'week'
        ? `${fmtDate(rangeStart, { month: 'short', day: 'numeric' })} – ${fmtDate(rangeEnd, { month: 'short', day: 'numeric', year: 'numeric' })}`
        : `${MONTHS[Number(anchorDate.slice(5, 7)) - 1]} ${anchorDate.slice(0, 4)}`;

  const days: string[] = [];
  for (let d = rangeStart; d <= rangeEnd; d = addD(d, 1)) days.push(d);

  const filteredHabits = state.habits
    .filter((h) => catFilter === 'all' || h.cat === catFilter)
    .sort((x, y) => (x.cat < y.cat ? -1 : x.cat > y.cat ? 1 : 0));

  const normalizeCategory = (raw: string, currentCats: string[]): [string, string[]] => {
    const trimmed = raw.trim();
    if (!trimmed) return ['General', currentCats];
    const existing = currentCats.find(
      (c) => c.toLowerCase() === trimmed.toLowerCase()
    );
    if (existing) return [existing, currentCats];
    return [trimmed, [...currentCats, trimmed]];
  };

  const handleAddHabit = () => {
    const name = newHabitName.trim();
    if (!name) return;
    onUpdateState((prev) => {
      const prevCats = syncCatsList(prev.cats, prev.habits);
      const [cat, nextCats] =
        newHabitCat === '__new'
          ? normalizeCategory(newCustomCat, prevCats)
          : [newHabitCat, prevCats];
      return {
        ...prev,
        cats: nextCats,
        habits: [
          ...prev.habits,
          { id: uid(), name, cat, log: {}, est: newHabitEst, timeLog: {} },
        ],
      };
    });
    setNewHabitName('');
    setNewCustomCat('');
    setNewHabitEst('');
    if (newHabitCat === '__new') setNewHabitCat('General');
  };

  const toggleHabitDay = (habitId: string, dateKey: string) => {
    if (dateKey > t) return;
    onUpdateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const nextLog = { ...h.log };
        const nextTimeLog = { ...(h.timeLog || {}) };
        if (nextLog[dateKey]) {
          delete nextLog[dateKey];
          delete nextTimeLog[dateKey];
        } else {
          nextLog[dateKey] = true;
          const estNum = Number(h.est) || 0;
          if (estNum > 0 && !nextTimeLog[dateKey]) {
            nextTimeLog[dateKey] = estNum;
          }
        }
        return { ...h, log: nextLog, timeLog: nextTimeLog };
      }),
    }));
  };

  const updateHabitDayTime = (
    habitId: string,
    dateKey: string,
    rawValue: string
  ) => {
    if (dateKey > t) return;
    onUpdateState((prev) => ({
      ...prev,
      habits: prev.habits.map((h) => {
        if (h.id !== habitId) return h;
        const nextLog = { ...h.log };
        const nextTimeLog = { ...(h.timeLog || {}) };
        const mins = Math.max(0, Math.round(Number(rawValue) || 0));
        if (rawValue === '' || mins <= 0) {
          delete nextTimeLog[dateKey];
        } else {
          nextTimeLog[dateKey] = mins;
          nextLog[dateKey] = true;
        }
        return { ...h, log: nextLog, timeLog: nextTimeLog };
      }),
    }));
  };

  const handleAddCategoryInline = () => {
    const v = newCatInput.trim();
    if (!v) return;
    onUpdateState((prev) => {
      const prevCats = syncCatsList(prev.cats, prev.habits);
      const [, nextCats] = normalizeCategory(v, prevCats);
      return { ...prev, cats: nextCats };
    });
    setNewCatInput('');
  };

  const catRows = cats.map((c) => {
    const hs = state.habits.filter((h) => h.cat === c);
    const dn = hs.reduce((x, h) => x + habitCount(h, addD(t, -29), t), 0);
    return {
      c,
      n: hs.length,
      p: hs.length ? Math.round((dn / (hs.length * 30)) * 100) : 0,
    };
  });

  const overall30 = state.habits.length
    ? Math.round(
        (state.habits.reduce(
          (x, h) => x + habitCount(h, addD(t, -29), t),
          0
        ) /
          (state.habits.length * 30)) *
          100
      )
    : 0;

  const periodLabel =
    view === 'day' ? 'Today' : view === 'week' ? 'This week' : 'This month';

  const dayDoneCount = filteredHabits.filter((h) => h.log[anchorDate]).length;

  return (
    <>
      <div className="add addh">
        <input
          placeholder="New habit (e.g. Run 5 km)"
          value={newHabitName}
          onChange={(e) => setNewHabitName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAddHabit();
          }}
        />
        <select
          title="Category"
          value={newHabitCat}
          onChange={(e) => setNewHabitCat(e.target.value)}
        >
          {cats.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
          <option value="__new">＋ New category…</option>
        </select>
        <input
          type="number"
          min="0"
          step="5"
          placeholder="Est (min)"
          title="Estimated minutes per session"
          value={newHabitEst}
          onChange={(e) => setNewHabitEst(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') handleAddHabit();
          }}
        />
        <button type="button" className="btn" onClick={handleAddHabit}>
          Add habit
        </button>
        {newHabitCat === '__new' && (
          <div className="tagrow">
            <input
              placeholder="New category name"
              autoComplete="off"
              autoFocus
              value={newCustomCat}
              onChange={(e) => setNewCustomCat(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddHabit();
              }}
            />
          </div>
        )}
      </div>

      <div
        className="row"
        style={{ justifyContent: 'space-between', marginBottom: 10 }}
      >
        <div className="row">
          {(['day', 'week', 'month'] as HabitView[]).map((v) => (
            <button
              key={v}
              type="button"
              className={`chip ${view === v ? 'on' : ''}`}
              onClick={() => setView(v)}
            >
              {v[0].toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
        <div className="row">
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => navigate(-1)}
          >
            ‹
          </button>
          <b
            style={{
              fontFamily: 'var(--serif)',
              minWidth: 170,
              textAlign: 'center',
            }}
          >
            {label}
          </b>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => navigate(1)}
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

      <div className="projbar">
        <button
          type="button"
          className={`chip ${catFilter === 'all' ? 'on' : ''}`}
          onClick={() => setCatFilter('all')}
        >
          All categories
        </button>
        {cats.map((c) => {
          const catCol = categoryColor(cats, c);
          return (
            <button
              key={c}
              type="button"
              className={`chip ${catFilter === c ? 'on' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              <i
                className="dot"
                style={{ background: catCol, marginRight: 6 }}
              />
              {c}
            </button>
          );
        })}
        <button
          type="button"
          className="btn ghost sm"
          onClick={() => {
            setCatRenames({});
            setCatModalMsg('');
            setManageCatsOpen(true);
          }}
        >
          ✎ Edit categories
        </button>
      </div>

      {view === 'day' ? (
        <div className="panel">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <b>
              {dayDoneCount} of {filteredHabits.length} done
            </b>
            <span className="meta">
              {filteredHabits.length
                ? Math.round((dayDoneCount / filteredHabits.length) * 100)
                : 0}
              %
            </span>
          </div>
          <div className="bar" style={{ height: 8, margin: '6px 0 10px' }}>
            <i
              style={{
                width: `${filteredHabits.length ? (dayDoneCount / filteredHabits.length) * 100 : 0}%`,
              }}
            />
          </div>
          {filteredHabits.length ? (
            filteredHabits.map((h) => {
              const estNum = Number(h.est) || 0;
              const committed = h.timeLog?.[anchorDate] ?? '';
              const catCol = categoryColor(cats, h.cat);
              return (
                <div
                  key={h.id}
                  className="li hrow"
                  style={{
                    borderLeft: `4px solid ${catCol}`,
                    background: `color-mix(in srgb, ${catCol} 10%, var(--card))`,
                  }}
                >
                  <label className="row" style={{ flex: 1, cursor: 'pointer', margin: 0 }}>
                    <input
                      type="checkbox"
                      checked={Boolean(h.log[anchorDate])}
                      disabled={anchorDate > t}
                      onChange={() => toggleHabitDay(h.id, anchorDate)}
                    />
                    <span>{h.name}</span>
                  </label>
                  <span
                    className="tag"
                    style={{
                      background: catCol,
                      color: '#fff',
                      borderColor: catCol,
                    }}
                  >
                    {h.cat}
                  </span>
                  {estNum > 0 && (
                    <small className="meta">Est {formatMinutes(estNum)}</small>
                  )}
                  <label className="h-time-wrap meta">
                    <span>Committed</span>
                    <input
                      type="number"
                      min="0"
                      step="5"
                      className="h-time-in"
                      disabled={anchorDate > t}
                      placeholder={estNum > 0 ? String(estNum) : '0'}
                      value={committed}
                      onChange={(e) =>
                        updateHabitDayTime(h.id, anchorDate, e.target.value)
                      }
                    />
                    <span>m</span>
                  </label>
                  <small className="meta">🔥 {habitStreak(h)}</small>
                </div>
              );
            })
          ) : (
            <div className="empty">No habits yet. Add one above.</div>
          )}
        </div>
      ) : (
        <div className="panel tw">
          <table className="ht">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Habit</th>
                {days.map((d) => (
                  <th key={d} className={d === t ? 'tdh' : ''}>
                    {view === 'week' && (
                      <>
                        {fmtDate(d, { weekday: 'short' })}
                        <br />
                      </>
                    )}
                    {Number(d.slice(8))}
                  </th>
                ))}
                <th>Done</th>
                <th>%</th>
                <th>Est</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {filteredHabits.length ? (
                filteredHabits.map((h) => {
                  const estNum = Number(h.est) || 0;
                  const committedTotal = habitCommittedMinutes(
                    h,
                    rangeStart,
                    rangeEnd
                  );
                  const catCol = categoryColor(cats, h.cat);
                  return (
                    <tr
                      key={h.id}
                      style={{
                        background: `color-mix(in srgb, ${catCol} 9%, transparent)`,
                      }}
                    >
                      <td
                        style={{
                          minWidth: 140,
                          borderLeft: `4px solid ${catCol}`,
                          paddingLeft: 8,
                        }}
                      >
                        {h.name}
                        <br />
                        <span
                          className="tag"
                          style={{
                            background: catCol,
                            color: '#fff',
                            borderColor: catCol,
                          }}
                        >
                          {h.cat}
                        </span>
                      </td>
                      {days.map((d) => (
                        <td key={d} style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className={`hc ${h.log[d] ? 'on' : ''} ${d > t ? 'f' : ''} ${d === t ? 'today' : ''}`}
                            disabled={d > t}
                            title={`${h.name} · ${d}`}
                            style={
                              h.log[d]
                                ? { background: catCol, borderColor: catCol }
                                : undefined
                            }
                            onClick={() => toggleHabitDay(h.id, d)}
                          />
                        </td>
                      ))}
                      <td style={{ textAlign: 'center' }}>
                        {habitCount(h, rangeStart, rangeEnd)}
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        {habitPct(h, rangeStart, rangeEnd)}%
                      </td>
                      <td style={{ textAlign: 'center' }} className="meta">
                        {estNum > 0 ? formatMinutes(estNum) : '—'}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 600 }}>
                        {formatMinutes(committedTotal)}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={days.length + 5} className="empty">
                    No habits yet. Add one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid2" style={{ marginTop: 12 }}>
        <div className="panel">
          <div
            className="row"
            style={{ justifyContent: 'space-between', marginBottom: 10 }}
          >
            <h3 style={{ margin: 0 }}>
              Consistency by category · last 30 days
            </h3>
            <button
              type="button"
              className="btn ghost sm"
              onClick={() => {
                setCatRenames({});
                setCatModalMsg('');
                setManageCatsOpen(true);
              }}
            >
              ✎ Edit list
            </button>
          </div>
          <div className="pr">
            <div className="row">
              <b>Overall</b>
              <b>{overall30}%</b>
            </div>
            <div className="bar" style={{ height: 8 }}>
              <i style={{ width: `${overall30}%` }} />
            </div>
          </div>
          {catRows.length ? (
            catRows.map((x) => {
              const catCol = categoryColor(cats, x.c);
              return (
                <div key={x.c} className="pr">
                  <div className="row">
                    <span>
                      <i
                        className="dot"
                        style={{ background: catCol, marginRight: 6 }}
                      />
                      {x.c} · {x.n} habit{x.n === 1 ? '' : 's'}
                    </span>
                    <span>{x.p}%</span>
                  </div>
                  <div className="bar" style={{ height: 8 }}>
                    <i style={{ width: `${x.p}%`, background: catCol }} />
                  </div>
                </div>
              );
            })
          ) : (
            <div className="empty">Add habits to see consistency.</div>
          )}
          <div className="row" style={{ marginTop: 12 }}>
            <input
              placeholder="Add a new category"
              style={{ flex: 1 }}
              autoComplete="off"
              value={newCatInput}
              onChange={(e) => setNewCatInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleAddCategoryInline();
              }}
            />
            <button
              type="button"
              className="btn sm"
              onClick={handleAddCategoryInline}
            >
              Add
            </button>
          </div>
        </div>

        <div className="panel">
          <h3>Habit consistency</h3>
          {filteredHabits.length ? (
            filteredHabits.map((h) => {
              const catCol = categoryColor(cats, h.cat);
              return (
                <div
                  key={h.id}
                  className="pr"
                  style={{
                    borderLeft: `4px solid ${catCol}`,
                    background: `color-mix(in srgb, ${catCol} 8%, transparent)`,
                    padding: '8px 10px',
                    borderRadius: 10,
                    marginBottom: 8,
                  }}
                >
                  <div className="row">
                    <span className="row" style={{ gap: 6 }}>
                      <b>{h.name}</b>
                      <span
                        className="tag"
                        style={{
                          background: catCol,
                          color: '#fff',
                          borderColor: catCol,
                        }}
                      >
                        {h.cat}
                      </span>
                    </span>
                  <span>
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => {
                        setEditingHabit(h);
                        setEditName(h.name);
                        setEditCat(h.cat);
                        setEditCustomCat('');
                        setEditEst(h.est !== undefined && h.est !== '' ? String(h.est) : '');
                      }}
                    >
                      Edit
                    </button>{' '}
                    <button
                      type="button"
                      className="btn ghost sm"
                      onClick={() => onDeleteHabit(h.id)}
                    >
                      Delete
                    </button>
                  </span>
                </div>
                <div className="meta">
                  <span>
                    🔥 Streak <b>{habitStreak(h)}</b>
                  </span>
                  <span>
                    Best <b>{habitBestStreak(h)}</b>
                  </span>
                  <span>
                    {periodLabel} <b>{habitPct(h, rangeStart, rangeEnd)}%</b>
                  </span>
                  <span>
                    30 days <b>{habitPct(h, addD(t, -29), t)}%</b>
                  </span>
                  {Number(h.est) > 0 && (
                    <span>
                      Est <b>{formatMinutes(Number(h.est))}/day</b>
                    </span>
                  )}
                  <span>
                    {periodLabel} time{' '}
                    <b>{formatMinutes(habitCommittedMinutes(h, rangeStart, rangeEnd))}</b>
                  </span>
                  <span>
                    30d time{' '}
                    <b>{formatMinutes(habitCommittedMinutes(h, addD(t, -29), t))}</b>
                  </span>
                </div>
                <div className="bar" style={{ height: 6 }}>
                  <i
                    style={{
                      width: `${habitPct(h, addD(t, -29), t)}%`,
                      background: catCol,
                    }}
                  />
                </div>
              </div>
              );
            })
          ) : (
            <div className="empty">Nothing to show yet.</div>
          )}
        </div>
      </div>

      {manageCatsOpen && (
        <div
          className="modal"
          style={{ zIndex: 30 }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setManageCatsOpen(false);
          }}
        >
          <div className="sheet">
            <b>Habit categories</b>
            <div className="meta">
              Edit a name to rename it. Deleting a category moves its habits to
              General.
            </div>
            {cats.map((c, idx) => {
              const count = state.habits.filter((h) => h.cat === c).length;
              const val = catRenames[idx] ?? c;
              return (
                <div key={c} className="row">
                  <input
                    value={val}
                    readOnly={c === 'General'}
                    title={
                      c === 'General' ? 'General cannot be renamed' : undefined
                    }
                    style={{ flex: 1 }}
                    onChange={(e) =>
                      setCatRenames((prev) => ({
                        ...prev,
                        [idx]: e.target.value,
                      }))
                    }
                    onBlur={() => {
                      const nv = (catRenames[idx] ?? c).trim();
                      if (!nv || nv === c) {
                        setCatRenames((prev) => {
                          const copy = { ...prev };
                          delete copy[idx];
                          return copy;
                        });
                        return;
                      }
                      onUpdateState((prev) => {
                        const prevCats = syncCatsList(prev.cats, prev.habits);
                        const exIdx = prevCats.findIndex(
                          (x, j) =>
                            j !== idx && x.toLowerCase() === nv.toLowerCase()
                        );
                        const to = exIdx >= 0 ? prevCats[exIdx] : nv;
                        const nextHabits = prev.habits.map((h) =>
                          h.cat === c ? { ...h, cat: to } : h
                        );
                        const nextCats = [...prevCats];
                        if (exIdx >= 0) nextCats.splice(idx, 1);
                        else nextCats[idx] = to;
                        if (catFilter === c) setCatFilter(to);
                        return { ...prev, cats: nextCats, habits: nextHabits };
                      });
                      setCatRenames((prev) => {
                        const copy = { ...prev };
                        delete copy[idx];
                        return copy;
                      });
                    }}
                  />
                  <span className="meta">
                    {count} habit{count === 1 ? '' : 's'}
                  </span>
                  {c === 'General' ? (
                    <span style={{ width: 22 }} />
                  ) : (
                    <button
                      type="button"
                      className="x"
                      title="Delete category"
                      onClick={() => {
                        onUpdateState((prev) => {
                          const prevCats = syncCatsList(prev.cats, prev.habits);
                          return {
                            ...prev,
                            cats: prevCats.filter((_, j) => j !== idx),
                            habits: prev.habits.map((h) =>
                              h.cat === c ? { ...h, cat: 'General' } : h
                            ),
                          };
                        });
                        if (catFilter === c) setCatFilter('all');
                      }}
                    >
                      ✕
                    </button>
                  )}
                </div>
              );
            })}
            <div className="row">
              <input
                placeholder="New category"
                style={{ flex: 1 }}
                value={catModalInput}
                onChange={(e) => setCatModalInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const v = catModalInput.trim();
                    if (!v) return;
                    if (cats.some((x) => x.toLowerCase() === v.toLowerCase())) {
                      setCatModalMsg('That category already exists.');
                      return;
                    }
                    onUpdateState((prev) => ({
                      ...prev,
                      cats: [...syncCatsList(prev.cats, prev.habits), v],
                    }));
                    setCatModalInput('');
                    setCatModalMsg('');
                  }
                }}
              />
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  const v = catModalInput.trim();
                  if (!v) return;
                  if (cats.some((x) => x.toLowerCase() === v.toLowerCase())) {
                    setCatModalMsg('That category already exists.');
                    return;
                  }
                  onUpdateState((prev) => ({
                    ...prev,
                    cats: [...syncCatsList(prev.cats, prev.habits), v],
                  }));
                  setCatModalInput('');
                  setCatModalMsg('');
                }}
              >
                Add
              </button>
            </div>
            {catModalMsg && (
              <div className="meta" style={{ color: 'var(--c1)' }}>
                {catModalMsg}
              </div>
            )}
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn sm"
                onClick={() => setManageCatsOpen(false)}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {editingHabit && (
        <div
          className="modal"
          style={{ zIndex: 30, alignItems: 'center' }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setEditingHabit(null);
          }}
        >
          <div className="sheet" style={{ maxWidth: 380 }}>
            <b>Edit habit</b>
            <label className="f">
              Name
              <input
                autoFocus
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
              />
            </label>
            <label className="f">
              Category
              <select
                value={editCat}
                onChange={(e) => setEditCat(e.target.value)}
              >
                {cats.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__new">＋ New category…</option>
              </select>
            </label>
            {editCat === '__new' && (
              <input
                placeholder="New category name"
                autoComplete="off"
                autoFocus
                value={editCustomCat}
                onChange={(e) => setEditCustomCat(e.target.value)}
              />
            )}
            <label className="f">
              <span>Estimated time (min / session)</span>
              <input
                type="number"
                min="0"
                step="5"
                placeholder="Optional (e.g. 30)"
                value={editEst}
                onChange={(e) => setEditEst(e.target.value)}
              />
            </label>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="btn ghost sm"
                onClick={() => setEditingHabit(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn sm"
                onClick={() => {
                  onUpdateState((prev) => {
                    const prevCats = syncCatsList(prev.cats, prev.habits);
                    const [nextCat, nextCats] =
                      editCat === '__new'
                        ? normalizeCategory(editCustomCat, prevCats)
                        : [editCat, prevCats];
                    const nextHabits = prev.habits.map((h) =>
                      h.id === editingHabit.id
                        ? {
                            ...h,
                            name: editName.trim() || h.name,
                            cat: nextCat,
                            est: editEst,
                          }
                        : h
                    );
                    if (
                      catFilter !== 'all' &&
                      !nextHabits.some((y) => y.cat === catFilter)
                    ) {
                      setCatFilter('all');
                    }
                    return { ...prev, cats: nextCats, habits: nextHabits };
                  });
                  setEditingHabit(null);
                }}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

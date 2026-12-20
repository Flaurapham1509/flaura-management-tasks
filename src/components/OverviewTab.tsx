'use client';

import { useMemo, useState } from 'react';
import { FlauraState, Quadrant, Skin, Tab } from '@/types/flaura';
import { ago, dkey } from '@/lib/dates';
import { habitStreak, projectName, QUADRANTS } from '@/lib/state';

function generateFlowers(
  n: number,
  y0: number,
  y1: number,
  x0: number,
  x1: number,
  cols: string[],
  seed: number
) {
  let a = seed;
  const R = () => ((a = (a * 16807) % 2147483647) / 2147483647);
  const items: { cx: number; cy: number; r: string; fill: string }[] = [];
  for (let i = 0; i < n; i++) {
    const y = y0 + (y1 - y0) * R();
    const x = x0 + (x1 - x0) * R();
    const r = (1.6 + R() * 3.2 * ((y - y0) / (y1 - y0) + 0.4)).toFixed(1);
    items.push({
      cx: x | 0,
      cy: y | 0,
      r,
      fill: cols[(R() * cols.length) | 0],
    });
  }
  return items;
}

const AESTHETIC_FLOWERS = generateFlowers(
  170,
  350,
  418,
  0,
  1200,
  ['#8f6fd0', '#f08a3c', '#e65a8a', '#ffffff', '#f4c542'],
  4242
);

const FRESH_FLOWERS = generateFlowers(
  130,
  395,
  458,
  820,
  1200,
  ['#e03a2f', '#f2557a', '#ff8a8a', '#ffffff'],
  777
);

function HeroScene({ skin }: { skin: Skin }) {
  if (skin === 'aesthetic') {
    return (
      <svg
        className="scene"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        viewBox="0 0 1200 420"
      >
        <defs>
          <radialGradient id="sg">
            <stop offset="0" stopColor="#fff6d8" stopOpacity=".9" />
            <stop offset="1" stopColor="#fff6d8" stopOpacity="0" />
          </radialGradient>
        </defs>
        <circle cx="930" cy="120" r="170" fill="url(#sg)" />
        <path
          d="M0 300L170 170 250 235 390 110 540 262 700 180 860 270 1040 150 1200 250V420H0Z"
          fill="#b7a5cc"
          opacity=".75"
        />
        <path
          d="M0 335Q220 270 430 322T820 312T1200 296V420H0Z"
          fill="#a9bd7c"
        />
        <path
          d="M0 372Q300 332 620 366T1200 352V420H0Z"
          fill="#7ea25a"
        />
        <rect x="150" y="318" width="52" height="34" fill="#f3e6d3" />
        <path d="M143 320L176 296 209 320Z" fill="#b5654a" />
        <rect x="598" y="330" width="6" height="26" fill="#6b4a36" />
        <circle cx="601" cy="322" r="26" fill="#d9772f" />
        <rect x="858" y="332" width="6" height="24" fill="#6b4a36" />
        <circle cx="861" cy="324" r="22" fill="#e08a3a" />
        {AESTHETIC_FLOWERS.map((f, idx) => (
          <circle key={idx} cx={f.cx} cy={f.cy} r={f.r} fill={f.fill} />
        ))}
      </svg>
    );
  }

  if (skin === 'fresh') {
    return (
      <svg
        className="scene"
        preserveAspectRatio="xMidYMax slice"
        aria-hidden="true"
        viewBox="0 0 1200 460"
      >
        <defs>
          <linearGradient id="lk" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#22c1b8" />
            <stop offset="1" stopColor="#0d8aa3" />
          </linearGradient>
        </defs>
        <g fill="#fff" opacity=".9">
          <ellipse cx="780" cy="70" rx="130" ry="34" />
          <ellipse cx="860" cy="52" rx="90" ry="30" />
          <ellipse cx="1080" cy="120" rx="100" ry="24" opacity=".7" />
          <ellipse cx="330" cy="170" rx="120" ry="24" opacity=".55" />
        </g>
        <path
          d="M40 400L290 250 380 300 520 190 720 400Z"
          fill="#9dbbd4"
          opacity=".7"
        />
        <path
          d="M430 400L650 100 730 170 790 130 1010 400Z"
          fill="#5f7fa0"
        />
        <path
          d="M650 100L590 208 640 184 690 238 730 170 790 130 748 188 700 162Z"
          fill="#fff"
        />
        <path d="M840 420L1200 170V420Z" fill="#2f7d4f" />
        <path d="M940 420L1200 260V420Z" fill="#256b42" />
        <rect x="520" y="296" width="22" height="56" fill="#d8cfc0" />
        <path d="M516 298L531 246 546 298Z" fill="#555" />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => (
          <g
            key={i}
            transform={`translate(${560 + i * 44} ${318 + (i % 2) * 6})`}
          >
            <rect width="34" height="26" fill="#f1e6d6" />
            <path
              d="M-3 0L17-16 37 0Z"
              fill={i % 2 ? '#b5472f' : '#6b4b3a'}
            />
          </g>
        ))}
        <rect y="352" width="1200" height="110" fill="url(#lk)" />
        {FRESH_FLOWERS.map((f, idx) => (
          <circle key={idx} cx={f.cx} cy={f.cy} r={f.r} fill={f.fill} />
        ))}
      </svg>
    );
  }

  return null;
}

interface OverviewTabProps {
  state: FlauraState;
  skin: Skin;
  onNavigate: (tab: Tab) => void;
}

export function OverviewTab({ state, skin, onNavigate }: OverviewTabProps) {
  const [imgError, setImgError] = useState<Record<string, boolean>>({});

  const tasks = state.tasks;
  const tot = tasks.length;
  const done = tasks.filter((t) => t.done).length;
  const open = tasks.filter((t) => !t.done);
  const subs = tasks.flatMap((t) => t.subs);
  const sd = subs.filter((x) => x.done).length;
  const best = Math.max(0, ...state.habits.map(habitStreak));

  const now = new Date();
  const hh = now.getHours();
  const greeting =
    hh < 12 ? 'Good morning' : hh < 18 ? 'Good afternoon' : 'Good evening';
  const dateLabel = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
  const statsText = `${open.length} open task${open.length === 1 ? '' : 's'} · ${state.habits.length} habit${state.habits.length === 1 ? '' : 's'} growing.`;

  const countQ = (k: Quadrant) => open.filter((t) => t.q === k).length;
  const ot = open.length || 1;
  const R = 52;
  const C = 2 * Math.PI * R;

  const arcs = useMemo(() => {
    let off = 0;
    return (['q1', 'q2', 'q3', 'q4'] as Quadrant[]).map((k, i) => {
      const len = (open.filter((t) => t.q === k).length / ot) * C;
      const arc = {
        k,
        colorVar: `var(--c${i + 1})`,
        dashArray: `${len} ${C - len}`,
        dashOffset: -off,
      };
      off += len;
      return arc;
    });
  }, [open, ot, C]);

  const days = useMemo(() => Array.from({ length: 56 }, (_, i) => ago(55 - i)), []);
  const focus = open.filter((t) => t.q === 'q1').slice(0, 5);

  const heroButtons = (
    <div className="row hb">
      <button
        type="button"
        className="hbtn f"
        onClick={() => onNavigate('tasks')}
      >
        Open the matrix
      </button>
      <button
        type="button"
        className="hbtn"
        onClick={() => onNavigate('habits')}
      >
        Track habits
      </button>
    </div>
  );

  const showPhoto = !imgError[skin];

  return (
    <>
      <div className="hero">
        <HeroScene skin={skin} />
        {showPhoto && (
          <span className={`ph ${skin}`}>
            <img
              src={`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/images/${skin}.jpg`}
              alt=""
              onError={() => setImgError((prev) => ({ ...prev, [skin]: true }))}
            />
          </span>
        )}
        {skin === 'forest' && (
          <>
            <div className="arch b" />
            <div className="arch" />
          </>
        )}

        {skin === 'fresh' ? (
          <>
            <small>
              {greeting.toUpperCase()} · {dateLabel.toUpperCase()}
            </small>
            <h2>
              Fresh start,
              <span className="script">clear, calm &amp; focused.</span>
            </h2>
            <p>{statsText} Take a deep breath and tackle what matters.</p>
          </>
        ) : skin === 'aesthetic' ? (
          <>
            <small className="pillb">
              {greeting} · {dateLabel}
            </small>
            <h2>
              Plan with <em>ease.</em>
            </h2>
            <p>
              Organize your tasks and habits with calm, so you can take a breath.{' '}
              {statsText}
            </p>
          </>
        ) : (
          <>
            <small>
              {greeting.toUpperCase()} · {dateLabel.toUpperCase()}
            </small>
            <h2>
              Small steps, <em>steady growth.</em>
            </h2>
            <p>{statsText} Focus on what matters most today.</p>
          </>
        )}
        {heroButtons}
      </div>

      <div className="kpis">
        <div className="kpi">
          <b>{open.length}</b>
          <span>Open tasks</span>
        </div>
        <div className="kpi">
          <b>{tot ? Math.round((done / tot) * 100) : 0}%</b>
          <span>Tasks completed</span>
        </div>
        <div className="kpi">
          <b>{subs.length ? Math.round((sd / subs.length) * 100) : 0}%</b>
          <span>Subtask progress</span>
        </div>
        <div className="kpi">
          <b>{best}</b>
          <span>Best habit streak (days)</span>
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <h3>Priority mix</h3>
          <div className="row" style={{ flexWrap: 'nowrap', gap: 18 }}>
            <svg viewBox="0 0 140 140" width="140" height="140">
              <circle
                cx="70"
                cy="70"
                r={R}
                fill="none"
                stroke="var(--line)"
                strokeWidth="20"
              />
              {open.length > 0 &&
                arcs.map((a) => (
                  <circle
                    key={a.k}
                    cx="70"
                    cy="70"
                    r={R}
                    fill="none"
                    stroke={a.colorVar}
                    strokeWidth="20"
                    strokeDasharray={a.dashArray}
                    strokeDashoffset={a.dashOffset}
                    transform="rotate(-90 70 70)"
                  />
                ))}
              <text
                x="70"
                y="76"
                textAnchor="middle"
                fontSize="24"
                style={{ fontFamily: 'var(--serif)' }}
                fill="var(--ink)"
              >
                {open.length}
              </text>
            </svg>
            <div className="leg">
              {(
                Object.entries(QUADRANTS) as [Quadrant, [string, string]][]
              ).map(([k, v], i) => (
                <div key={k}>
                  <i style={{ background: `var(--c${i + 1})` }} />
                  {v[0]} · <b>{countQ(k)}</b>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="panel">
          <h3>Progress by project</h3>
          {state.projects.map((p) => {
            const pt = tasks.filter((t) => t.project === p.id);
            const pd = pt.filter((t) => t.done).length;
            return (
              <div key={p.id} className="pr">
                <div className="row">
                  <span>{p.name}</span>
                  <span>
                    {pd}/{pt.length}
                  </span>
                </div>
                <div className="bar" style={{ height: 8 }}>
                  <i style={{ width: `${pt.length ? (pd / pt.length) * 100 : 0}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid2">
        <div className="panel">
          <h3>Focus now</h3>
          {focus.length ? (
            focus.map((t) => (
              <div key={t.id} className="li">
                <span className="dot" style={{ background: 'var(--c1)' }} />
                <span>{t.title}</span>
                <small className="meta">
                  {projectName(state.projects, t.project)}
                </small>
              </div>
            ))
          ) : (
            <div className="empty">Nothing urgent and important. Lovely.</div>
          )}
        </div>

        <div className="panel">
          <h3>Habit consistency · last 8 weeks</h3>
          {state.habits.length ? (
            <div className="hm">
              {days.map((d) => {
                const key = dkey(d);
                const n = state.habits.filter((h) => h.log[key]).length;
                const v = state.habits.length ? n / state.habits.length : 0;
                return (
                  <div
                    key={key}
                    title={`${d.toDateString()}: ${n} habit(s)`}
                    style={{ opacity: v ? 0.25 + v * 0.75 : 0.12 }}
                  />
                );
              })}
            </div>
          ) : (
            <div className="empty">Add a habit to see your garden grow.</div>
          )}
        </div>
      </div>
    </>
  );
}

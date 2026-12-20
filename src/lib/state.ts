import {
  FlauraState,
  Habit,
  Project,
  Quadrant,
  Skin,
  Task,
  TaskStatus,
} from '@/types/flaura';
import { addD, dayNum, today } from './dates';

export const QUADRANTS: Record<Quadrant, [string, string]> = {
  q1: ['Do first', 'Urgent · Important'],
  q2: ['Schedule', 'Not urgent · Important'],
  q3: ['Delegate', 'Urgent · Not important'],
  q4: ['Eliminate', 'Not urgent · Not important'],
};

export const QUADRANT_INDEX: Record<Quadrant, number> = {
  q1: 1,
  q2: 2,
  q3: 3,
  q4: 4,
};

export const SKINS: Record<Skin, string> = {
  aesthetic: 'Aesthetic',
  fresh: 'Refreshing',
  forest: 'Forest',
};

export const OLD_PROJECT_COLORS = [
  '#4a8f6a',
  '#5b8bc4',
  '#c26ca0',
  '#e08a3b',
  '#8a6fc9',
  '#3fa6a6',
  '#c9a13b',
  '#d9645a',
];

export const PROJECT_COLORS = [
  '#5f7a3a',
  '#b5562f',
  '#b9801f',
  '#8a6fa8',
  '#b5668c',
  '#4f8a84',
  '#8b7355',
  '#7a8f5a',
];

export const REPEAT_TAGS = ['Daily', 'Weekly', 'Monthly'] as const;

export const DEFAULT_CATS = ['General', 'Sport', 'Reading', 'Journaling'];

export const STORAGE_KEY = 'focusboard';
export const SKIN_STORAGE_KEY = 'flaura-skin';

export function uid(): string {
  return Math.random().toString(36).slice(2, 9);
}

export function createDefaultState(): FlauraState {
  return {
    projects: [{ id: 'p1', name: 'Personal', color: PROJECT_COLORS[0] }],
    tasks: [],
    habits: [],
    cats: [...DEFAULT_CATS],
  };
}

export function syncCatsList(
  catsInput: unknown,
  habits: Habit[]
): string[] {
  const cats = Array.isArray(catsInput) && catsInput.length
    ? catsInput.map((c) => String(c))
    : [...DEFAULT_CATS];
  if (!cats.includes('General')) {
    cats.unshift('General');
  }
  for (const h of habits) {
    if (!h.cat) h.cat = 'General';
    if (!cats.includes(h.cat)) cats.push(h.cat);
  }
  return cats;
}

/**
 * Normalizes raw state loaded from localStorage, Supabase cloud, or Backup JSON
 * so missing optional fields never cause runtime crashes.
 */
export function normalizeState(raw: unknown): FlauraState {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<FlauraState>;
  const td = today();

  const rawProjects = Array.isArray(obj.projects) && obj.projects.length
    ? obj.projects
    : [{ id: 'p1', name: 'Personal', color: PROJECT_COLORS[0] }];

  const projects: Project[] = rawProjects.map((p, i) => {
    const oldIdx = OLD_PROJECT_COLORS.indexOf(p.color);
    const color =
      oldIdx >= 0
        ? PROJECT_COLORS[oldIdx]
        : p.color || PROJECT_COLORS[i % PROJECT_COLORS.length];
    return {
      id: p.id || uid(),
      name: p.name || 'Untitled',
      color,
    };
  });

  const habits: Habit[] = (Array.isArray(obj.habits) ? obj.habits : []).map(
    (h) => ({
      id: h.id || uid(),
      name: h.name || 'Untitled habit',
      cat: h.cat || 'General',
      log: h.log && typeof h.log === 'object' ? { ...h.log } : {},
      est: h.est ?? '',
      timeLog:
        h.timeLog && typeof h.timeLog === 'object' ? { ...h.timeLog } : {},
    })
  );

  const cats = syncCatsList(obj.cats, habits);

  const tasks: Task[] = (Array.isArray(obj.tasks) ? obj.tasks : []).map((t) => {
    const done = Boolean(t.done);
    const prog =
      typeof t.prog === 'number'
        ? t.prog
        : t.prog !== undefined && t.prog !== ''
          ? Number(t.prog) || 0
          : done
            ? 100
            : 0;
    const freq = t.freq ?? '';
    return {
      id: t.id || uid(),
      title: t.title || 'Untitled',
      desc: t.desc ?? '',
      project: t.project || projects[0].id,
      q: (['q1', 'q2', 'q3', 'q4'].includes(t.q) ? t.q : 'q1') as Quadrant,
      done,
      subs: Array.isArray(t.subs)
        ? t.subs.map((s) => ({
            id: s.id || uid(),
            text: s.text || '',
            done: Boolean(s.done),
            timeSpent: s.timeSpent ?? '',
          }))
        : [],
      docs: Array.isArray(t.docs) ? t.docs : [],
      prog,
      start: t.start ?? '',
      due: t.due ?? '',
      doneAt: t.doneAt ?? (done ? td : ''),
      log: Array.isArray(t.log) ? t.log : [],
      freq,
      tags: Array.isArray(t.tags) ? t.tags : freq ? [freq] : [],
      est: t.est ?? '',
    };
  });

  return { projects, tasks, habits, cats };
}

export function applyTaskProgress(task: Task, rawValue: number | string): Task {
  const v = Math.max(0, Math.min(100, Math.round(Number(rawValue) || 0)));
  const td = today();
  const nextLog = v !== task.prog ? [...task.log, { d: td, p: v }] : task.log;
  const done = v >= 100;
  const doneAt = done ? (task.done ? task.doneAt || td : td) : '';
  return {
    ...task,
    prog: v,
    log: nextLog,
    done,
    doneAt,
  };
}

export function taskTimeSpent(t: Task): number {
  const total = t.subs.reduce((sum, s) => {
    const v = Number(s.timeSpent) || 0;
    return v > 0 ? sum + v : sum;
  }, 0);
  return Math.round(total * 100) / 100;
}

export function statusOf(t: Task): TaskStatus {
  if (t.done) return 'Done';
  if (t.due && t.due < today()) return 'Overdue';
  if (t.prog > 0) return 'In progress';
  return 'Not started';
}

export function estClass(t: Task): string {
  if (t.done) return '';
  const n = Number(t.est) || 0;
  if (n >= 8) return 'e2';
  if (n > 4) return 'e1';
  return '';
}

export function projectColor(projects: Project[], id: string): string {
  return projects.find((p) => p.id === id)?.color || '#999';
}

export function projectName(projects: Project[], id: string): string {
  return projects.find((p) => p.id === id)?.name || '—';
}

export function categoryColor(cats: string[], cat: string): string {
  const idx = cats.indexOf(cat);
  const i = idx >= 0 ? idx : 0;
  return PROJECT_COLORS[i % PROJECT_COLORS.length];
}

export function habitStreak(h: Habit): number {
  const td = today();
  let n = 0;
  for (let i = h.log[td] ? 0 : 1; ; i++) {
    if (h.log[addD(td, -i)]) n++;
    else break;
  }
  return n;
}

export function habitBestStreak(h: Habit): number {
  const keys = Object.keys(h.log)
    .filter((x) => h.log[x])
    .sort();
  let best = 0;
  let cur = 0;
  let prev: string | null = null;
  for (const k of keys) {
    cur = prev && addD(prev, 1) === k ? cur + 1 : 1;
    if (cur > best) best = cur;
    prev = k;
  }
  return best;
}

export function habitCount(h: Habit, a: string, b: string): number {
  let n = 0;
  for (let d = a; d <= b; d = addD(d, 1)) {
    if (h.log[d]) n++;
  }
  return n;
}

export function elapsedDays(a: string, b: string): number {
  const td = today();
  const end = b > td ? td : b;
  return end < a ? 0 : dayNum(end) - dayNum(a) + 1;
}

export function habitPct(h: Habit, a: string, b: string): number {
  const e = elapsedDays(a, b);
  return e ? Math.round((habitCount(h, a, b) / e) * 100) : 0;
}

export function habitCommittedMinutes(h: Habit, a: string, b: string): number {
  const tl = h.timeLog || {};
  let total = 0;
  for (let d = a; d <= b; d = addD(d, 1)) {
    const v = Number(tl[d]) || 0;
    if (v > 0) total += v;
  }
  return total;
}

export function formatMinutes(mins: number): string {
  const m = Math.round(mins);
  if (m <= 0) return '0m';
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  const rem = m % 60;
  return rem ? `${h}h ${rem}m` : `${h}h`;
}

export type Quadrant = 'q1' | 'q2' | 'q3' | 'q4';

export type Skin = 'aesthetic' | 'fresh' | 'forest';

export type Tab =
  | 'overview'
  | 'tasks'
  | 'backlog'
  | 'timeline'
  | 'report'
  | 'habits';

export type HabitView = 'day' | 'week' | 'month';

export type TaskStatus = 'Done' | 'Overdue' | 'In progress' | 'Not started';

export interface Subtask {
  id: string;
  text: string;
  done: boolean;
  timeSpent?: string | number;
}

export interface DocLink {
  id: string;
  name: string;
  url: string;
}

export interface ProgressLogEntry {
  d: string;
  p: number;
}

export interface Task {
  id: string;
  title: string;
  desc: string;
  project: string;
  q: Quadrant;
  done: boolean;
  subs: Subtask[];
  docs: DocLink[];
  prog: number;
  start: string;
  due: string;
  doneAt: string;
  log: ProgressLogEntry[];
  freq?: string;
  tags: string[];
  est: string | number;
}

export interface Project {
  id: string;
  name: string;
  color: string;
}

export interface Habit {
  id: string;
  name: string;
  cat: string;
  log: Record<string, boolean>;
  est?: string | number;
  timeLog?: Record<string, number>;
}

export interface FlauraState {
  projects: Project[];
  tasks: Task[];
  habits: Habit[];
  cats: string[];
}

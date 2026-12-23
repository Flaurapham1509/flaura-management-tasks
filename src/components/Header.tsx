'use client';

import type { User } from '@supabase/supabase-js';
import { Skin, Tab } from '@/types/flaura';
import { SKINS } from '@/lib/state';

const TABS: { id: Tab; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'tasks', label: 'Matrix' },
  { id: 'backlog', label: 'Backlog' },
  { id: 'timeline', label: 'Timeline' },
  { id: 'report', label: 'Weekly report' },
  { id: 'habits', label: 'Habits' },
];

interface HeaderProps {
  tab: Tab;
  onTabChange: (t: Tab) => void;
  skin: Skin;
  onSkinChange: (s: Skin) => void;
  cloudConfigured: boolean;
  cloudUser: User | null;
  syncing: boolean;
  syncError: string | null;
  onCloudAuthClick: () => void;
  onBackupClick: () => void;
}

export function Header({
  tab,
  onTabChange,
  skin,
  onSkinChange,
  cloudConfigured,
  cloudUser,
  syncing,
  syncError,
  onCloudAuthClick,
  onBackupClick,
}: HeaderProps) {
  return (
    <header>
      <h1>
        <svg viewBox="0 0 32 32" fill="none">
          <path
            d="M16 29V14"
            stroke="#4a5a30"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M16 17C8 17 6 10 6 5c7 0 10 4 10 12Z"
            fill="#6b8a3e"
          />
          <path
            d="M16 14c0-6 3-9 10-9 0 6-3 9-10 9Z"
            fill="#d99a3c"
          />
        </svg>
        Flaura
      </h1>
      <div className="tabs">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab ${tab === t.id ? 'on' : ''}`}
            onClick={() => onTabChange(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      <div className="skins">
        {(Object.entries(SKINS) as [Skin, string][]).map(([k, label]) => (
          <button
            key={k}
            type="button"
            className={skin === k ? 'on' : ''}
            onClick={() => onSkinChange(k)}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        className="btn ghost sm"
        title={
          cloudConfigured
            ? undefined
            : 'Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local'
        }
        onClick={onCloudAuthClick}
      >
        {!cloudConfigured
          ? 'Cloud sync: configure'
          : cloudUser
            ? `Sign out · ${cloudUser.email}`
            : 'Sign in / create account'}
      </button>
      {cloudUser && (
        <span
          className="meta"
          title={syncError ?? 'All changes are saved directly to the database'}
          style={{
            color: syncError ? 'var(--c1)' : undefined,
            whiteSpace: 'nowrap',
          }}
        >
          {syncing ? 'Syncing…' : syncError ? 'Sync error' : 'Synced'}
        </span>
      )}
      <button type="button" className="btn ghost sm" onClick={onBackupClick}>
        Backup / Restore
      </button>
    </header>
  );
}

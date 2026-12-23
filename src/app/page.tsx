'use client';

import { useState } from 'react';
import { Project, Tab } from '@/types/flaura';
import { PROJECT_COLORS, uid } from '@/lib/state';
import { useFlauraStore } from '@/hooks/useFlauraStore';
import { Header } from '@/components/Header';
import { OverviewTab } from '@/components/OverviewTab';
import { MatrixTab } from '@/components/MatrixTab';
import { BacklogTab } from '@/components/BacklogTab';
import { TimelineTab } from '@/components/TimelineTab';
import { ReportTab } from '@/components/ReportTab';
import { HabitsTab } from '@/components/HabitsTab';
import { TaskModal } from '@/components/TaskModal';
import { ProjectModal } from '@/components/ProjectModal';
import { BackupModal } from '@/components/BackupModal';
import { AuthModal } from '@/components/AuthModal';
import { ConfirmDialog } from '@/components/ConfirmDialog';

type DialogState =
  | null
  | {
      message: string;
      initialValue: string | null;
      onConfirm: (value?: string) => void;
    };

export default function FlauraDashboardPage() {
  const {
    state,
    authReady,
    updateState,
    skin,
    setSkin,
    cloudConfigured,
    cloudUser,
    syncing,
    syncError,
    signIn,
    signUp,
    signOut,
  } = useFlauraStore();

  const [tab, setTab] = useState<Tab>('overview');
  const [selectedProject, setSelectedProject] = useState<string>('all');
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [backupOpen, setBackupOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);

  const openTask = state.tasks.find((t) => t.id === openTaskId) ?? null;

  const confirmDeleteTask = (id: string) => {
    setDialog({
      message: 'Delete this task?',
      initialValue: null,
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          tasks: prev.tasks.filter((t) => t.id !== id),
        }));
        if (openTaskId === id) setOpenTaskId(null);
      },
    });
  };

  const confirmDeleteProject = (id: string) => {
    if (state.projects.length < 2) {
      setDialog({
        message: 'You need at least one project.',
        initialValue: null,
        onConfirm: () => {},
      });
      return;
    }
    const count = state.tasks.filter((t) => t.project === id).length;
    setDialog({
      message: `Delete this project${count ? ` and its ${count} task${count === 1 ? '' : 's'}` : ''}?`,
      initialValue: null,
      onConfirm: () => {
        updateState((prev) => ({
          ...prev,
          tasks: prev.tasks.filter((t) => t.project !== id),
          projects: prev.projects.filter((p) => p.id !== id),
        }));
        if (selectedProject === id) setSelectedProject('all');
      },
    });
  };

  const handleAddProject = () => {
    setDialog({
      message: 'Project name',
      initialValue: '',
      onConfirm: (name) => {
        if (!name) return;
        const p: Project = {
          id: uid(),
          name,
          color: PROJECT_COLORS[state.projects.length % PROJECT_COLORS.length],
        };
        updateState((prev) => ({
          ...prev,
          projects: [...prev.projects, p],
        }));
        setSelectedProject(p.id);
      },
    });
  };

  const handleCloudAuthClick = async () => {
    if (!cloudConfigured) {
      setDialog({
        message:
          'Configure NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local to enable cloud sync.',
        initialValue: null,
        onConfirm: () => {},
      });
      return;
    }
    if (cloudUser) {
      await signOut();
    } else {
      setAuthOpen(true);
    }
  };

  return (
    <>
      <Header
        tab={tab}
        onTabChange={setTab}
        skin={skin}
        onSkinChange={setSkin}
        cloudConfigured={cloudConfigured}
        cloudUser={cloudUser}
        syncing={syncing}
        syncError={syncError}
        onCloudAuthClick={handleCloudAuthClick}
        onBackupClick={() => setBackupOpen(true)}
      />

      <main>
        {cloudConfigured && authReady && !cloudUser && (
          <div
            className="card row"
            style={{
              justifyContent: 'space-between',
              marginBottom: 14,
              padding: '10px 14px',
            }}
          >
            <span className="meta">
              Sign in to load and save your tasks, projects, and habits directly
              in the cloud database.
            </span>
            <button
              type="button"
              className="btn sm"
              onClick={() => setAuthOpen(true)}
            >
              Sign in
            </button>
          </div>
        )}
        {tab === 'overview' && (
          <OverviewTab state={state} skin={skin} onNavigate={setTab} />
        )}

        {tab === 'tasks' && (
          <MatrixTab
            state={state}
            selectedProject={selectedProject}
            onSelectProject={setSelectedProject}
            onOpenTask={setOpenTaskId}
            onDeleteTask={confirmDeleteTask}
            onAddTask={(task) =>
              updateState((prev) => ({ ...prev, tasks: [...prev.tasks, task] }))
            }
            onUpdateTask={(updated) =>
              updateState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === updated.id ? updated : t
                ),
              }))
            }
            onMoveTask={(taskId, q) =>
              updateState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === taskId ? { ...t, q } : t
                ),
              }))
            }
            onAddProject={handleAddProject}
            onEditProject={setEditingProject}
            onDeleteProject={confirmDeleteProject}
          />
        )}

        {tab === 'backlog' && (
          <BacklogTab
            state={state}
            onOpenTask={setOpenTaskId}
            onDeleteTask={confirmDeleteTask}
            onUpdateTask={(updated) =>
              updateState((prev) => ({
                ...prev,
                tasks: prev.tasks.map((t) =>
                  t.id === updated.id ? updated : t
                ),
              }))
            }
          />
        )}

        {tab === 'timeline' && (
          <TimelineTab
            state={state}
            onOpenTask={(id) => setOpenTaskId(id)}
          />
        )}

        {tab === 'report' && <ReportTab state={state} />}

        {tab === 'habits' && (
          <HabitsTab
            state={state}
            onUpdateState={updateState}
            onDeleteHabit={(id) =>
              setDialog({
                message: 'Delete this habit?',
                initialValue: null,
                onConfirm: () =>
                  updateState((prev) => ({
                    ...prev,
                    habits: prev.habits.filter((h) => h.id !== id),
                  })),
              })
            }
          />
        )}
      </main>

      {openTask && (
        <TaskModal
          task={openTask}
          projects={state.projects}
          onUpdate={(updated) =>
            updateState((prev) => ({
              ...prev,
              tasks: prev.tasks.map((t) => (t.id === updated.id ? updated : t)),
            }))
          }
          onDelete={() => confirmDeleteTask(openTask.id)}
          onClose={() => setOpenTaskId(null)}
        />
      )}

      {editingProject && (
        <ProjectModal
          project={editingProject}
          onSave={(name, color) => {
            updateState((prev) => ({
              ...prev,
              projects: prev.projects.map((p) =>
                p.id === editingProject.id ? { ...p, name, color } : p
              ),
            }));
            setEditingProject(null);
          }}
          onDelete={() => {
            const id = editingProject.id;
            setEditingProject(null);
            confirmDeleteProject(id);
          }}
          onClose={() => setEditingProject(null)}
        />
      )}

      {backupOpen && (
        <BackupModal
          state={state}
          onRestore={(next) => updateState(next)}
          onClose={() => setBackupOpen(false)}
        />
      )}

      {authOpen && (
        <AuthModal
          onSignIn={signIn}
          onSignUp={signUp}
          onClose={() => setAuthOpen(false)}
        />
      )}

      {dialog && (
        <ConfirmDialog
          message={dialog.message}
          initialValue={dialog.initialValue}
          onConfirm={(val) => {
            const cb = dialog.onConfirm;
            setDialog(null);
            cb(val);
          }}
          onCancel={() => setDialog(null)}
        />
      )}
    </>
  );
}

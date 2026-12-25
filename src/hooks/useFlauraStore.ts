'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { FlauraState, Skin } from '@/types/flaura';
import {
  createDefaultState,
  normalizeState,
  SKIN_STORAGE_KEY,
  SKINS,
} from '@/lib/state';
import { getSupabaseClient } from '@/lib/supabase';

export function useFlauraStore() {
  const [state, setState] = useState<FlauraState>(() => createDefaultState());
  const [authReady, setAuthReady] = useState(false);
  // Whose cloud data is in `state`; editing before it arrives would overwrite it.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [skin, setSkinState] = useState<Skin>('aesthetic');
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const cloudUserRef = useRef<User | null>(null);
  const stateRef = useRef<FlauraState>(state);
  const isWritingRef = useRef(false);
  const pendingWriteRef = useRef<FlauraState | null>(null);
  const lastSavedJsonRef = useRef<string | null>(null);

  useEffect(() => {
    cloudUserRef.current = cloudUser;
  }, [cloudUser]);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  // Load UI skin preference only (never store user data in localStorage)
  useEffect(() => {
    try {
      const savedSkin = localStorage.getItem(SKIN_STORAGE_KEY) as Skin | null;
      if (savedSkin && savedSkin in SKINS) {
        setSkinState(savedSkin);
        document.documentElement.dataset.skin = savedSkin;
      } else {
        document.documentElement.dataset.skin = 'aesthetic';
      }
    } catch {
      document.documentElement.dataset.skin = 'aesthetic';
    }
  }, []);

  const setSkin = useCallback((nextSkin: Skin) => {
    setSkinState(nextSkin);
    document.documentElement.dataset.skin = nextSkin;
    try {
      localStorage.setItem(SKIN_STORAGE_KEY, nextSkin);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const loadFromCloud = useCallback(async (userId: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    setSyncing(true);
    setSyncError(null);

    const { data, error } = await supabase
      .from('user_data')
      .select('data')
      .eq('user_id', userId)
      .maybeSingle();

    // Signed out or switched account while the request was in flight.
    if (cloudUserRef.current?.id !== userId) return;

    if (error) {
      console.error('Could not load cloud data:', error.message);
      setSyncError(error.message);
    } else if (data?.data) {
      const normalized = normalizeState(data.data);
      lastSavedJsonRef.current = JSON.stringify(normalized);
      stateRef.current = normalized;
      setState(normalized);
      setLoadedFor(userId);
    } else {
      // No row yet for this user: initialize with default state in DB
      const initial = createDefaultState();
      lastSavedJsonRef.current = JSON.stringify(initial);
      stateRef.current = initial;
      setState(initial);
      setLoadedFor(userId);
      const { error: upsertError } = await supabase
        .from('user_data')
        .upsert(
          {
            user_id: userId,
            data: initial,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'user_id' }
        );
      if (upsertError) {
        console.error('Could not initialize cloud data:', upsertError.message);
        setSyncError(upsertError.message);
      }
    }

    setSyncing(false);
  }, []);

  const flushWriteQueue = useCallback(async (userId: string) => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    if (isWritingRef.current) return;
    isWritingRef.current = true;
    setSyncing(true);
    setSyncError(null);

    try {
      while (pendingWriteRef.current) {
        const nextToSave = pendingWriteRef.current;
        pendingWriteRef.current = null;
        lastSavedJsonRef.current = JSON.stringify(nextToSave);

        const { error } = await supabase
          .from('user_data')
          .upsert(
            {
              user_id: userId,
              data: nextToSave,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );

        if (error) {
          console.error('Cloud save failed:', error.message);
          setSyncError(error.message);
        }
      }
    } finally {
      isWritingRef.current = false;
      setSyncing(false);
    }
  }, []);

  const updateState = useCallback(
    (updater: FlauraState | ((prev: FlauraState) => FlauraState)) => {
      const prev = stateRef.current;
      const next = typeof updater === 'function' ? updater(prev) : updater;
      stateRef.current = next;
      setState(next);

      const user = cloudUserRef.current;
      if (user) {
        pendingWriteRef.current = next;
        void flushWriteQueue(user.id);
      }
    },
    [flushWriteQueue]
  );

  // Initialize Supabase auth listener and load initial cloud state
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      setAuthReady(true);
      return;
    }

    let loadedUserId: string | null = null;

    // Fires INITIAL_SESSION on subscribe, so no separate getSession() is needed.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      const user = session?.user ?? null;
      setCloudUser(user);
      cloudUserRef.current = user;
      setAuthReady(true);

      // Any event can be the first with a user (e.g. TOKEN_REFRESHED after being offline).
      if (user && loadedUserId !== user.id) {
        loadedUserId = user.id;
        void loadFromCloud(user.id);
      } else if (!user && event === 'SIGNED_OUT') {
        loadedUserId = null;
        setLoadedFor(null);
        pendingWriteRef.current = null;
        lastSavedJsonRef.current = null;
        const fresh = createDefaultState();
        stateRef.current = fresh;
        setState(fresh);
        setSyncError(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [loadFromCloud]);

  // Subscribe to realtime changes and refresh on tab focus/visibility for cross-device sync
  useEffect(() => {
    const supabase = getSupabaseClient();
    const userId = cloudUser?.id;
    if (!supabase || !userId) return;

    const channel = supabase
      .channel(`user_data:${userId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'user_data',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (isWritingRef.current || pendingWriteRef.current) return;
          const newRow = payload.new as { data?: unknown } | undefined;
          if (!newRow?.data) return;
          const normalized = normalizeState(newRow.data);
          const json = JSON.stringify(normalized);
          if (json === lastSavedJsonRef.current) return;
          lastSavedJsonRef.current = json;
          stateRef.current = normalized;
          setState(normalized);
        }
      )
      .subscribe();

    const handleVisibilityOrFocus = () => {
      if (
        document.visibilityState === 'visible' &&
        !isWritingRef.current &&
        !pendingWriteRef.current
      ) {
        void loadFromCloud(userId);
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      void supabase.removeChannel(channel);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [cloudUser?.id, loadFromCloud]);

  const signIn = useCallback(
    async (email: string, password: string): Promise<{ error?: string }> => {
      const supabase = getSupabaseClient();
      if (!supabase) return { error: 'Cloud sync is not configured.' };
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      return error ? { error: error.message } : {};
    },
    []
  );

  const signUp = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ error?: string; needsConfirmation?: boolean }> => {
      const supabase = getSupabaseClient();
      if (!supabase) return { error: 'Cloud sync is not configured.' };
      const { data, error } = await supabase.auth.signUp({ email, password });
      if (error) return { error: error.message };
      return { needsConfirmation: !data.session };
    },
    []
  );

  const signOut = useCallback(async () => {
    const supabase = getSupabaseClient();
    if (!supabase) return;
    // 'local' so signing out here keeps other devices signed in.
    await supabase.auth.signOut({ scope: 'local' });
  }, []);

  return {
    state,
    authReady,
    dataReady: cloudUser !== null && loadedFor === cloudUser.id,
    reload: () => cloudUser && loadFromCloud(cloudUser.id),
    updateState,
    skin,
    setSkin,
    cloudUser,
    syncing,
    syncError,
    signIn,
    signUp,
    signOut,
  };
}

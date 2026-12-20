'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from '@supabase/supabase-js';
import { FlauraState, Skin } from '@/types/flaura';
import {
  createDefaultState,
  normalizeState,
  SKIN_STORAGE_KEY,
  SKINS,
  STORAGE_KEY,
} from '@/lib/state';
import { getSupabaseClient, isCloudConfigured } from '@/lib/supabase';

export function useFlauraStore() {
  const [state, setState] = useState<FlauraState>(() => createDefaultState());
  const [hydrated, setHydrated] = useState(false);
  const [skin, setSkinState] = useState<Skin>('aesthetic');
  const [cloudUser, setCloudUser] = useState<User | null>(null);
  const [syncing, setSyncing] = useState(false);

  const cloudTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cloudUserRef = useRef<User | null>(null);

  useEffect(() => {
    cloudUserRef.current = cloudUser;
  }, [cloudUser]);

  // Load initial state & skin from localStorage on client mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        setState(normalizeState(JSON.parse(raw)));
      }
    } catch {
      // Ignore invalid localStorage
    }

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

    setHydrated(true);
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

  const persistState = useCallback((next: FlauraState) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
    const supabase = getSupabaseClient();
    const user = cloudUserRef.current;
    if (supabase && user) {
      if (cloudTimerRef.current) clearTimeout(cloudTimerRef.current);
      cloudTimerRef.current = setTimeout(async () => {
        const { error } = await supabase
          .from('user_data')
          .upsert({ user_id: user.id, data: next }, { onConflict: 'user_id' });
        if (error) {
          console.error('Cloud save failed:', error.message);
        }
      }, 500);
    }
  }, []);

  const updateState = useCallback(
    (updater: FlauraState | ((prev: FlauraState) => FlauraState)) => {
      setState((prev) => {
        const next =
          typeof updater === 'function' ? updater(prev) : updater;
        persistState(next);
        return next;
      });
    },
    [persistState]
  );

  // Initialize Supabase auth listener
  useEffect(() => {
    const supabase = getSupabaseClient();
    if (!supabase) return;

    let mounted = true;
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (mounted) {
        setCloudUser(session?.user ?? null);
      }
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      const user = session?.user ?? null;
      if (!mounted) return;
      setCloudUser(user);

      if (user && event === 'SIGNED_IN') {
        const { data, error } = await supabase
          .from('user_data')
          .select('data')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error) {
          console.error('Could not load cloud data:', error.message);
        } else if (data?.data) {
          const normalized = normalizeState(data.data);
          setState(normalized);
          try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
          } catch {
            // Ignore
          }
        }
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
      if (cloudTimerRef.current) clearTimeout(cloudTimerRef.current);
    };
  }, []);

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
    await supabase.auth.signOut();
  }, []);

  const syncLocalToCloud = useCallback(async (): Promise<{ error?: string }> => {
    const supabase = getSupabaseClient();
    if (!supabase || !cloudUser) return { error: 'Sign in first.' };
    setSyncing(true);
    const { error } = await supabase
      .from('user_data')
      .upsert({ user_id: cloudUser.id, data: state }, { onConflict: 'user_id' });
    setSyncing(false);
    return error ? { error: error.message } : {};
  }, [cloudUser, state]);

  return {
    state,
    hydrated,
    updateState,
    skin,
    setSkin,
    cloudConfigured: isCloudConfigured,
    cloudUser,
    syncing,
    signIn,
    signUp,
    signOut,
    syncLocalToCloud,
  };
}

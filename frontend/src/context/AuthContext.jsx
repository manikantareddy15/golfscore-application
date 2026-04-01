import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

const AuthContext = createContext({});

function withTimeout(promise, message, timeoutMs = 10000) {
    return Promise.race([
        promise,
        new Promise((_, reject) => {
            setTimeout(() => reject(new Error(message)), timeoutMs);
        }),
    ]);
}

function clearStoredSession() {
    if (typeof window === 'undefined') return;

    for (const storage of [window.localStorage, window.sessionStorage]) {
        const keysToRemove = [];

        for (let index = 0; index < storage.length; index += 1) {
            const key = storage.key(index);
            if (key && key.startsWith('sb-') && key.includes('auth-token')) {
                keysToRemove.push(key);
            }
        }

        keysToRemove.forEach((key) => storage.removeItem(key));
    }
}

export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;

        async function initializeAuth() {
            setLoading(true);

            try {
                const {
                    data: { session },
                    error,
                } = await withTimeout(
                    supabase.auth.getSession(),
                    'Loading session timed out. Clearing stale login.'
                );

                if (error) throw error;
                if (!isMounted) return;

                setUser(session?.user ?? null);

                if (session?.user) {
                    await fetchProfile(session.user.id);
                } else {
                    setProfile(null);
                    setLoading(false);
                }
            } catch (err) {
                console.error('Error loading session:', err);
                clearStoredSession();
                if (!isMounted) return;
                setUser(null);
                setProfile(null);
                setLoading(false);
            }
        }

        initializeAuth();

        const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
            if (!isMounted) return;

            setUser(session?.user ?? null);

            if (session?.user) {
                fetchProfile(session.user.id);
            } else {
                setProfile(null);
                setLoading(false);
            }
        });

        return () => {
            isMounted = false;
            subscription.unsubscribe();
        };
    }, []);

    async function fetchProfile(userId) {
        setLoading(true);

        try {
            const { data, error } = await withTimeout(
                supabase
                    .from('users')
                    .select('*')
                    .eq('id', userId)
                    .maybeSingle(),
                'Loading profile timed out. Please refresh.'
            );

            if (error) throw error;
            setProfile(data ?? null);
        } catch (err) {
            console.error('Error fetching profile:', err);
            setProfile(null);
        } finally {
            setLoading(false);
        }
    }

    async function signUp(email, password, fullName) {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: { data: { full_name: fullName } },
        });
        if (error) throw error;
        return data;
    }

    async function signIn(email, password) {
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });
        if (error) throw error;
        return data;
    }

    async function signOut() {
        setLoading(true);

        try {
            await withTimeout(
                supabase.auth.signOut({ scope: 'local' }),
                'Sign out timed out. Clearing local session.',
                5000
            );
        } catch (err) {
            console.error('Sign out error:', err);
        } finally {
            clearStoredSession();
            setUser(null);
            setProfile(null);
            setLoading(false);
        }
    }

    async function updateProfile(updates) {
        const { data, error } = await supabase
            .from('users')
            .update(updates)
            .eq('id', user.id)
            .select()
            .single();
        if (error) throw error;
        setProfile(data);
        return data;
    }

    const isAdmin = profile?.role === 'admin';

    const value = {
        user,
        profile,
        loading,
        isAdmin,
        signUp,
        signIn,
        signOut,
        updateProfile,
        fetchProfile,
    };

    return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

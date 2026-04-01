import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error('Missing Supabase environment variables. Check your .env file.');
}

function createTabScopedStorage() {
    if (typeof window === 'undefined') {
        return undefined;
    }

    const TAB_ID_KEY = '__golfcharity_tab_id__';
    const navEntry = performance?.getEntriesByType?.('navigation')?.[0];
    const isReload = navEntry?.type === 'reload' || navEntry?.type === 'back_forward';

    let tabId;

    if (isReload) {
        // Reload or back/forward: reuse existing tab ID so session survives
        tabId = sessionStorage.getItem(TAB_ID_KEY);
    }

    if (!tabId) {
        // New tab (even if sessionStorage was cloned from parent): fresh ID
        tabId = `tab_${crypto.randomUUID()}`;

        // Purge any cloned auth data from a parent tab's sessionStorage
        const stale = [];
        for (let i = 0; i < sessionStorage.length; i++) {
            const k = sessionStorage.key(i);
            if (k && k !== TAB_ID_KEY) stale.push(k);
        }
        stale.forEach((k) => sessionStorage.removeItem(k));
    }

    sessionStorage.setItem(TAB_ID_KEY, tabId);

    const scoped = (key) => `${key}@@${tabId}`;

    return {
        getItem: (key) => sessionStorage.getItem(scoped(key)),
        setItem: (key, value) => sessionStorage.setItem(scoped(key), value),
        removeItem: (key) => sessionStorage.removeItem(scoped(key)),
    };
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
    auth: {
        storage: createTabScopedStorage(),
        multiTab: false,
        detectSessionInUrl: true,
        flowType: 'pkce',
    },
});

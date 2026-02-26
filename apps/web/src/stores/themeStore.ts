import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Theme = 'light' | 'neon' | 'minimal';

interface ThemeStore {
    theme: Theme;
    setTheme: (t: Theme) => void;
}

export const useThemeStore = create<ThemeStore>()(
    persist(
        (set) => ({
            theme: 'light',
            setTheme: (theme) => {
                set({ theme });
                document.documentElement.setAttribute('data-theme', theme);
            },
        }),
        { name: 'skittle-theme' }
    )
);

/** Call once on app mount to apply saved theme from localStorage */
export function applyPersistedTheme() {
    const stored = localStorage.getItem('skittle-theme');
    if (stored) {
        try {
            const parsed = JSON.parse(stored);
            const theme = parsed.state?.theme as Theme | undefined;
            if (theme) document.documentElement.setAttribute('data-theme', theme);
        } catch { }
    }
}

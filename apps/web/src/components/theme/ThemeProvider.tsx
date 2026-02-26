'use client';

import { useEffect } from 'react';
import { useThemeStore, applyPersistedTheme } from '@/stores/themeStore';

export function ThemeProvider({ children }: { children: React.ReactNode }) {
    const theme = useThemeStore((s) => s.theme);

    useEffect(() => {
        applyPersistedTheme();
    }, []);

    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
    }, [theme]);

    return <>{children}</>;
}

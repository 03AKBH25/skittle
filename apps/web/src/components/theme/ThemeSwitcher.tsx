'use client';

import { useThemeStore, type Theme } from '@/stores/themeStore';
import { motion } from 'framer-motion';

const THEMES: { id: Theme; label: string; icon: string; desc: string }[] = [
    { id: 'light', label: 'Playful', icon: '🎨', desc: 'Pastel & bubbly' },
    { id: 'neon', label: 'Neon', icon: '⚡', desc: 'Cyber glow' },
    { id: 'minimal', label: 'Clean', icon: '🎯', desc: 'Professional' },
];

export function ThemeSwitcher() {
    const { theme, setTheme } = useThemeStore();

    return (
        <div className="flex gap-2">
            {THEMES.map((t) => (
                <motion.button
                    key={t.id}
                    onClick={() => setTheme(t.id)}
                    whileHover={{ scale: 1.08 }}
                    whileTap={{ scale: 0.95 }}
                    className={`
            px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all duration-200
            ${theme === t.id
                            ? 'text-white shadow-md'
                            : 'opacity-70 hover:opacity-100'
                        }
          `}
                    style={{
                        background: theme === t.id ? 'var(--accent-grad)' : 'var(--bg-secondary)',
                        color: theme === t.id ? 'white' : 'var(--text-primary)',
                        border: `2px solid ${theme === t.id ? 'transparent' : 'var(--border-color)'}`,
                    }}
                    title={t.desc}
                >
                    <span>{t.icon}</span>
                    <span>{t.label}</span>
                </motion.button>
            ))}
        </div>
    );
}

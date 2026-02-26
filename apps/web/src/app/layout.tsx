import type { Metadata } from 'next';
import '@/styles/globals.css';
import { ThemeProvider } from '@/components/theme/ThemeProvider';

export const metadata: Metadata = {
    title: 'Skittle — Draw & Guess with Friends',
    description: 'A real-time multiplayer drawing and guessing game. Create a room, draw words, and race your friends to guess them!',
    keywords: ['drawing game', 'multiplayer', 'guessing', 'skribbl', 'skittle', 'online game'],
    openGraph: {
        title: 'Skittle — Draw & Guess with Friends',
        description: 'Play drawing and guessing games with friends in real-time.',
        type: 'website',
    },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en" data-theme="light" suppressHydrationWarning>
            <head>
                <link rel="icon" href="/favicon.ico" />
            </head>
            <body>
                <ThemeProvider>{children}</ThemeProvider>
            </body>
        </html>
    );
}

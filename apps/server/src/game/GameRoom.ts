import type { GamePhase, GameState, Player, RoomSettings, RoomState, StrokeData } from '@skittle/shared';
import { v4 as uuidv4 } from 'uuid';
import { WordPool } from './WordPool';
import { ScoreEngine } from './ScoreEngine';

type PhaseTransitionCallback = (room: GameRoom) => void;

export class GameRoom {
    public readonly code: string;
    public players: Map<string, Player> = new Map();
    public settings: RoomSettings;
    public phase: GamePhase = 'LOBBY';

    private round = 0;
    private drawerId: string | null = null;
    private currentWord: string | null = null;
    private wordHint: string | null = null;
    private timeLeft = 0;
    private timer: NodeJS.Timeout | null = null;
    private hintTimer: NodeJS.Timeout | null = null;
    private roundResults: import('@skittle/shared').RoundResult[] = [];
    private roundStartTime = 0;
    private drawerQueue: string[] = [];

    public onPhaseChange: PhaseTransitionCallback | null = null;
    public onTick: ((room: GameRoom) => void) | null = null;
    public onHint: ((hint: string) => void) | null = null;
    public onRoundEnd: ((room: GameRoom) => void) | null = null;

    constructor(code: string, settings: Partial<RoomSettings> = {}) {
        this.code = code;
        this.settings = {
            maxPlayers: settings.maxPlayers ?? 8,
            rounds: settings.rounds ?? 3,
            roundDuration: settings.roundDuration ?? 80,
            isPrivate: settings.isPrivate ?? false,
            customWords: settings.customWords ?? [],
        };
    }

    // ─── Player Management ─────────────────────────────────────────────────
    addPlayer(id: string, name: string): Player {
        const isFirst = this.players.size === 0;
        const player: Player = {
            id,
            name,
            avatar: name + '-' + id.slice(0, 6),
            score: 0,
            isHost: isFirst,
            isDrawing: false,
            hasGuessed: false,
            isConnected: true,
        };
        this.players.set(id, player);
        return player;
    }

    removePlayer(id: string): void {
        const player = this.players.get(id);
        if (!player) return;
        player.isConnected = false;

        // Transfer host if needed
        if (player.isHost) {
            const next = [...this.players.values()].find(p => p.id !== id && p.isConnected);
            if (next) next.isHost = true;
        }

        // If drawer disconnects during drawing, end round early
        if (this.phase === 'DRAWING' && this.drawerId === id) {
            this.endRound();
        }
    }

    reconnectPlayer(id: string): Player | null {
        const player = this.players.get(id);
        if (!player) return null;
        player.isConnected = true;
        return player;
    }

    kickPlayer(targetId: string, requesterId: string): boolean {
        const requester = this.players.get(requesterId);
        if (!requester?.isHost) return false;
        this.players.delete(targetId);
        return true;
    }

    getHost(): Player | undefined {
        return [...this.players.values()].find(p => p.isHost);
    }

    getActivePlayers(): Player[] {
        return [...this.players.values()].filter(p => p.isConnected);
    }

    // ─── Game Flow ─────────────────────────────────────────────────────────
    startGame(): boolean {
        if (this.getActivePlayers().length < 2) return false;
        if (this.phase !== 'LOBBY') return false;

        this.round = 0;
        this.drawerQueue = this.getActivePlayers().map(p => p.id);
        // Reset scores
        for (const p of this.players.values()) p.score = 0;

        this.nextRound();
        return true;
    }

    private nextRound(): void {
        this.round++;

        if (this.round > this.settings.rounds) {
            this.phase = 'GAME_END';
            this.clearTimers();
            this.onPhaseChange?.(this);
            return;
        }

        // Rotate drawer queue
        if (this.drawerQueue.length === 0) {
            this.drawerQueue = this.getActivePlayers().map(p => p.id);
        }

        this.drawerId = this.drawerQueue.shift() ?? null;
        if (!this.drawerId) {
            this.endGame();
            return;
        }

        // Reset per-round player state
        for (const p of this.players.values()) {
            p.isDrawing = p.id === this.drawerId;
            p.hasGuessed = false;
        }

        this.roundResults = [];
        this.currentWord = null;
        this.wordHint = null;
        this.phase = 'WORD_SELECT';
        this.onPhaseChange?.(this);

        // Auto-pick if drawer doesn't choose within 15 seconds
        this.timer = setTimeout(() => {
            if (this.phase === 'WORD_SELECT') {
                const words = WordPool.getWords(1, this.settings.customWords);
                this.beginDrawing(words[0]);
            }
        }, 15000);
    }

    chooseWord(playerId: string, word: string): boolean {
        if (this.phase !== 'WORD_SELECT') return false;
        if (playerId !== this.drawerId) return false;
        this.beginDrawing(word);
        return true;
    }

    private beginDrawing(word: string): void {
        this.clearTimers();
        this.currentWord = word;
        this.wordHint = '_'.repeat(word.length);
        this.timeLeft = this.settings.roundDuration;
        this.roundStartTime = Date.now();
        this.phase = 'DRAWING';
        this.onPhaseChange?.(this);
        this.startDrawingTimer();
        this.scheduleHints();
    }

    private startDrawingTimer(): void {
        this.timer = setInterval(() => {
            this.timeLeft--;
            this.onTick?.(this);

            if (this.timeLeft <= 0) {
                this.endRound();
            }
        }, 1000);
    }

    private scheduleHints(): void {
        if (!this.currentWord) return;
        const word = this.currentWord;
        const duration = this.settings.roundDuration;

        // Reveal ~1/3 of letters at 50% and 75% of time elapsed
        const halfTime = Math.floor(duration * 0.5) * 1000;
        const threeQuarterTime = Math.floor(duration * 0.75) * 1000;

        const revealLetter = () => {
            if (!this.currentWord) return;
            const unrevealed = [...this.wordHint!].reduce((acc, ch, i) => {
                if (ch === '_' && this.currentWord![i] !== ' ') acc.push(i);
                return acc;
            }, [] as number[]);
            if (unrevealed.length === 0) return;
            const idx = unrevealed[Math.floor(Math.random() * unrevealed.length)];
            const arr = [...this.wordHint!];
            arr[idx] = word[idx];
            this.wordHint = arr.join('');
            this.onHint?.(this.wordHint);
        };

        setTimeout(revealLetter, halfTime);
        this.hintTimer = setTimeout(revealLetter, threeQuarterTime);
    }

    checkGuess(playerId: string, guess: string): 'correct' | 'close' | 'wrong' {
        if (!this.currentWord) return 'wrong';
        if (playerId === this.drawerId) return 'wrong';
        const player = this.players.get(playerId);
        if (!player || player.hasGuessed) return 'wrong';

        const normalized = guess.trim().toLowerCase();
        const word = this.currentWord.toLowerCase();

        if (normalized === word) {
            const elapsed = (Date.now() - this.roundStartTime) / 1000;
            const points = ScoreEngine.calculatePoints(elapsed, this.settings.roundDuration);
            player.score += points;
            player.hasGuessed = true;

            // Drawer earns points too
            const drawer = this.players.get(this.drawerId!);
            if (drawer) drawer.score += 10;

            this.roundResults.push({
                playerId: player.id,
                playerName: player.name,
                pointsEarned: points,
                totalScore: player.score,
                guessedAt: Date.now(),
            });

            // Check if everyone guessed
            const activePlayers = this.getActivePlayers().filter(p => p.id !== this.drawerId);
            if (activePlayers.every(p => p.hasGuessed)) {
                this.endRound();
            }

            return 'correct';
        }

        // Close guess check (Levenshtein distance 1 or 2)
        if (this.isClose(normalized, word)) return 'close';

        return 'wrong';
    }

    private isClose(a: string, b: string): boolean {
        if (Math.abs(a.length - b.length) > 2) return false;
        let diff = 0;
        const maxLen = Math.max(a.length, b.length);
        for (let i = 0; i < maxLen; i++) {
            if (a[i] !== b[i]) diff++;
            if (diff > 2) return false;
        }
        return diff <= 2;
    }

    private endRound(): void {
        this.clearTimers();
        this.phase = 'ROUND_END';

        // Add non-guessers to results
        for (const p of this.players.values()) {
            if (!p.hasGuessed && p.id !== this.drawerId) {
                this.roundResults.push({
                    playerId: p.id,
                    playerName: p.name,
                    pointsEarned: 0,
                    totalScore: p.score,
                    guessedAt: null,
                });
            }
        }

        this.onRoundEnd?.(this);
        this.onPhaseChange?.(this);

        // Move to next round after 5 seconds
        setTimeout(() => {
            if (this.phase === 'ROUND_END') this.nextRound();
        }, 5000);
    }

    private endGame(): void {
        this.phase = 'GAME_END';
        this.clearTimers();
        this.onPhaseChange?.(this);
    }

    private clearTimers(): void {
        if (this.timer) { clearInterval(this.timer); clearTimeout(this.timer); this.timer = null; }
        if (this.hintTimer) { clearTimeout(this.hintTimer); this.hintTimer = null; }
    }

    // ─── Public Getters ────────────────────────────────────────────────────
    getCurrentWord(): string | null { return this.currentWord; }
    getDrawerId(): string | null { return this.drawerId; }

    getGameState(): import('@skittle/shared').GameState {
        return {
            phase: this.phase,
            round: this.round,
            maxRounds: this.settings.rounds,
            drawerId: this.drawerId,
            drawerName: this.drawerId ? (this.players.get(this.drawerId)?.name ?? null) : null,
            wordHint: this.wordHint ? WordPool.formatHint(this.wordHint, this.currentWord ?? '') : null,
            wordLength: this.currentWord?.length ?? 0,
            timeLeft: this.timeLeft,
            roundDuration: this.settings.roundDuration,
            roundResults: this.roundResults,
            scores: Object.fromEntries([...this.players.values()].map(p => [p.id, p.score])),
        };
    }

    getRoomState(): RoomState {
        return {
            code: this.code,
            players: [...this.players.values()],
            settings: this.settings,
            game: this.getGameState(),
        };
    }

    getWordOptions(): string[] {
        return WordPool.getWords(3, this.settings.customWords);
    }

    toJSON() {
        return this.getRoomState();
    }
}

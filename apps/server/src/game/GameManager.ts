import { GameRoom } from './GameRoom';
import { v4 as uuidv4 } from 'uuid';

export class GameManager {
    private rooms: Map<string, GameRoom> = new Map();
    private playerRoomMap: Map<string, string> = new Map(); // playerId → roomCode

    createRoom(settings: Partial<import('@skittle/shared').RoomSettings> = {}): GameRoom {
        const code = this.generateCode();
        const room = new GameRoom(code, settings);
        this.rooms.set(code, room);
        return room;
    }

    getRoom(code: string): GameRoom | undefined {
        return this.rooms.get(code.toUpperCase());
    }

    getRoomByPlayerId(playerId: string): GameRoom | undefined {
        const code = this.playerRoomMap.get(playerId);
        return code ? this.rooms.get(code) : undefined;
    }

    registerPlayer(playerId: string, roomCode: string): void {
        this.playerRoomMap.set(playerId, roomCode.toUpperCase());
    }

    unregisterPlayer(playerId: string): void {
        this.playerRoomMap.delete(playerId);
    }

    deleteRoom(code: string): void {
        const room = this.rooms.get(code);
        if (!room) return;
        // Unregister all players
        for (const player of room.players.values()) {
            this.playerRoomMap.delete(player.id);
        }
        this.rooms.delete(code);
    }

    cleanup(code: string): void {
        const room = this.rooms.get(code);
        if (!room) return;
        const activePlayers = room.getActivePlayers();
        if (activePlayers.length === 0) {
            this.deleteRoom(code);
        }
    }

    listPublicRooms(): Array<{ code: string; playerCount: number; maxPlayers: number; phase: string }> {
        return [...this.rooms.values()]
            .filter(r => !r.settings.isPrivate)
            .map(r => ({
                code: r.code,
                playerCount: r.getActivePlayers().length,
                maxPlayers: r.settings.maxPlayers,
                phase: r.phase,
            }));
    }

    private generateCode(): string {
        const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
        let code: string;
        do {
            code = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        } while (this.rooms.has(code));
        return code;
    }
}

export const gameManager = new GameManager();

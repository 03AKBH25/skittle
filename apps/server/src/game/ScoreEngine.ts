/**
 * ScoreEngine — calculates points for correct guesses based on remaining time.
 * Faster guesses earn more points (linear decay from 500 → 100).
 */
export class ScoreEngine {
    static readonly MAX_POINTS = 500;
    static readonly MIN_POINTS = 100;

    /**
     * @param elapsedSeconds  How many seconds have passed in the round
     * @param roundDuration   Total round duration in seconds
     */
    static calculatePoints(elapsedSeconds: number, roundDuration: number): number {
        const ratio = Math.max(0, Math.min(1, elapsedSeconds / roundDuration));
        const range = ScoreEngine.MAX_POINTS - ScoreEngine.MIN_POINTS;
        const points = Math.round(ScoreEngine.MAX_POINTS - ratio * range);
        return Math.max(ScoreEngine.MIN_POINTS, points);
    }
}

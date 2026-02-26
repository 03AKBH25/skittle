const DEFAULT_WORDS = [
    // Animals
    'cat', 'dog', 'elephant', 'giraffe', 'penguin', 'dolphin', 'kangaroo', 'octopus',
    'parrot', 'cheetah', 'gorilla', 'flamingo', 'crocodile', 'hamster', 'butterfly',
    // Food
    'pizza', 'hamburger', 'spaghetti', 'sushi', 'taco', 'pancake', 'popcorn', 'waffle',
    'cupcake', 'avocado', 'strawberry', 'pineapple', 'broccoli', 'donut', 'sandwich',
    // Objects
    'umbrella', 'telescope', 'bicycle', 'keyboard', 'lighthouse', 'backpack', 'camera',
    'microphone', 'glasses', 'compass', 'lantern', 'trophy', 'hourglass', 'magnifier',
    // Places
    'volcano', 'castle', 'forest', 'desert', 'waterfall', 'island', 'mountain', 'library',
    'stadium', 'playground', 'museum', 'hospital', 'airport', 'market', 'temple',
    // Actions
    'swimming', 'dancing', 'painting', 'cooking', 'sleeping', 'reading', 'jumping',
    'singing', 'running', 'laughing', 'climbing', 'fishing', 'skating', 'juggling',
    // Nature
    'rainbow', 'thunder', 'snowflake', 'lightning', 'tornado', 'eclipse', 'sunrise',
    'glacier', 'blizzard', 'avalanche', 'earthquake', 'hurricane', 'meteor', 'comet',
    // Technology
    'robot', 'satellite', 'rocket', 'submarine', 'helicopter', 'drone', 'spaceship',
    'computer', 'calculator', 'projector', 'television', 'microchip', 'battery',
    // Sports
    'basketball', 'football', 'tennis', 'baseball', 'volleyball', 'badminton', 'cricket',
    'bowling', 'archery', 'fencing', 'wrestling', 'surfing', 'skiing', 'boxing',
    // Misc / Fun
    'ghost', 'wizard', 'dragon', 'mermaid', 'unicorn', 'ninja', 'pirate', 'zombie',
    'astronaut', 'superhero', 'princess', 'vampire', 'monster', 'fairy', 'knight',
    // Household
    'refrigerator', 'toaster', 'bathtub', 'bookshelf', 'sofa', 'chandelier', 'staircase',
    'fireplace', 'mailbox', 'trampoline', 'hammock', 'birdcage', 'watering-can',
    // Music
    'guitar', 'piano', 'violin', 'trumpet', 'drums', 'saxophone', 'flute', 'harp',
    'accordion', 'ukulele', 'trombone', 'banjo', 'cello', 'tambourine',
    // Art
    'painting', 'sculpture', 'mosaic', 'portrait', 'graffiti', 'origami', 'pottery',
    // Vehicles
    'motorcycle', 'ambulance', 'firetruck', 'submarine', 'skateboard', 'kayak', 'blimp',
];

export class WordPool {
    private static usedWords: Set<string> = new Set();

    static getWords(count: number, customWords: string[] = []): string[] {
        const pool = customWords.length > 0
            ? customWords
            : DEFAULT_WORDS;

        const available = pool.filter(w => !this.usedWords.has(w));
        const source = available.length >= count ? available : pool;

        const shuffled = [...source].sort(() => Math.random() - 0.5);
        const selected = shuffled.slice(0, count);

        // Track usage to avoid immediate repeats
        selected.forEach(w => this.usedWords.add(w));
        // Reset after pool is exhausted
        if (this.usedWords.size > pool.length * 0.8) this.usedWords.clear();

        return selected;
    }

    /**
     * Formats word hint — spaces are shown as spaces, unrevealed chars as _
     */
    static formatHint(hint: string, word: string): string {
        return [...word]
            .map((ch, i) => (ch === ' ' ? ' ' : (hint[i] === '_' ? '_' : ch)))
            .join('');
    }

    static getDefaultPool(): string[] {
        return [...DEFAULT_WORDS];
    }
}

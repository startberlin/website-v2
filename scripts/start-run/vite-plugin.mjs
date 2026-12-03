// Serves the START Run game as `virtual:start-run`, built from games/start-run/src
// on demand. Pages import it lazily, so the game is a separate chunk that only
// loads when a visitor opens it.
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { GAME_ROOT, buildEmbed } from './bundle.mjs';

const ID = 'virtual:start-run';
const RESOLVED = `\0${ID}`;

export function startRunGame() {
	return {
		name: 'start-run-game',
		resolveId(id) {
			return id === ID ? RESOLVED : undefined;
		},
		load(id) {
			if (id !== RESOLVED) return undefined;
			this.addWatchFile(join(GAME_ROOT, 'src', 'head_player.html'));
			for (const name of readdirSync(join(GAME_ROOT, 'src', 'js'))) this.addWatchFile(join(GAME_ROOT, 'src', 'js', name));
			return buildEmbed();
		},
	};
}

import type { GameCard } from '../../../../shared/game-contract';
import { genreCovers } from './gameCatalogRuntime';

type BundledMeta = Omit<GameCard, 'playUrl' | 'cover' | 'reaction' | 'favorite' | 'source' | 'remixOf'> & { cover: string };

// Use import.meta.glob (like gameBundledCatalog.ts) so Vite resolves the JSON
// manifests from outside the Studio root at build time.
const bundledMeta = import.meta.glob('../../../../templates/games/*/game.json', { eager: true, import: 'default' }) as Record<
  string,
  BundledMeta
>;

const folder = (filePath: string) => filePath.split('/').slice(-2, -1)[0];

const toStarterCard = (id: string, meta: BundledMeta): GameCard => ({
  ...meta,
  id,
  cover: genreCovers[meta.genre] ?? null,
  playUrl: `bundled:${id}`,
  reaction: 0,
  favorite: false,
  source: 'template',
  remixOf: null,
});

const starterGameIds = ['apex-drift-3d', 'archero-bow-legend', 'gold-miner', 'ninja-parkour-run', 'watermelon-merge-3d'];

const starterGamesById = new Map<string, GameCard>(
  starterGameIds
    .filter(id => {
      const entry = Object.entries(bundledMeta).find(([filePath]) => folder(filePath) === id);
      return entry;
    })
    .map(id => {
      const entry = Object.entries(bundledMeta).find(([filePath]) => folder(filePath) === id)!;
      return [id, toStarterCard(id, entry[1])] as const;
    }),
);

export const starterBundledGames: readonly GameCard[] = [...starterGamesById.values()];

export const initialLocalFeedTemplates: readonly GameCard[] = [
  ...starterBundledGames,
  toStarterCard('gold-miner', Object.entries(bundledMeta).find(([filePath]) => folder(filePath) === 'gold-miner')![1]),
];

export function findStarterBundledGame(id: string): GameCard | undefined {
  const game = starterGamesById.get(id);
  return game && !game.multiplayer ? game : undefined;
}

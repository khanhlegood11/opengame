import { Button } from 'open-design-ui/button';
import { IconButton } from 'open-design-ui/icon-button';
import { useEffect, useRef, useState } from 'react';
import type { GameCard, GameCatalog } from '../../../shared/game-contract';
import { motionApi } from './useWorkspace';
import { useI18n } from '../i18n/I18n';
import { MotionIcon } from './icons';

const genreLabels: Record<string, string> = {
  shooter: 'Shooter',
  platformer: 'Platformer',
  story: 'Visual novel',
  casual: 'Casual',
  racing: 'Racing',
  horror: 'Horror',
  strategy: 'Strategy',
};

const PAGE_SIZE = 24;

export function HomeGames() {
  const { t, locale } = useI18n();
  const [games, setGames] = useState<GameCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [attempt, retry] = useState(0);
  const [visible, setVisible] = useState(PAGE_SIZE);
  const [playing, setPlaying] = useState<GameCard | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');
    void motionApi<GameCatalog>('/games', { signal: controller.signal }).then(catalog => {
      if (controller.signal.aborted) return;
      // Only show published, playable template games
      setGames(catalog.games.filter(g => g.status === 'published' && g.source === 'template'));
    }).catch(err => {
      if (!controller.signal.aborted) setError((err as Error).message);
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!playing) return;
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.showModal();
      return () => dialog.close();
    }
  }, [playing]);

  const displayed = games.slice(0, visible);

  return (
    <section className="motion-home-games" aria-labelledby="home-games-title">
      <div className="motion-section-heading">
        <h2 id="home-games-title">{t('Playable games')}<span>{games.length}</span></h2>
        <MotionIcon name="gamepad" size={20} />
      </div>
      <div className="motion-games-grid" aria-busy={loading}>
        {displayed.map(game => (
          <article className="motion-home-game" key={game.id} data-game-id={game.id}>
            <Button
              variant="plain"
              className="motion-game-cover"
              onClick={() => setPlaying(game)}
              aria-label={t('Play {title}', { title: game.title })}
            >
              {game.cover && <img src={game.cover} alt={game.title} loading="lazy" />}
              <span className="motion-game-play-cue">
                <MotionIcon name="play" size={18} />
                {t('Play')}
              </span>
            </Button>
            <div className="motion-game-info">
              <h3>{game.title}</h3>
              <small>{genreLabels[game.genre] || game.genre}</small>
            </div>
          </article>
        ))}
      </div>
      {loading && <p className="motion-home-empty" role="status">{t('Loading games…')}</p>}
      {error && (
        <div className="motion-home-empty" role="alert">
          {t(error)} <Button variant="plain" className="motion-button" onClick={() => retry(v => v + 1)}>{t('Retry')}</Button>
        </div>
      )}
      {!loading && !error && games.length === 0 && (
        <p className="motion-home-empty">{t('No playable games available yet.')}</p>
      )}
      {visible < games.length && (
        <Button
          variant="plain"
          className="motion-button motion-more-games"
          onClick={() => setVisible(v => v + PAGE_SIZE)}
        >
          {t('More games')}<MotionIcon name="arrow-right" size={14} />
        </Button>
      )}
      {playing && (
        <dialog
          className="motion-game-dialog"
          ref={dialogRef}
          aria-labelledby="home-game-play-title"
          onCancel={e => { e.preventDefault(); setPlaying(null); }}
        >
          <header>
            <h2 id="home-game-play-title">{playing.title}</h2>
            <IconButton
              variant="ghost"
              className="motion-icon-button"
              aria-label={t('Close')}
              onClick={() => setPlaying(null)}
              icon={<MotionIcon name="close" />}
            />
          </header>
          <div className="motion-game-play-stage">
            <iframe
              key={playing.id}
              src={playing.playUrl}
              title={playing.title}
              allow="fullscreen; gamepad; autoplay; clipboard-write"
              sandbox="allow-scripts allow-forms allow-pointer-lock allow-popups allow-same-origin"
            />
          </div>
        </dialog>
      )}
    </section>
  );
}

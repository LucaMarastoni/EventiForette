import { useCallback, useEffect, useRef, useState } from 'react';
import { BadgePercent, ChevronDown, Gift, Medal, RotateCcw, Sparkles, Target, Trophy, Zap } from 'lucide-react';
import { Link } from 'react-router-dom';
import CouponQr from '../components/CouponQr.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import { api, getCurrentUser } from '../lib/api.js';
import { BRAND_LOGO_URL } from '../lib/brand.js';
import { AUTH_ENABLED } from '../lib/features.js';

const WIDTH = 420;
const HEIGHT = 560;
const PLAYER_SIZE = 30;
const GROUND_HEIGHT = 46;
const DIFFICULTY_CONFIG = {
  baseGravity: 0.34,
  maxGravity: 0.42,
  jump: -6.65,
  pipeWidth: 64,
  baseGap: 164,
  minGap: 132,
  baseSpeed: 2.25,
  maxSpeed: 3.25,
  baseSpacing: 246,
  minSpacing: 198,
  maxDifficulty: 1,
  scoreWeight: 0.062,
  timeWeight: 0.012,
  levelBoost: {
    Bronzo: 0,
    Argento: 0.08,
    Oro: 0.14
  }
};
const LEVEL_NAMES = ['Bronzo', 'Argento', 'Oro'];

export default function ArcadePage() {
  const canvasRef = useRef(null);
  const logoRef = useRef(null);
  const frameRef = useRef(null);
  const stateRef = useRef(null);
  const lastTimeRef = useRef(0);
  const [status, setStatus] = useState('ready');
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => Number(localStorage.getItem('eventi-forette-best') || 0));
  const [currentUser, setCurrentUser] = useState(() => getCurrentUser());
  const [playerName, setPlayerName] = useState(() => getCurrentUser()?.displayName || localStorage.getItem('eventi-forette-player-name') || '');
  const [leaderboard, setLeaderboard] = useState({ weekRef: '', scores: [] });
  const [profile, setProfile] = useState(null);
  const [saved, setSaved] = useState(false);
  const [savingScore, setSavingScore] = useState(false);
  const [autoSaveAttempted, setAutoSaveAttempted] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [leaderboardExpanded, setLeaderboardExpanded] = useState(false);

  const loadLeaderboard = useCallback(() => {
    api.getLeaderboard().then(setLeaderboard).catch(() => setLeaderboard({ weekRef: '', scores: [] }));
  }, []);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  useEffect(() => {
    const logo = new Image();
    logo.onload = () => {
      logoRef.current = logo;
    };
    logo.src = BRAND_LOGO_URL;
    return () => {
      logoRef.current = null;
    };
  }, []);

  useEffect(() => {
    function handleUserChange(event) {
      const nextUser = event.detail || getCurrentUser();
      setCurrentUser(nextUser);
      if (nextUser?.displayName) setPlayerName(nextUser.displayName);
    }
    window.addEventListener('eventi-forette-user', handleUserChange);
    return () => window.removeEventListener('eventi-forette-user', handleUserChange);
  }, []);

  const loadProfile = useCallback((name = playerName) => {
    if (!name.trim()) {
      setProfile(null);
      return;
    }
    api.getArcadeProfile(name).then(setProfile).catch(() => setProfile(null));
  }, [playerName]);

  useEffect(() => {
    if (playerName.trim()) loadProfile(playerName);
  }, [currentUser]);

  const draw = useCallback((ctx, state) => {
    const safeState = normalizeGameState(state);
    const difficulty = getDifficultyLevel({
      score: safeState.score,
      elapsedMs: safeState.startedAt ? Date.now() - safeState.startedAt : 0,
      userLevel: safeState.userLevel
    });

    ctx.clearRect(0, 0, WIDTH, HEIGHT);
    drawArcadeBackdrop(ctx, safeState);
    drawArcadePipes(ctx, safeState.pipes);
    drawArcadeGround(ctx, safeState.groundOffset);
    drawArcadePlayer(ctx, safeState.player, logoRef.current, safeState.running);
    drawArcadeEffects(ctx, safeState.effects);
    drawArcadeHud(ctx, safeState, difficulty);
  }, []);

  const startGame = useCallback(() => {
    const userLevel = profile?.user?.level?.name || 'Bronzo';
    const openingDifficulty = getDifficultyLevel({ score: 0, elapsedMs: 0, userLevel });
    const initialState = {
      player: { x: 86, y: HEIGHT / 2 - PLAYER_SIZE / 2, velocity: 0 },
      pipes: [
        createPipe(WIDTH + 90, openingDifficulty),
        createPipe(WIDTH + 90 + openingDifficulty.spacing, openingDifficulty)
      ],
      clouds: [
        { x: 80, y: 92 },
        { x: 250, y: 150 },
        { x: 390, y: 110 }
      ],
      effects: [],
      groundOffset: 0,
      scorePulse: 0,
      userLevel,
      score: 0,
      running: true,
      paused: false,
      startedAt: Date.now(),
      runId: `run-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    };
    stateRef.current = initialState;
    setScore(0);
    setSaved(false);
    setSavingScore(false);
    setAutoSaveAttempted(false);
    setSaveError('');
    setStatus('playing');
  }, [profile]);

  const flap = useCallback(() => {
    if (status === 'ready' || status === 'over') {
      startGame();
      return;
    }
    if (stateRef.current?.running && !stateRef.current.paused) {
      stateRef.current.player.velocity = DIFFICULTY_CONFIG.jump;
    }
  }, [startGame, status]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;
    if (!stateRef.current) {
      const openingDifficulty = getDifficultyLevel({ score: 0, elapsedMs: 0, userLevel: 'Bronzo' });
      stateRef.current = {
        player: { x: 86, y: HEIGHT / 2 - PLAYER_SIZE / 2, velocity: 0 },
        pipes: [
          createPipe(WIDTH + 100, openingDifficulty),
          createPipe(WIDTH + 100 + openingDifficulty.spacing, openingDifficulty)
        ],
        clouds: [
          { x: 80, y: 92 },
          { x: 250, y: 150 },
          { x: 390, y: 110 }
        ],
        effects: [],
        groundOffset: 0,
        scorePulse: 0,
        userLevel: 'Bronzo',
        score: 0,
        running: false,
        paused: false
      };
    }

    function loop(timestamp) {
      const state = normalizeGameState(stateRef.current);
      stateRef.current = state;
      const delta = Math.min(1.8, Math.max(0.7, (timestamp - (lastTimeRef.current || timestamp)) / 16.67));
      lastTimeRef.current = timestamp;

      if (state.running && !state.paused) {
        const elapsedMs = state.startedAt ? Date.now() - state.startedAt : 0;
        const difficulty = getDifficultyLevel({
          score: state.score,
          elapsedMs,
          userLevel: state.userLevel
        });

        state.player.velocity += difficulty.gravity * delta;
        state.player.y += state.player.velocity * delta;
        state.groundOffset += difficulty.speed * delta;
        state.scorePulse = Math.max(0, state.scorePulse - 0.06 * delta);
        state.effects = state.effects
          .map((effect) => ({
            ...effect,
            y: effect.y - effect.rise * delta,
            alpha: Math.max(0, effect.alpha - 0.035 * delta)
          }))
          .filter((effect) => effect.alpha > 0);
        state.clouds.forEach((cloud) => {
          cloud.x = cloud.x < -70 ? WIDTH + 50 : cloud.x - (0.28 + difficulty.progress * 0.3) * delta;
        });
        state.pipes.forEach((pipe) => {
          pipe.x -= difficulty.speed * delta;
          if (!pipe.scored && pipe.x + DIFFICULTY_CONFIG.pipeWidth < state.player.x) {
            pipe.scored = true;
            state.score += 1;
            state.scorePulse = 1;
            state.effects.push({
              text: '+1',
              x: state.player.x + 38,
              y: state.player.y + 10,
              alpha: 1,
              rise: 1.1,
              color: '#ffd447'
            });
            setScore(state.score);
          }
        });
        if (state.pipes[0]?.x < -DIFFICULTY_CONFIG.pipeWidth - 12) {
          state.pipes.shift();
          const lastX = state.pipes[state.pipes.length - 1]?.x || WIDTH;
          state.pipes.push(createPipe(lastX + difficulty.spacing, difficulty));
        }

        const hitGround = state.player.y + PLAYER_SIZE >= HEIGHT - GROUND_HEIGHT;
        const hitCeiling = state.player.y <= 0;
        const hitPipe = state.pipes.some((pipe) => {
          const overlapsX =
            state.player.x < pipe.x + DIFFICULTY_CONFIG.pipeWidth && state.player.x + PLAYER_SIZE > pipe.x;
          const outsideGap =
            state.player.y < pipe.top || state.player.y + PLAYER_SIZE > pipe.top + pipe.gap;
          return overlapsX && outsideGap;
        });

        if (hitGround || hitCeiling || hitPipe) {
          state.running = false;
          if (navigator.vibrate) navigator.vibrate(45);
          setStatus('over');
          setBest((currentBest) => {
            const nextBest = Math.max(currentBest, state.score);
            localStorage.setItem('eventi-forette-best', String(nextBest));
            return nextBest;
          });
        }
      }

      draw(ctx, state);
      frameRef.current = requestAnimationFrame(loop);
    }

    frameRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frameRef.current);
  }, [draw]);

  useEffect(() => {
    function pauseGame() {
      if (stateRef.current?.running) {
        stateRef.current.paused = true;
        setStatus('paused');
      }
    }

    function resumeGame() {
      if (stateRef.current?.running && stateRef.current.paused) {
        stateRef.current.paused = false;
        lastTimeRef.current = 0;
        setStatus('playing');
      }
    }

    function handleVisibilityChange() {
      if (document.hidden) pauseGame();
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', pauseGame);
    window.addEventListener('focus', resumeGame);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', pauseGame);
      window.removeEventListener('focus', resumeGame);
    };
  }, []);

  useEffect(() => {
    function handleKey(event) {
      if (event.code === 'Space') {
        event.preventDefault();
        flap();
      }
    }
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [flap]);

  const saveScore = useCallback(async () => {
    if (!playerName.trim()) return;
    const activeState = stateRef.current;
    const durationMs = activeState?.startedAt ? Date.now() - activeState.startedAt : 0;
    setAutoSaveAttempted(true);
    setSavingScore(true);

    try {
      const result = await api.saveScore({
        playerName,
        score,
        durationMs,
        runId: activeState?.runId
      });
      localStorage.setItem('eventi-forette-player-name', playerName.trim());
      setSaved(true);
      setSaveError('');
      if (result.profile) {
        setProfile(result.profile);
      }
      loadLeaderboard();
    } catch (error) {
      setSaveError(error.message);
    } finally {
      setSavingScore(false);
    }
  }, [loadLeaderboard, playerName, score]);

  useEffect(() => {
    if (status === 'over' && currentUser && !saved && !savingScore && !autoSaveAttempted && stateRef.current?.runId) {
      saveScore();
    }
  }, [autoSaveAttempted, currentUser, saveScore, saved, savingScore, status]);

  const currentDifficulty = getDifficultyLevel({
    score,
    elapsedMs: stateRef.current?.startedAt ? Date.now() - stateRef.current.startedAt : 0,
    userLevel: profile?.user?.level?.name || 'Bronzo'
  });

  return (
    <div className="page">
      <section className="page-heading">
        <SectionTitle kicker="369 Arcade" title="369 Flight">
          Pilota il logo tra i gate al neon, salva il punteggio e scala la classifica settimanale.
        </SectionTitle>
        <div className="score-box">
          <span>Punti {score}</span>
          <strong>Best {best}</strong>
          <small>{currentDifficulty.label}</small>
        </div>
      </section>

      <section className="arcade-layout">
        <div className="game-wrap">
          <canvas
            ref={canvasRef}
            width={WIDTH}
            height={HEIGHT}
            className="game-canvas"
            onPointerDown={flap}
          />
          {status !== 'playing' && (
            <div className={`game-overlay game-overlay-${status}`}>
              <span className="arcade-chip">{status === 'over' ? `${score} punti` : currentDifficulty.label}</span>
              <h3>{status === 'over' ? 'Game over' : status === 'paused' ? 'Pausa' : '369 Flight'}</h3>
              <p>
                {status === 'over'
                  ? `Hai totalizzato ${score} punti.`
                  : status === 'paused'
                    ? 'Torna sulla pagina per continuare.'
                    : 'Tocca, clicca o premi spazio per volare.'}
              </p>
              <div className="overlay-meter" aria-label={`Difficolta ${Math.round(currentDifficulty.progress * 100)}%`}>
                <span style={{ width: `${Math.max(6, currentDifficulty.progress * 100)}%` }} />
              </div>
              <button
                className="primary-button"
                onClick={() => {
                  if (status === 'paused' && stateRef.current) {
                    stateRef.current.paused = false;
                    lastTimeRef.current = 0;
                    setStatus('playing');
                    return;
                  }
                  startGame();
                }}
              >
                <RotateCcw size={18} />
                {status === 'over' ? 'Rigioca' : status === 'paused' ? 'Riprendi' : 'Inizia'}
              </button>
            </div>
          )}
        </div>

        <aside className={`leaderboard-card ${status === 'playing' ? 'is-compact' : ''}`}>
          {status === 'over' && (
            <PostGameSummary
              score={score}
              best={best}
              profile={profile}
              saved={saved}
              savingScore={savingScore}
              currentUser={currentUser}
              onReplay={startGame}
            />
          )}
          {AUTH_ENABLED && !currentUser && status === 'over' && (
            <div className="score-form account-save-prompt">
              <span>Vuoi salvare punteggio, XP e coupon?</span>
              <Link className="primary-button" to="/account">
                Crea account
              </Link>
            </div>
          )}
          {saveError && <p className="alert">{saveError}</p>}
          <LeaderboardPanel
            leaderboard={leaderboard}
            playerName={playerName}
            expanded={leaderboardExpanded}
            onToggle={() => setLeaderboardExpanded((expanded) => !expanded)}
          />
        </aside>
      </section>

      {profile && <ArcadeProfile profile={profile} />}
      {profile && <ArcadeRewards profile={profile} />}
    </div>
  );
}

function PostGameSummary({ score, best, profile, saved, savingScore, currentUser, onReplay }) {
  const level = profile?.user?.level?.name || 'Bronzo';
  const credit = profile?.user?.arcadeCredit || 0;

  return (
    <section className="post-game-summary" aria-label="Riepilogo partita">
      <span className="summary-kicker">
        <Sparkles size={15} />
        Run completata
      </span>
      <div className="summary-score">
        <span>Score</span>
        <strong>{score}</strong>
      </div>
      <div className="summary-rewards">
        <span>Best {best}</span>
        <span>{level}</span>
        <span>{credit} crediti</span>
      </div>
      <p>
        {saved
          ? 'Progressi aggiornati.'
          : savingScore
            ? 'Salvataggio progressi in corso.'
            : currentUser
              ? 'Il risultato viene salvato automaticamente.'
              : AUTH_ENABLED
                ? 'Crea un account per salvare XP, crediti e coupon.'
                : 'Modalità ospite: il punteggio resta disponibile solo durante questa partita.'}
      </p>
      <button className="primary-button replay-button" type="button" onClick={onReplay}>
        <RotateCcw size={18} />
        Rigioca
      </button>
    </section>
  );
}

function LeaderboardPanel({ leaderboard, playerName, expanded, onToggle }) {
  const visibleScores = expanded ? leaderboard.scores : leaderboard.scores.slice(0, 3);

  return (
    <div className="leaderboard-panel">
      <div className="leaderboard-title">
        <Trophy size={22} />
        <div>
          <h3>Top arcade</h3>
          <span>{leaderboard.weekRef}</span>
        </div>
      </div>
      <ol className="leaderboard-list">
        {visibleScores.map((entry, index) => {
          const isCurrentUser =
            playerName.trim() && entry.player_name.toLowerCase() === playerName.trim().toLowerCase();
          return (
            <li key={entry.id} className={isCurrentUser ? 'current-player' : ''}>
              <span className="leaderboard-rank">{index + 1}</span>
              <span className="leaderboard-avatar">{entry.player_name.slice(0, 1).toUpperCase()}</span>
              <span>{entry.player_name}</span>
              <strong>{entry.score}</strong>
            </li>
          );
        })}
      </ol>
      {leaderboard.scores.length === 0 && <div className="empty-state">Ancora nessun punteggio.</div>}
      {leaderboard.scores.length > 3 && (
        <button className="leaderboard-toggle" type="button" onClick={onToggle}>
          {expanded ? 'Mostra top 3' : `Vedi tutti (${leaderboard.scores.length})`}
          <ChevronDown size={16} className={expanded ? 'is-open' : ''} />
        </button>
      )}
    </div>
  );
}

function ArcadeProfile({ profile }) {
  const { user } = profile;
  const nextLabel = user.level.nextMinXp ? `${user.xp}/${user.level.nextMinXp} XP` : `${user.xp} XP`;
  const nextReward = user.level.name === 'Bronzo' ? 'Argento sblocca coupon migliori' : user.level.name === 'Argento' ? 'Oro sblocca reward premium' : 'Reward premium attivi';

  return (
    <section className="arcade-profile" aria-label="Profilo arcade">
      <div className="level-card">
        <div className="leaderboard-title">
          <span className="level-emblem">
            <Medal size={22} />
          </span>
          <div>
            <h3>Livello {user.level.name}</h3>
            <span>{nextLabel}</span>
          </div>
          <strong className="credit-badge">{user.arcadeCredit} cr</strong>
        </div>
        <div className="level-progress" aria-label={`Avanzamento livello ${user.progressToNext}%`}>
          <span style={{ width: `${user.progressToNext}%` }} />
        </div>
        <div className="next-reward">
          <Zap size={15} />
          {nextReward}
        </div>
      </div>
      <div className="level-benefits">
        {user.level.benefits.map((benefit) => (
          <span key={benefit}>{benefit}</span>
        ))}
      </div>
    </section>
  );
}

function ArcadeRewards({ profile }) {
  const activeCoupons = profile.coupons.filter((coupon) => coupon.status === 'unused');
  const inactiveCoupons = profile.coupons.filter((coupon) => coupon.status !== 'unused');

  return (
    <section className="arcade-rewards-grid">
      <article className="missions-card">
        <div className="leaderboard-title">
          <Target size={22} />
          <div>
            <h3>Quest arcade</h3>
            <span>Scadono il {formatDateTime(profile.missions[0]?.expires_at)}</span>
          </div>
        </div>
        <div className="mission-list">
          {profile.missions.map((mission) => (
            <div key={mission.id} className={`mission-item ${mission.completed ? 'completed' : ''}`}>
              <span className="mission-icon">
                <Target size={16} />
              </span>
              <div>
                <strong>{mission.title}</strong>
                <p>{compactMissionText(mission)}</p>
              </div>
              <span className="mission-count">
                {mission.current_progress}/{mission.target}
              </span>
              <div className="mission-progress">
                <span style={{ width: `${Math.min(100, (mission.current_progress / mission.target) * 100)}%` }} />
              </div>
              <small className="mission-reward">
                +{mission.reward_xp} XP · +{mission.reward_credit} cr
              </small>
            </div>
          ))}
        </div>
      </article>

      <article className="coupons-card">
        <div className="leaderboard-title">
          <BadgePercent size={22} />
          <div>
            <h3>Reward ticket</h3>
            <span>{activeCoupons.length} attivi · {inactiveCoupons.length} scaduti o usati</span>
          </div>
        </div>
        <CouponList coupons={activeCoupons} emptyText="Nessun coupon attivo." />
        {inactiveCoupons.length > 0 && (
          <>
            <h4>Archivio</h4>
            <CouponList coupons={inactiveCoupons} emptyText="" />
          </>
        )}
      </article>
    </section>
  );
}

function CouponList({ coupons, emptyText }) {
  if (coupons.length === 0) {
    return emptyText ? <div className="empty-state">{emptyText}</div> : null;
  }

  return (
    <div className="coupon-list">
      {coupons.map((coupon) => (
        <div key={coupon.id} className={`coupon-item ${coupon.status}`}>
          <CouponQr coupon={coupon} />
          <div>
            <strong>{coupon.code}</strong>
            <span>
              {coupon.discount_value}% sconto
              {coupon.event_title ? ` · ${coupon.event_title}` : ''}
            </span>
          </div>
          <span className="coupon-ticket-icon">
            <Gift size={18} />
          </span>
          <small>{coupon.status === 'unused' ? couponCountdown(coupon.expires_at) : coupon.status}</small>
        </div>
      ))}
    </div>
  );
}

function compactMissionText(mission) {
  if (mission.mission_key === 'weekly_plays_3') return '3 partite arcade';
  if (mission.mission_key === 'weekly_score_1000') return '1000 punti totali';
  if (mission.mission_key === 'weekly_challenge_1') return 'Completa 1 sfida';
  return mission.description;
}

function couponCountdown(value) {
  const days = Math.ceil((new Date(value).getTime() - Date.now()) / 86400000);
  if (!Number.isFinite(days) || days <= 0) return 'Scade oggi';
  if (days === 1) return '1 giorno';
  return `${days} giorni`;
}

function formatDateTime(value) {
  if (!value) return '';
  return new Intl.DateTimeFormat('it-IT', { day: '2-digit', month: 'short' }).format(new Date(value));
}

function drawArcadeBackdrop(ctx, state) {
  const sky = ctx.createLinearGradient(0, 0, 0, HEIGHT);
  sky.addColorStop(0, '#050611');
  sky.addColorStop(0.46, '#171343');
  sky.addColorStop(0.78, '#082c46');
  sky.addColorStop(1, '#04111d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const topGlow = ctx.createRadialGradient(342, 94, 8, 342, 94, 112);
  topGlow.addColorStop(0, 'rgba(255, 212, 71, 0.44)');
  topGlow.addColorStop(0.34, 'rgba(255, 212, 71, 0.12)');
  topGlow.addColorStop(1, 'rgba(255, 212, 71, 0)');
  ctx.fillStyle = topGlow;
  ctx.fillRect(220, 0, 200, 220);

  for (let index = 0; index < 42; index += 1) {
    const x = wrapped(index * 89 + 17 - state.groundOffset * 0.08, WIDTH + 30) - 15;
    const y = 30 + ((index * 47) % 330);
    const pulse = 0.34 + ((index * 13) % 46) / 100;
    ctx.fillStyle = index % 7 === 0 ? `rgba(255, 212, 71, ${pulse})` : `rgba(194, 243, 255, ${pulse})`;
    ctx.beginPath();
    ctx.arc(x, y, index % 9 === 0 ? 1.5 : 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const cloud of state.clouds) {
    const nebula = ctx.createRadialGradient(cloud.x, cloud.y, 2, cloud.x, cloud.y, 62);
    nebula.addColorStop(0, 'rgba(95, 243, 255, 0.12)');
    nebula.addColorStop(1, 'rgba(95, 243, 255, 0)');
    ctx.fillStyle = nebula;
    ctx.beginPath();
    ctx.ellipse(cloud.x, cloud.y, 78, 30, -0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.shadowColor = '#ffd447';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffd447';
  ctx.beginPath();
  ctx.arc(350, 82, 29, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#111328';
  ctx.font = '950 12px Inter, system-ui';
  ctx.textAlign = 'center';
  ctx.fillText('369', 350, 86);
  ctx.textAlign = 'start';

  drawCityLayer(ctx, state.groundOffset * 0.12, HEIGHT - GROUND_HEIGHT, '#101638', 43, 55, 126, 0.28);
  drawCityLayer(ctx, state.groundOffset * 0.26, HEIGHT - GROUND_HEIGHT, '#070c20', 52, 34, 92, 0.4);

  const horizon = ctx.createLinearGradient(0, HEIGHT - 190, 0, HEIGHT - GROUND_HEIGHT);
  horizon.addColorStop(0, 'rgba(23, 234, 255, 0)');
  horizon.addColorStop(1, 'rgba(23, 234, 255, 0.12)');
  ctx.fillStyle = horizon;
  ctx.fillRect(0, HEIGHT - 190, WIDTH, 190 - GROUND_HEIGHT);
}

function drawCityLayer(ctx, offset, baseline, color, step, minHeight, maxHeight, windowAlpha) {
  const span = WIDTH + step * 2;
  for (let index = 0; index < Math.ceil(span / step) + 1; index += 1) {
    const x = wrapped(index * step - offset, span) - step;
    const width = step - 5 + ((index * 7) % 10);
    const height = minHeight + ((index * 31) % Math.max(1, maxHeight - minHeight));
    ctx.fillStyle = color;
    ctx.fillRect(x, baseline - height, width, height);

    if (index % 3 === 0) {
      ctx.strokeStyle = color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x + width * 0.68, baseline - height);
      ctx.lineTo(x + width * 0.68, baseline - height - 14);
      ctx.stroke();
    }

    ctx.fillStyle = `rgba(95, 243, 255, ${windowAlpha})`;
    for (let row = 0; row < 3; row += 1) {
      const windowY = baseline - height + 14 + row * 18;
      if (windowY < baseline - 8) {
        ctx.fillRect(x + 8, windowY, 4, 5);
        if (width > 32) ctx.fillRect(x + 22, windowY, 4, 5);
      }
    }
  }
}

function drawArcadePipes(ctx, pipes) {
  for (const pipe of pipes) {
    const accent = Math.round(pipe.top) % 2 === 0 ? '#5ff3ff' : '#ffd447';
    const bottomY = pipe.top + pipe.gap + 12;
    drawPipeBody(ctx, pipe.x, -12, DIFFICULTY_CONFIG.pipeWidth, pipe.top + 4, accent);
    drawPipeBody(
      ctx,
      pipe.x,
      bottomY,
      DIFFICULTY_CONFIG.pipeWidth,
      HEIGHT - GROUND_HEIGHT - bottomY + 3,
      accent
    );
    drawGateCap(ctx, pipe.x - 7, pipe.top - 18, DIFFICULTY_CONFIG.pipeWidth + 14, accent);
    drawGateCap(ctx, pipe.x - 7, pipe.top + pipe.gap, DIFFICULTY_CONFIG.pipeWidth + 14, accent);

    ctx.save();
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.82;
    ctx.font = '950 9px Inter, system-ui';
    ctx.textAlign = 'center';
    if (pipe.top > 46) ctx.fillText('369', pipe.x + DIFFICULTY_CONFIG.pipeWidth / 2, pipe.top - 27);
    ctx.fillText('369', pipe.x + DIFFICULTY_CONFIG.pipeWidth / 2, pipe.top + pipe.gap + 35);
    ctx.restore();
  }
}

function drawPipeBody(ctx, x, y, width, height, accent) {
  if (height <= 0) return;
  const body = ctx.createLinearGradient(x, 0, x + width, 0);
  body.addColorStop(0, '#080b18');
  body.addColorStop(0.5, '#202844');
  body.addColorStop(1, '#070a15');
  ctx.fillStyle = body;
  fillRoundRect(ctx, x, y, width, height, 7);

  ctx.strokeStyle = accent;
  ctx.globalAlpha = 0.82;
  ctx.lineWidth = 2;
  roundRect(ctx, x + 1, y + 1, width - 2, height - 2, 7);
  ctx.stroke();
  ctx.globalAlpha = 1;

  const rail = ctx.createLinearGradient(x + 10, 0, x + 16, 0);
  rail.addColorStop(0, accent);
  rail.addColorStop(1, 'rgba(255,255,255,0.12)');
  ctx.fillStyle = rail;
  fillRoundRect(ctx, x + 10, y + 8, 6, Math.max(0, height - 16), 3);
}

function drawGateCap(ctx, x, y, width, accent) {
  ctx.save();
  ctx.shadowColor = accent;
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#0b0f20';
  fillRoundRect(ctx, x, y, width, 18, 5);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, x + 1, y + 1, width - 2, 16, 5);
  ctx.stroke();
  ctx.restore();
}

function drawArcadeGround(ctx, offset) {
  const groundY = HEIGHT - GROUND_HEIGHT;
  const ground = ctx.createLinearGradient(0, groundY, 0, HEIGHT);
  ground.addColorStop(0, '#0b1830');
  ground.addColorStop(1, '#02040b');
  ctx.fillStyle = ground;
  ctx.fillRect(0, groundY, WIDTH, GROUND_HEIGHT);

  ctx.save();
  ctx.shadowColor = '#5ff3ff';
  ctx.shadowBlur = 14;
  ctx.fillStyle = '#5ff3ff';
  ctx.fillRect(0, groundY, WIDTH, 3);
  ctx.restore();

  ctx.strokeStyle = 'rgba(95, 243, 255, 0.28)';
  ctx.lineWidth = 1;
  for (let y = groundY + 13; y < HEIGHT; y += 12) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(WIDTH, y);
    ctx.stroke();
  }
  for (let x = -60; x < WIDTH + 70; x += 44) {
    const shiftedX = x - (offset % 44);
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2 + (shiftedX - WIDTH / 2) * 0.42, groundY);
    ctx.lineTo(shiftedX, HEIGHT);
    ctx.stroke();
  }
}

function drawArcadePlayer(ctx, player, logo, running) {
  ctx.save();
  ctx.translate(player.x + PLAYER_SIZE / 2, player.y + PLAYER_SIZE / 2);
  ctx.rotate(Math.max(-0.35, Math.min(0.45, player.velocity / 10)));

  if (running) {
    const flame = ctx.createLinearGradient(-36, 0, -15, 0);
    flame.addColorStop(0, 'rgba(95, 243, 255, 0)');
    flame.addColorStop(0.48, '#5ff3ff');
    flame.addColorStop(1, '#ffffff');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-15, -7);
    ctx.lineTo(-38, 0);
    ctx.lineTo(-15, 7);
    ctx.closePath();
    ctx.fill();
  }

  ctx.save();
  ctx.shadowColor = '#ffd447';
  ctx.shadowBlur = 20;
  ctx.fillStyle = '#ffffff';
  fillRoundRect(ctx, -17, -17, 34, 34, 10);
  ctx.restore();

  ctx.save();
  roundRect(ctx, -15, -15, 30, 30, 8);
  ctx.clip();
  if (logo) {
    ctx.drawImage(logo, -15, -15, 30, 30);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-15, -15, 30, 30);
    ctx.fillStyle = '#090a0d';
    ctx.font = '950 10px Inter, system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('369', 0, 4);
  }
  ctx.restore();

  ctx.strokeStyle = '#ffd447';
  ctx.lineWidth = 2;
  roundRect(ctx, -16, -16, 32, 32, 9);
  ctx.stroke();
  ctx.restore();
}

function drawArcadeEffects(ctx, effects) {
  for (const effect of effects) {
    ctx.save();
    ctx.globalAlpha = effect.alpha;
    ctx.shadowColor = effect.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = effect.color;
    ctx.font = '950 19px Inter, system-ui';
    ctx.fillText(effect.text, effect.x, effect.y);
    ctx.restore();
  }
}

function drawArcadeHud(ctx, state, difficulty) {
  const hud = ctx.createLinearGradient(16, 14, 196, 64);
  hud.addColorStop(0, 'rgba(5, 8, 22, 0.9)');
  hud.addColorStop(1, 'rgba(18, 24, 54, 0.76)');
  ctx.fillStyle = hud;
  fillRoundRect(ctx, 14, 14, 178, 54, 16);
  ctx.strokeStyle = 'rgba(95, 243, 255, 0.42)';
  ctx.lineWidth = 1;
  roundRect(ctx, 14.5, 14.5, 177, 53, 16);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = `${state.scorePulse > 0 ? 950 : 850} ${state.scorePulse > 0 ? 34 : 30}px Inter, system-ui`;
  ctx.fillText(String(state.score), 27, 52);
  ctx.fillStyle = '#8ba7bd';
  ctx.font = '850 9px Inter, system-ui';
  ctx.fillText('PUNTI', 77, 37);
  ctx.fillStyle = '#5ff3ff';
  ctx.font = '900 11px Inter, system-ui';
  ctx.fillText(difficulty.label.toUpperCase(), 77, 53);

  ctx.fillStyle = 'rgba(5, 8, 22, 0.7)';
  fillRoundRect(ctx, 236, 15, 168, 54, 16);
  ctx.strokeStyle = 'rgba(255, 212, 71, 0.36)';
  roundRect(ctx, 236.5, 15.5, 167, 53, 16);
  ctx.stroke();
  ctx.fillStyle = '#ffd447';
  ctx.font = '950 10px Inter, system-ui';
  ctx.fillText('369 / FLIGHT', 250, 36);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.13)';
  fillRoundRect(ctx, 250, 46, 138, 8, 4);
  const meter = ctx.createLinearGradient(250, 0, 388, 0);
  meter.addColorStop(0, '#5ff3ff');
  meter.addColorStop(1, '#ffd447');
  ctx.fillStyle = meter;
  fillRoundRect(ctx, 250, 46, Math.max(6, 138 * difficulty.progress), 8, 4);
}

function wrapped(value, span) {
  return ((value % span) + span) % span;
}

function getDifficultyLevel({ score = 0, elapsedMs = 0, userLevel = 'Bronzo' }) {
  const levelName = LEVEL_NAMES.includes(userLevel) ? userLevel : 'Bronzo';
  const elapsedSeconds = Math.max(0, elapsedMs / 1000);
  const raw =
    1 -
    Math.exp(
      -(score * DIFFICULTY_CONFIG.scoreWeight +
        elapsedSeconds * DIFFICULTY_CONFIG.timeWeight +
        DIFFICULTY_CONFIG.levelBoost[levelName])
    );
  const progress = clamp(raw, 0, DIFFICULTY_CONFIG.maxDifficulty);
  const speed = lerp(DIFFICULTY_CONFIG.baseSpeed, DIFFICULTY_CONFIG.maxSpeed, progress);
  const gap = Math.round(lerp(DIFFICULTY_CONFIG.baseGap, DIFFICULTY_CONFIG.minGap, progress));
  const spacing = Math.round(lerp(DIFFICULTY_CONFIG.baseSpacing, DIFFICULTY_CONFIG.minSpacing, progress));
  const gravity = lerp(DIFFICULTY_CONFIG.baseGravity, DIFFICULTY_CONFIG.maxGravity, progress);

  return {
    progress,
    speed,
    gap,
    spacing,
    gravity,
    label: progress > 0.78 ? 'Esperto' : progress > 0.48 ? 'Medio' : 'Soft'
  };
}

function createPipe(x, difficulty) {
  const minTop = 82;
  const maxTop = HEIGHT - GROUND_HEIGHT - difficulty.gap - 74;
  return {
    x,
    top: minTop + Math.floor(Math.random() * Math.max(1, maxTop - minTop)),
    gap: difficulty.gap,
    scored: false
  };
}

function normalizeGameState(state) {
  const fallbackDifficulty = getDifficultyLevel({ score: 0, elapsedMs: 0, userLevel: 'Bronzo' });
  const player = state?.player || { x: 86, y: HEIGHT / 2 - PLAYER_SIZE / 2, velocity: 0 };
  const pipes = Array.isArray(state?.pipes)
    ? state.pipes.filter(
        (pipe) =>
          Number.isFinite(pipe.x) &&
          Number.isFinite(pipe.top) &&
          Number.isFinite(pipe.gap) &&
          pipe.gap > 0
      )
    : [];
  return {
    player: {
      x: Number.isFinite(player.x) ? clamp(player.x, 12, WIDTH - PLAYER_SIZE - 12) : 86,
      y: Number.isFinite(player.y) ? clamp(player.y, 0, HEIGHT - GROUND_HEIGHT - PLAYER_SIZE) : HEIGHT / 2 - PLAYER_SIZE / 2,
      velocity: Number.isFinite(player.velocity) ? clamp(player.velocity, -12, 12) : 0
    },
    pipes:
      pipes.length > 0
        ? pipes
        : [createPipe(WIDTH + 100, fallbackDifficulty), createPipe(WIDTH + 100 + fallbackDifficulty.spacing, fallbackDifficulty)],
    clouds: Array.isArray(state?.clouds)
      ? state.clouds.filter((cloud) => Number.isFinite(cloud.x) && Number.isFinite(cloud.y))
      : [
          { x: 80, y: 92 },
          { x: 250, y: 150 },
          { x: 390, y: 110 }
        ],
    effects: Array.isArray(state?.effects) ? state.effects : [],
    groundOffset: Number.isFinite(state?.groundOffset) ? state.groundOffset : 0,
    scorePulse: Number.isFinite(state?.scorePulse) ? state.scorePulse : 0,
    userLevel: LEVEL_NAMES.includes(state?.userLevel) ? state.userLevel : 'Bronzo',
    score: Number.isFinite(state?.score) ? state.score : 0,
    running: Boolean(state?.running),
    paused: Boolean(state?.paused),
    startedAt: Number.isFinite(state?.startedAt) ? state.startedAt : null,
    runId: state?.runId || null
  };
}

function lerp(start, end, progress) {
  return start + (end - start) * progress;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function fillRoundRect(ctx, x, y, width, height, radius) {
  if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(width) || !Number.isFinite(height)) {
    return;
  }
  if (width <= 0 || height <= 0) return;
  roundRect(ctx, x, y, width, height, radius);
  ctx.fill();
}

function roundRect(ctx, x, y, width, height, radius) {
  const safeRadius = Math.min(Math.max(0, radius), Math.abs(width) / 2, Math.abs(height) / 2);
  ctx.beginPath();
  ctx.moveTo(x + safeRadius, y);
  ctx.arcTo(x + width, y, x + width, y + height, safeRadius);
  ctx.arcTo(x + width, y + height, x, y + height, safeRadius);
  ctx.arcTo(x, y + height, x, y, safeRadius);
  ctx.arcTo(x, y, x + width, y, safeRadius);
  ctx.closePath();
}

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { pickRandom } from '../data/clubs';
import { formatMoney, generateKeyMomentsForMatch, getClubOvr, getClubStarters } from '../engine/simulation';
import { Club, Fixture, KeyMoment, MatchResultSummary } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { PitchCanvas, PitchOutcome } from './PitchCanvas';
import { ArrowRight, FastForward, Play, Trophy } from 'lucide-react';

interface MatchModalProps {
  fixture: Fixture;
  userClubId: string;
  homeClub: Club;
  awayClub: Club;
  onFinishMatch: (
    homeGoals: number,
    awayGoals: number,
    goalScorers: { clubId: string; playerName: string; minute: number }[]
  ) => MatchResultSummary;
  onCloseSummary: () => void;
}

const AMBIENT_LINES = [
  'Posse de bola disputada no círculo central.',
  'Lateral sobe pela ponta tentando o cruzamento.',
  'Marcação alta pressionando a saída de bola.',
  'Torcida empurra o time das arquibancadas!',
  'Bola trabalhada de pé em pé no meio-campo.',
  'Zagueiro afasta o perigo de cabeça.',
];

export const MatchModal: React.FC<MatchModalProps> = ({
  fixture,
  userClubId,
  homeClub,
  awayClub,
  onFinishMatch,
  onCloseSummary,
}) => {
  const isUserHome = fixture.homeClubId === userClubId;
  const userClub = isUserHome ? homeClub : awayClub;
  const oppClub = isUserHome ? awayClub : homeClub;

  const keyMoments = useMemo(
    () => generateKeyMomentsForMatch(userClub, oppClub),
    [userClub, oppClub]
  );

  const [minute, setMinute] = useState(0);
  const [speed, setSpeed] = useState<1 | 2>(1);
  const [homeGoals, setHomeGoals] = useState(0);
  const [awayGoals, setAwayGoals] = useState(0);
  const [goalScorers, setGoalScorers] = useState<
    { clubId: string; playerName: string; minute: number }[]
  >([]);
  const [feed, setFeed] = useState<{ min: number; text: string; highlight?: 'goal' | 'opp' | 'moment' }[]>([
    { min: 0, text: `Apita o árbitro! Rola a bola em ${homeClub.stadium}.` },
  ]);
  const [activeMomentIdx, setActiveMomentIdx] = useState<number | null>(null);
  const [summary, setSummary] = useState<MatchResultSummary | null>(null);

  const triggeredRef = useRef<Set<number>>(new Set());
  const bgGoalCheckedRef = useRef<Set<number>>(new Set());
  const whistleStartPlayed = useRef(false);

  useEffect(() => {
    if (!whistleStartPlayed.current) {
      whistleStartPlayed.current = true;
      soundEngine.playWhistle('start');
    }
  }, []);

  // Match clock loop
  useEffect(() => {
    if (activeMomentIdx !== null || summary !== null) return;

    const intervalMs = speed === 2 ? 75 : 145;
    const timer = setInterval(() => {
      setMinute((prev) => {
        const next = prev + 1;

        // Check if a Key Moment occurs on this minute
        const kmIdx = keyMoments.findIndex((k) => k.minute === next);
        if (kmIdx !== -1 && !triggeredRef.current.has(kmIdx)) {
          triggeredRef.current.add(kmIdx);
          const km = keyMoments[kmIdx];
          setFeed((f) => [
            { min: next, text: `LANCE-CHAVE: ${km.title}`, highlight: 'moment' },
            ...f,
          ]);
          setActiveMomentIdx(kmIdx);
          return next;
        }

        // Occasional ambient text
        if (next % 11 === 0 && next < 90) {
          setFeed((f) => [{ min: next, text: pickRandom(AMBIENT_LINES) }, ...f]);
        }

        // Rare background goal chance from non-key moments (realistic simulation)
        if (next === 34 || next === 72) {
          if (!bgGoalCheckedRef.current.has(next)) {
            bgGoalCheckedRef.current.add(next);
            const hOvr = getClubOvr(homeClub) + 2;
            const aOvr = getClubOvr(awayClub);
            const diff = hOvr - aOvr;
            if (Math.random() < 0.14) {
              const homeScores = Math.random() < 0.5 + diff * 0.015;
              const scoringClub = homeScores ? homeClub : awayClub;
              const starters = getClubStarters(scoringClub);
              const scorer =
                pickRandom(starters.filter((p) => p.position === 'ATA' || p.position === 'MEI')) ||
                starters[0];
              if (homeScores) setHomeGoals((g) => g + 1);
              else setAwayGoals((g) => g + 1);
              setGoalScorers((gs) => [...gs, { clubId: scoringClub.id, playerName: scorer.name, minute: next }]);
              setFeed((f) => [
                {
                  min: next,
                  text: `GOL! ${scorer.name} (${scoringClub.shortName}) balança as redes!`,
                  highlight: scoringClub.id === userClubId ? 'goal' : 'opp',
                },
                ...f,
              ]);
            }
          }
        }

        if (next >= 90) {
          clearInterval(timer);
          soundEngine.playWhistle('end');
          return 90;
        }

        return next;
      });
    }, intervalMs);

    return () => clearInterval(timer);
  }, [activeMomentIdx, summary, speed, keyMoments, homeClub, awayClub, userClubId]);

  // Trigger final summary once minute reaches 90 and no active moment is open
  useEffect(() => {
    if (minute >= 90 && activeMomentIdx === null && summary === null) {
      const res = onFinishMatch(homeGoals, awayGoals, goalScorers);
      setSummary(res);
    }
  }, [minute, activeMomentIdx, summary, homeGoals, awayGoals, goalScorers, onFinishMatch]);

  const handleMomentComplete = (outcome: PitchOutcome) => {
    if (activeMomentIdx === null) return;
    const km: KeyMoment = keyMoments[activeMomentIdx];
    const isAttack = km.type === 'ATTACK_BUILD' || km.type === 'ATTACK_SHOT';

    if (isAttack) {
      if (outcome.success) {
        if (isUserHome) setHomeGoals((g) => g + 1);
        else setAwayGoals((g) => g + 1);
        setGoalScorers((gs) => [
          ...gs,
          { clubId: userClubId, playerName: km.player.name, minute: km.minute },
        ]);
        setFeed((f) => [
          { min: km.minute, text: `GOL DO ${userClub.shortName}! ${outcome.detail}`, highlight: 'goal' },
          ...f,
        ]);
      } else {
        setFeed((f) => [{ min: km.minute, text: outcome.detail }, ...f]);
      }
    } else {
      // Defensive moment
      if (outcome.success) {
        setFeed((f) => [
          { min: km.minute, text: `SALVOU! ${outcome.detail}` },
          ...f,
        ]);
      } else {
        const oppStarters = getClubStarters(oppClub);
        const oppScorer =
          pickRandom(oppStarters.filter((p) => p.position === 'ATA' || p.position === 'MEI')) ||
          oppStarters[0];
        if (isUserHome) setAwayGoals((g) => g + 1);
        else setHomeGoals((g) => g + 1);
        setGoalScorers((gs) => [
          ...gs,
          { clubId: oppClub.id, playerName: oppScorer.name, minute: km.minute },
        ]);
        setFeed((f) => [
          {
            min: km.minute,
            text: `GOL DO ${oppClub.shortName}! ${oppScorer.name} aproveitou a brecha.`,
            highlight: 'opp',
          },
          ...f,
        ]);
      }
    }

    setActiveMomentIdx(null);
  };

  const activeMoment = activeMomentIdx !== null ? keyMoments[activeMomentIdx] : null;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
      <div className="w-full max-w-xl bg-[#121A23] border border-slate-700/80 rounded-2xl shadow-2xl overflow-hidden my-auto">
        {/* Top Scoreboard */}
        <div className="bg-[#0B1117] px-4 py-3 border-b border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-2">
            <span>Rodada {fixture.round} · Série {fixture.division}</span>
            <span className="font-mono-num text-amber-400 font-bold">
              {minute}&apos; {minute >= 90 ? 'FIM DE JOGO' : activeMoment ? 'LANCE-CHAVE' : 'EM JOGO'}
            </span>
          </div>

          <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <ClubCrest club={homeClub} size={36} />
              <div className="min-w-0">
                <p className={`text-sm font-semibold truncate ${isUserHome ? 'text-amber-300' : 'text-slate-100'}`}>
                  {homeClub.name}
                </p>
                <p className="text-[11px] text-slate-400">Casa · OVR {getClubOvr(homeClub)}</p>
              </div>
            </div>

            <div className="px-4 py-1.5 rounded-lg bg-slate-900 border border-slate-700 font-display text-3xl font-extrabold tracking-wider text-white tabular-nums">
              {homeGoals} <span className="text-slate-500 text-xl">-</span> {awayGoals}
            </div>

            <div className="flex items-center justify-end gap-2.5 min-w-0 text-right">
              <div className="min-w-0">
                <p className={`text-sm font-semibold truncate ${!isUserHome ? 'text-amber-300' : 'text-slate-100'}`}>
                  {awayClub.name}
                </p>
                <p className="text-[11px] text-slate-400">Visitante · OVR {getClubOvr(awayClub)}</p>
              </div>
              <ClubCrest club={awayClub} size={36} />
            </div>
          </div>

          {/* Match progress bar */}
          <div className="mt-3 h-1.5 w-full bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-emerald-500 transition-all duration-150"
              style={{ width: `${(minute / 90) * 100}%` }}
            />
          </div>
        </div>

        {/* Body */}
        <div className="p-4">
          {activeMoment ? (
            <div className="flex flex-col items-center">
              <div className="w-full flex items-center justify-between mb-2 px-1">
                <div>
                  <span className="text-xs font-mono-num text-amber-400 font-bold">
                    {activeMoment.minute}&apos; · {activeMoment.title}
                  </span>
                  <p className="text-xs text-slate-300">{activeMoment.description}</p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <span className="text-[11px] text-slate-400 block">Jogador</span>
                  <span className="text-xs font-semibold text-white">
                    {activeMoment.player.name} ({activeMoment.player.overall})
                  </span>
                </div>
              </div>

              <PitchCanvas
                key={activeMoment.id}
                mode={activeMoment.type}
                playerName={activeMoment.player.name}
                playerPos={activeMoment.player.position}
                playerOvr={activeMoment.player.overall}
                opponentOvr={activeMoment.opponentOvr}
                userColor={userClub.primaryColor}
                userSecondary={userClub.secondaryColor}
                oppColor={oppClub.primaryColor}
                oppSecondary={oppClub.secondaryColor}
                onComplete={handleMomentComplete}
              />
            </div>
          ) : summary ? (
            <div className="space-y-4">
              <div className="text-center py-2">
                <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-amber-500/15 text-amber-400 mb-2">
                  <Trophy className="w-6 h-6" />
                </div>
                <h3 className="font-display text-2xl font-bold text-white uppercase tracking-wide">
                  {(() => {
                    const ug = isUserHome ? summary.homeGoals : summary.awayGoals;
                    const og = isUserHome ? summary.awayGoals : summary.homeGoals;
                    if (ug > og) return 'Vitória Conquistada!';
                    if (ug === og) return 'Empate na Rodada';
                    return 'Derrota no Placar';
                  })()}
                </h3>
                <p className="text-sm text-emerald-400 font-medium mt-1">
                  Receita da partida: +{formatMoney(summary.rewardMoney)}
                </p>
              </div>

              {summary.goalScorers.length > 0 && (
                <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-3">
                  <p className="text-xs font-semibold text-slate-400 mb-2">Gols da Partida</p>
                  <div className="space-y-1 text-sm">
                    {summary.goalScorers.map((g, i) => {
                      const isMine = g.clubId === userClubId;
                      return (
                        <div key={i} className="flex items-center justify-between">
                          <span className={isMine ? 'text-emerald-300 font-medium' : 'text-slate-300'}>
                            {g.playerName} ({g.clubId === homeClub.id ? homeClub.shortName : awayClub.shortName})
                          </span>
                          <span className="font-mono-num text-xs text-slate-400">{g.minute}&apos;</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {summary.xpGainedPlayers.length > 0 && (
                <div className="bg-emerald-950/30 border border-emerald-800/50 rounded-xl p-3">
                  <p className="text-xs font-semibold text-emerald-300 mb-1.5">
                    Evolução Pós-Jogo (Minutos em Campo)
                  </p>
                  <div className="space-y-1">
                    {summary.xpGainedPlayers.map((p) => (
                      <div key={p.playerId} className="flex items-center justify-between text-xs">
                        <span className="text-slate-200">{p.name}</span>
                        <span className="font-mono-num text-emerald-400 font-bold">
                          OVR {p.oldOvr} → {p.newOvr} (+1)
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  onCloseSummary();
                }}
                className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>Voltar ao Clube</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Speed Toggle */}
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-400">Narração ao vivo</span>
                <button
                  type="button"
                  onClick={() => setSpeed((s) => (s === 1 ? 2 : 1))}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors cursor-pointer ${
                    speed === 2
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                      : 'bg-slate-800 border-slate-700 text-slate-300'
                  }`}
                >
                  {speed === 2 ? <FastForward className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>Velocidade {speed}x</span>
                </button>
              </div>

              {/* Commentary Feed */}
              <div className="h-64 overflow-y-auto bg-[#0B1117] border border-slate-800 rounded-xl p-3 space-y-2">
                {feed.map((item, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2.5 text-sm py-1.5 border-b border-slate-800/60 last:border-none ${
                      item.highlight === 'goal'
                        ? 'text-emerald-400 font-semibold'
                        : item.highlight === 'opp'
                        ? 'text-rose-400 font-semibold'
                        : item.highlight === 'moment'
                        ? 'text-amber-300 font-semibold'
                        : 'text-slate-300'
                    }`}
                  >
                    <span className="font-mono-num text-xs text-slate-500 shrink-0 w-7 pt-0.5">
                      {item.min}&apos;
                    </span>
                    <span className="leading-snug">{item.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

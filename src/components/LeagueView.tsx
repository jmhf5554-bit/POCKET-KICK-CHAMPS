import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { formatMoney, getClubOvr, sortStandings } from '../engine/simulation';
import { CareerState, DivisionId } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { Calendar, Play, Trophy } from 'lucide-react';

interface LeagueViewProps {
  career: CareerState;
  onStartNextMatch: () => void;
  onFinishSeason: () => void;
}

export const LeagueView: React.FC<LeagueViewProps> = ({
  career,
  onStartNextMatch,
  onFinishSeason,
}) => {
  const userClub = career.clubs[career.userClubId];
  const [selectedDiv, setSelectedDiv] = useState<DivisionId>(userClub.division);

  const nextFixture = career.fixtures.find(
    (f) =>
      f.round === career.currentRound &&
      !f.played &&
      (f.homeClubId === career.userClubId || f.awayClubId === career.userClubId)
  );

  const homeClub = nextFixture ? career.clubs[nextFixture.homeClubId] : null;
  const awayClub = nextFixture ? career.clubs[nextFixture.awayClubId] : null;

  const standings = sortStandings(career.standings[selectedDiv]);
  const roundFixtures = career.fixtures.filter(
    (f) => f.round === Math.min(career.currentRound, career.totalRounds) && f.division === selectedDiv
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left / Top Column: Next Match Card + Round Fixtures */}
      <div className="lg:col-span-5 space-y-5">
        {career.seasonFinished ? (
          <div className="bg-[#141E28] border border-amber-500/40 rounded-2xl p-5 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-display text-2xl font-bold text-white uppercase">
                Fim da Temporada {career.season}
              </h2>
              <p className="text-sm text-slate-300 mt-1">
                Todas as 18 rodadas da Série {userClub.division} foram disputadas. Confira sua posição e avance para a próxima temporada.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onFinishSeason();
              }}
              className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition-colors cursor-pointer"
            >
              Encerrar Temporada &amp; Ver Promoções
            </button>
          </div>
        ) : nextFixture && homeClub && awayClub ? (
          <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1.5 font-medium text-slate-300">
                <Calendar className="w-3.5 h-3.5 text-amber-400" />
                Próximo Confronto · Rodada {career.currentRound}/{career.totalRounds}
              </span>
              <span>Série {userClub.division}</span>
            </div>

            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2">
              <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                <ClubCrest club={homeClub} size={52} />
                <p className="text-sm font-semibold text-white truncate w-full">{homeClub.name}</p>
                <span className="font-mono-num text-xs text-slate-400">
                  OVR {getClubOvr(homeClub)} · Casa
                </span>
              </div>

              <div className="font-display text-2xl font-extrabold text-slate-500 px-2">VS</div>

              <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                <ClubCrest club={awayClub} size={52} />
                <p className="text-sm font-semibold text-white truncate w-full">{awayClub.name}</p>
                <span className="font-mono-num text-xs text-slate-400">
                  OVR {getClubOvr(awayClub)} · Visitante
                </span>
              </div>
            </div>

            <div className="text-xs text-slate-400 text-center">
              Estádio: {homeClub.stadium} · Caixa atual: {formatMoney(userClub.budget)}
            </div>

            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onStartNextMatch();
              }}
              className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 active:scale-[0.99] text-slate-950 font-display text-lg font-extrabold tracking-wide uppercase flex items-center justify-center gap-2 transition-all cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Jogar Partida</span>
            </button>
          </div>
        ) : null}

        {/* Round Schedule */}
        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4">
          <h3 className="text-sm font-semibold text-slate-200 mb-3">
            Jogos da Rodada {Math.min(career.currentRound, career.totalRounds)} · Série {selectedDiv}
          </h3>
          <div className="divide-y divide-slate-800/70">
            {roundFixtures.map((f) => {
              const h = career.clubs[f.homeClubId];
              const a = career.clubs[f.awayClubId];
              const isUserMatch = f.homeClubId === userClub.id || f.awayClubId === userClub.id;
              return (
                <div
                  key={f.id}
                  className={`py-2.5 flex items-center justify-between gap-2 text-xs ${
                    isUserMatch ? 'text-amber-300 font-semibold' : 'text-slate-300'
                  }`}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <ClubCrest club={h} size={22} />
                    <span className="truncate">{h.name}</span>
                  </div>
                  <span className="font-mono-num px-2 py-0.5 bg-slate-900 rounded text-slate-200 shrink-0">
                    {f.played ? `${f.homeGoals} - ${f.awayGoals}` : 'vs'}
                  </span>
                  <div className="flex items-center justify-end gap-2 flex-1 min-w-0 text-right">
                    <span className="truncate">{a.name}</span>
                    <ClubCrest club={a} size={22} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right Column: Dynamic Standings Table */}
      <div className="lg:col-span-7 bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
              Tabela de Classificação
            </h2>
            <p className="text-xs text-slate-400">
              Temporada {career.season} · Top 2 sobem · 2 últimos caem
            </p>
          </div>

          {/* Division Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-lg border border-slate-800">
            {(['A', 'B', 'C'] as DivisionId[]).map((div) => (
              <button
                key={div}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setSelectedDiv(div);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedDiv === div
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Série {div}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-[11px] font-semibold text-slate-400">
                <th className="py-2 pr-2 w-8">#</th>
                <th className="py-2 pr-2">Clube</th>
                <th className="py-2 px-1.5 text-right font-mono-num">P</th>
                <th className="py-2 px-1.5 text-right font-mono-num">J</th>
                <th className="py-2 px-1.5 text-right font-mono-num">V</th>
                <th className="py-2 px-1.5 text-right font-mono-num">E</th>
                <th className="py-2 px-1.5 text-right font-mono-num">D</th>
                <th className="py-2 pl-1.5 text-right font-mono-num">SG</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 text-sm">
              {standings.map((row, idx) => {
                const club = career.clubs[row.clubId];
                const pos = idx + 1;
                const isUser = row.clubId === career.userClubId;
                const isPromo = pos <= 2 && selectedDiv !== 'A';
                const isChampion = pos === 1 && selectedDiv === 'A';
                const isRelegation = pos >= 9 && selectedDiv !== 'C';
                const gd = row.gf - row.ga;

                return (
                  <tr
                    key={row.clubId}
                    className={`transition-colors ${
                      isUser ? 'bg-amber-500/10' : 'hover:bg-slate-800/35'
                    }`}
                  >
                    <td className="py-2.5 pr-2 font-mono-num text-xs font-bold">
                      <span
                        className={
                          isChampion
                            ? 'text-amber-400'
                            : isPromo
                            ? 'text-emerald-400'
                            : isRelegation
                            ? 'text-rose-400'
                            : 'text-slate-400'
                        }
                      >
                        {pos}
                      </span>
                    </td>
                    <td className="py-2.5 pr-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <ClubCrest club={club} size={24} />
                        <span
                          className={`truncate text-xs sm:text-sm ${
                            isUser ? 'font-bold text-amber-300' : 'font-medium text-slate-200'
                          }`}
                        >
                          {club.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-1.5 text-right font-mono-num font-bold text-white">
                      {row.points}
                    </td>
                    <td className="py-2.5 px-1.5 text-right font-mono-num text-xs text-slate-400">
                      {row.played}
                    </td>
                    <td className="py-2.5 px-1.5 text-right font-mono-num text-xs text-slate-300">
                      {row.won}
                    </td>
                    <td className="py-2.5 px-1.5 text-right font-mono-num text-xs text-slate-400">
                      {row.drawn}
                    </td>
                    <td className="py-2.5 px-1.5 text-right font-mono-num text-xs text-slate-400">
                      {row.lost}
                    </td>
                    <td
                      className={`py-2.5 pl-1.5 text-right font-mono-num text-xs ${
                        gd > 0 ? 'text-emerald-400' : gd < 0 ? 'text-rose-400' : 'text-slate-400'
                      }`}
                    >
                      {gd > 0 ? `+${gd}` : gd}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Clear explicit legend (not hue-only) */}
        <div className="mt-4 pt-3 border-t border-slate-800 flex flex-wrap items-center gap-4 text-xs text-slate-400">
          {selectedDiv === 'A' ? (
            <span className="text-amber-400">1º Título da Série A</span>
          ) : (
            <span className="text-emerald-400">1º–2º Acesso de Divisão</span>
          )}
          {selectedDiv !== 'C' && <span className="text-rose-400">9º–10º Rebaixamento</span>}
        </div>
      </div>
    </div>
  );
};

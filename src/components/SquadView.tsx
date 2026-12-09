import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { FORMATIONS } from '../data/clubs';
import { formatMoney, getClubOvr, getClubStarters } from '../engine/simulation';
import { Club, FormationId, Player, Position } from '../types/game';
import { ArrowLeftRight, Sparkles, Wand2 } from 'lucide-react';

interface SquadViewProps {
  club: Club;
  onChangeFormation: (formation: FormationId) => void;
  onSwapPlayers: (playerAId: string, playerBId: string) => void;
  onAutoLineup: () => void;
  onQuickSellPlayer: (playerId: string) => void;
}

const POS_COLORS: Record<Position, string> = {
  GOL: 'text-amber-300 bg-amber-500/15 border-amber-500/30',
  DEF: 'text-sky-300 bg-sky-500/15 border-sky-500/30',
  MEI: 'text-emerald-300 bg-emerald-500/15 border-emerald-500/30',
  ATA: 'text-rose-300 bg-rose-500/15 border-rose-500/30',
};

export const SquadView: React.FC<SquadViewProps> = ({
  club,
  onChangeFormation,
  onSwapPlayers,
  onAutoLineup,
  onQuickSellPlayer,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const starterSet = new Set(club.starterIds);
  const starters = getClubStarters(club);
  const bench = club.squad.filter((p) => !starterSet.has(p.id));

  const posOrder: Record<Position, number> = { GOL: 0, DEF: 1, MEI: 2, ATA: 3 };
  const sortedStarters = [...starters].sort((a, b) => posOrder[a.position] - posOrder[b.position]);
  const sortedBench = [...bench].sort((a, b) => b.overall - a.overall);

  const handleSelect = (id: string) => {
    soundEngine.playClick();
    if (!selectedId) {
      setSelectedId(id);
      return;
    }
    if (selectedId === id) {
      setSelectedId(null);
      return;
    }
    onSwapPlayers(selectedId, id);
    setSelectedId(null);
  };

  const renderTacticalPitchNodes = () => {
    const gks = sortedStarters.filter((p) => p.position === 'GOL');
    const defs = sortedStarters.filter((p) => p.position === 'DEF');
    const mids = sortedStarters.filter((p) => p.position === 'MEI');
    const atts = sortedStarters.filter((p) => p.position === 'ATA');

    const renderRow = (players: Player[]) => (
      <div className="flex items-center justify-around w-full px-2">
        {players.map((p) => {
          const isSelected = selectedId === p.id;
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelect(p.id)}
              className={`flex flex-col items-center group cursor-pointer transition-transform ${
                isSelected ? 'scale-110' : 'hover:scale-105'
              }`}
            >
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-mono-num text-xs font-bold border-2 shadow-md ${
                  isSelected
                    ? 'ring-2 ring-amber-400 border-amber-300'
                    : 'border-white/80'
                }`}
                style={{
                  backgroundColor: p.position === 'GOL' ? '#FACC15' : club.primaryColor,
                  color:
                    p.position === 'GOL' ||
                    club.primaryColor === '#F8FAFC' ||
                    club.primaryColor === '#EAB308'
                      ? '#0F172A'
                      : '#FFFFFF',
                }}
              >
                {p.overall}
              </div>
              <span className="mt-1 px-1.5 py-0.5 rounded bg-black/70 text-[10px] font-medium text-white max-w-[68px] truncate">
                {p.name.split(' ').slice(-1)[0]}
              </span>
            </button>
          );
        })}
      </div>
    );

    return (
      <div className="relative rounded-2xl overflow-hidden border border-slate-700/80 pitch-stripes p-4 min-h-[300px] flex flex-col justify-between">
        {/* Subtle pitch lines */}
        <div className="absolute inset-3 border border-white/30 rounded-lg pointer-events-none" />
        <div className="absolute left-3 right-3 top-1/2 border-t border-white/30 pointer-events-none" />
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-20 h-20 rounded-full border border-white/30 pointer-events-none" />

        <div className="relative z-10 flex flex-col justify-between h-[268px]">
          {renderRow(atts)}
          {renderRow(mids)}
          {renderRow(defs)}
          {renderRow(gks)}
        </div>
      </div>
    );
  };

  const renderPlayerRow = (p: Player, isStarter: boolean) => {
    const isSelected = selectedId === p.id;
    const canQuickSell = club.squad.length > 12;

    return (
      <div
        key={p.id}
        onClick={() => handleSelect(p.id)}
        className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl border transition-colors cursor-pointer ${
          isSelected
            ? 'bg-amber-500/15 border-amber-400'
            : 'bg-slate-900/60 border-slate-800/80 hover:border-slate-700'
        }`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <span
            className={`w-10 py-1 text-center rounded text-[11px] font-mono-num font-bold border shrink-0 ${
              POS_COLORS[p.position]
            }`}
          >
            {p.position}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-semibold text-white truncate">{p.name}</p>
              {p.isWonderkid && (
                <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0" aria-label="Joia Rara" />
              )}
            </div>
            <p className="text-xs text-slate-400">
              {p.age} anos · Pot. <span className="font-mono-num text-slate-300">{p.potential}</span> ·{' '}
              {formatMoney(p.value)}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {/* Energy bar */}
          <div className="hidden sm:flex flex-col items-end w-16">
            <span className="text-[10px] text-slate-400 font-mono-num">Energia {p.energy}%</span>
            <div className="w-full h-1.5 bg-slate-800 rounded-full overflow-hidden mt-0.5">
              <div
                className={`h-full ${
                  p.energy >= 70 ? 'bg-emerald-500' : p.energy >= 50 ? 'bg-amber-500' : 'bg-rose-500'
                }`}
                style={{ width: `${p.energy}%` }}
              />
            </div>
          </div>

          <div className="text-right">
            <span className="font-mono-num text-base font-bold text-white block leading-none">
              {p.overall}
            </span>
            <span className="text-[10px] text-slate-500">OVR</span>
          </div>

          {!isStarter && canQuickSell && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                soundEngine.playClick();
                onQuickSellPlayer(p.id);
              }}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/60 border border-slate-700 hover:border-rose-600/50 text-xs font-medium text-slate-300 hover:text-rose-200 transition-colors cursor-pointer"
              title={`Vender por ${formatMoney(Math.round(p.value * 0.85))}`}
            >
              Vender
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Tactical Pitch & Formation */}
      <div className="lg:col-span-5 bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
              Esquema Tático
            </h2>
            <p className="text-xs text-slate-400">
              Força dos 11 titulares: <span className="font-mono-num text-amber-300 font-bold">OVR {getClubOvr(club)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playClick();
              onAutoLineup();
            }}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Wand2 className="w-3.5 h-3.5 text-amber-400" />
            <span>Escalar Melhor 11</span>
          </button>
        </div>

        {/* Formation Buttons */}
        <div className="grid grid-cols-4 gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
          {(Object.keys(FORMATIONS) as FormationId[]).map((form) => (
            <button
              key={form}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onChangeFormation(form);
              }}
              className={`py-2 rounded-lg text-xs font-mono-num font-bold transition-colors cursor-pointer ${
                club.formation === form
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {form}
            </button>
          ))}
        </div>

        {renderTacticalPitchNodes()}

        <div className="flex items-center gap-2 text-xs text-slate-400 bg-slate-900/60 border border-slate-800 rounded-xl px-3 py-2">
          <ArrowLeftRight className="w-4 h-4 text-amber-400 shrink-0" />
          <span>
            {selectedId
              ? 'Agora toque em outro jogador para trocar de lugar.'
              : 'Toque em dois jogadores (no campo ou lista) para substituí-los.'}
          </span>
        </div>
      </div>

      {/* Right: Starters & Bench List */}
      <div className="lg:col-span-7 space-y-5">
        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-3">
            Titulares ({sortedStarters.length})
          </h3>
          <div className="space-y-2">{sortedStarters.map((p) => renderPlayerRow(p, true))}</div>
        </div>

        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-slate-300 mb-3">
            Banco de Reservas ({sortedBench.length})
          </h3>
          {sortedBench.length === 0 ? (
            <p className="text-xs text-slate-500 py-3">Sem jogadores no banco.</p>
          ) : (
            <div className="space-y-2">{sortedBench.map((p) => renderPlayerRow(p, false))}</div>
          )}
        </div>
      </div>
    </div>
  );
};

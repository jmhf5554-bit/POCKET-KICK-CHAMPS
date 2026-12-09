import React from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CareerState } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { Compass, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';

interface MainMenuProps {
  savedCareer: CareerState | null;
  muted: boolean;
  onToggleMute: () => void;
  onNewCareer: () => void;
  onContinueCareer: () => void;
  onQuickTrial: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  savedCareer,
  muted,
  onToggleMute,
  onNewCareer,
  onContinueCareer,
  onQuickTrial,
}) => {
  const savedClub = savedCareer ? savedCareer.clubs[savedCareer.userClubId] : null;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-8 relative overflow-hidden">
      {/* Subtle tactical pitch backdrop lines */}
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.06]"
        style={{
          backgroundImage:
            'radial-gradient(circle at 50% 35%, #10B981 0%, transparent 60%)',
        }}
      />

      <div className="w-full max-w-md relative z-10 space-y-6">
        {/* Top bar sound toggle */}
        <div className="flex justify-end">
          <button
            type="button"
            onClick={onToggleMute}
            className="h-10 px-3 rounded-xl bg-slate-900/90 border border-slate-800 text-slate-300 hover:text-white text-xs font-medium flex items-center gap-2 cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span>{muted ? 'Som Desligado' : 'Som Ativo'}</span>
          </button>
        </div>

        {/* Hero Emblem & Title */}
        <div className="bg-[#141E28] border border-slate-800 rounded-3xl p-6 sm:p-8 text-center space-y-4 shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto">
            <Trophy className="w-8 h-8 text-amber-400" />
          </div>

          <div className="space-y-1.5">
            <h1
              className="font-display text-5xl font-extrabold text-white tracking-tight uppercase leading-none"
              style={{ textWrap: 'balance' }}
            >
              Champs Tático
            </h1>
            <p className="text-sm text-slate-400 max-w-xs mx-auto">
              Da Série C ao topo: gerencie seu elenco, revele joias na peneira e decida os lances-chave em campo.
            </p>
          </div>

          <div className="pt-3 space-y-3">
            {/* Continuar */}
            <button
              type="button"
              disabled={!savedClub}
              onClick={() => {
                soundEngine.playClick();
                onContinueCareer();
              }}
              className="w-full min-h-[54px] px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800/70 disabled:text-slate-500 text-white font-semibold text-sm flex items-center justify-between transition-colors cursor-pointer disabled:cursor-not-allowed"
            >
              <div className="flex items-center gap-3 min-w-0">
                {savedClub ? (
                  <ClubCrest club={savedClub} size={32} />
                ) : (
                  <Play className="w-5 h-5 shrink-0" />
                )}
                <div className="text-left min-w-0">
                  <span className="block font-bold">Continuar Carreira</span>
                  {savedClub && savedCareer ? (
                    <span className="block text-xs text-emerald-100/80 truncate">
                      {savedClub.name} · Série {savedClub.division} · Temp. {savedCareer.season}
                    </span>
                  ) : (
                    <span className="block text-xs text-slate-500">Nenhum save encontrado</span>
                  )}
                </div>
              </div>
              <Play className="w-4 h-4 shrink-0" />
            </button>

            {/* Nova Carreira */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onNewCareer();
              }}
              className="w-full h-13 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Nova Carreira</span>
            </button>

            {/* Peneira Rápida */}
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onQuickTrial();
              }}
              className="w-full h-12 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-100 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Compass className="w-4 h-4 text-amber-400" />
              <span>Peneira Rápida</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

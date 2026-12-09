import React, { useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { CLUB_TEMPLATES } from '../data/clubs';
import { formatMoney } from '../engine/simulation';
import { ArrowLeft, Check } from 'lucide-react';
import { ClubCrest } from './ClubCrest';

interface ClubSelectProps {
  onSelectClub: (clubId: string) => void;
  onBack: () => void;
}

export const ClubSelect: React.FC<ClubSelectProps> = ({ onSelectClub, onBack }) => {
  const serieCClubs = useMemo(
    () => CLUB_TEMPLATES.filter((c) => c.division === 'C'),
    []
  );
  const [selectedId, setSelectedId] = useState<string>(serieCClubs[0].id);

  const selectedClub = serieCClubs.find((c) => c.id === selectedId) || serieCClubs[0];

  return (
    <div className="min-h-screen max-w-4xl mx-auto px-4 py-6 sm:py-10 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onBack();
          }}
          className="h-10 px-3.5 rounded-xl bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-2 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Voltar</span>
        </button>

        <span className="text-xs text-slate-400 font-medium">
          Divisão Inicial · Série C
        </span>
      </div>

      <div className="space-y-1">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white uppercase tracking-tight">
          Escolha seu Clube na Série C
        </h1>
        <p className="text-sm text-slate-400">
          Assuma uma equipe modesta, descubra talentos na base e conquiste o acesso até a elite da Série A.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {serieCClubs.map((club) => {
          const isSelected = club.id === selectedId;
          return (
            <button
              key={club.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSelectedId(club.id);
              }}
              className={`p-4 rounded-2xl border text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                isSelected
                  ? 'bg-amber-500/10 border-amber-400'
                  : 'bg-[#141E28] border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <ClubCrest club={club} size={44} />
                <div className="min-w-0">
                  <p className="text-base font-bold text-white truncate">{club.name}</p>
                  <p className="text-xs text-slate-400 truncate">
                    {club.stadium} · Caixa {formatMoney(club.budget)}
                  </p>
                </div>
              </div>

              <div className="text-right shrink-0">
                <span className="font-mono-num text-base font-bold text-amber-300 block leading-none">
                  {club.baseOvr}
                </span>
                <span className="text-[10px] text-slate-500">OVR</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="sticky bottom-4 pt-2">
        <button
          type="button"
          onClick={() => {
            soundEngine.playClick();
            onSelectClub(selectedClub.id);
          }}
          className="w-full h-13 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-display text-xl font-extrabold uppercase tracking-wide flex items-center justify-center gap-2 shadow-xl cursor-pointer"
        >
          <Check className="w-5 h-5" />
          <span>Assinar com {selectedClub.name}</span>
        </button>
      </div>
    </div>
  );
};

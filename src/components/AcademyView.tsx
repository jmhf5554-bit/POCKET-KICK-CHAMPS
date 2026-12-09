import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { generateProspects } from '../data/clubs';
import { formatMoney } from '../engine/simulation';
import { Club, Prospect } from '../types/game';
import { PitchCanvas, PitchOutcome } from './PitchCanvas';
import { Check, Compass, Globe, Search, Sparkles, UserPlus, X } from 'lucide-react';

interface AcademyViewProps {
  club?: Club;
  prospects: Prospect[];
  isQuickMode?: boolean;
  onRunScout: (tier: 'local' | 'international', cost: number, newProspects: Prospect[]) => void;
  onCompleteTrial: (prospectId: string, score: number) => void;
  onSignProspect: (prospectId: string) => void;
  onDismissProspect: (prospectId: string) => void;
  onExitQuickMode?: () => void;
}

export const AcademyView: React.FC<AcademyViewProps> = ({
  club,
  prospects,
  isQuickMode = false,
  onRunScout,
  onCompleteTrial,
  onSignProspect,
  onDismissProspect,
  onExitQuickMode,
}) => {
  const [testingProspect, setTestingProspect] = useState<Prospect | null>(null);
  const [quickSigned, setQuickSigned] = useState<Prospect[]>([]);

  const LOCAL_COST = 25;
  const INTL_COST = 90;

  const budget = club ? club.budget : 9999;

  const handleLaunchScout = (tier: 'local' | 'international') => {
    const cost = tier === 'local' ? LOCAL_COST : INTL_COST;
    if (!isQuickMode && budget < cost) return;
    soundEngine.playClick();
    const list = generateProspects(tier, 4);
    onRunScout(tier, isQuickMode ? 0 : cost, list);
  };

  const handleTrialResult = (outcome: PitchOutcome) => {
    if (!testingProspect) return;
    soundEngine.playScoutReveal(testingProspect.isWonderkid);
    onCompleteTrial(testingProspect.id, outcome.score);
    setTestingProspect(null);
  };

  const academyPlayers = club ? club.squad.filter((p) => p.isAcademy) : [];

  return (
    <div className="space-y-6">
      {/* Header / Quick Mode Back */}
      {isQuickMode && (
        <div className="flex items-center justify-between bg-[#141E28] border border-slate-800 rounded-2xl p-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-white uppercase tracking-wide">
              Peneira Rápida — Olheiro &amp; Testes
            </h1>
            <p className="text-xs text-slate-400">
              Organize peneiras gratuitas, teste jovens promessas em campo e descubra joias raras!
            </p>
          </div>
          {onExitQuickMode && (
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                onExitQuickMode();
              }}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white cursor-pointer"
            >
              Voltar ao Menu
            </button>
          )}
        </div>
      )}

      {/* Scouting Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm">
                <Search className="w-4 h-4" />
                <span>Peneira Local (Sub-18)</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-slate-200">
                {isQuickMode ? 'Grátis' : formatMoney(LOCAL_COST)}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Avalia 4 garotos da região (15 a 18 anos). Overall inicial modesto (42–56), mas com chance de revelar talentos escondidos a baixo custo.
            </p>
          </div>
          <button
            type="button"
            disabled={!isQuickMode && budget < LOCAL_COST}
            onClick={() => handleLaunchScout('local')}
            className="w-full h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {!isQuickMode && budget < LOCAL_COST ? 'Saldo Insuficiente' : 'Organizar Peneira Local'}
          </button>
        </div>

        <div className="bg-[#141E28] border border-amber-500/30 rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-amber-400 font-semibold text-sm">
                <Globe className="w-4 h-4" />
                <span>Olheiro Internacional</span>
              </div>
              <span className="font-mono-num text-xs font-bold text-amber-300">
                {isQuickMode ? 'Grátis' : formatMoney(INTL_COST)}
              </span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Expedição em categorias de base mundiais. Traz 4 jovens mais prontos (OVR 52–68) e altíssima chance de encontrar <strong className="text-amber-300">Joias Raras (Potencial 85–96)</strong>.
            </p>
          </div>
          <button
            type="button"
            disabled={!isQuickMode && budget < INTL_COST}
            onClick={() => handleLaunchScout('international')}
            className="w-full h-11 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-semibold text-sm transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {!isQuickMode && budget < INTL_COST
              ? 'Saldo Insuficiente'
              : 'Contratar Olheiro Internacional'}
          </button>
        </div>
      </div>

      {/* Prospect Cards */}
      <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
              Jovens em Avaliação ({prospects.length})
            </h2>
            <p className="text-xs text-slate-400">
              Teste cada promessa no campo de treino para revelar seu verdadeiro Potencial antes de assinar contrato.
            </p>
          </div>
        </div>

        {prospects.length === 0 ? (
          <div className="py-10 text-center border border-dashed border-slate-800 rounded-xl">
            <Compass className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-sm text-slate-400">Nenhuma peneira ativa no momento.</p>
            <p className="text-xs text-slate-500 mt-1">
              Escolha Peneira Local ou Olheiro Internacional acima para revelar novos jovens.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {prospects.map((pros) => {
              const canAffordSign = isQuickMode || budget >= pros.signingCost;
              return (
                <div
                  key={pros.id}
                  className={`rounded-xl p-4 border flex flex-col justify-between gap-3 ${
                    pros.tested && pros.isWonderkid
                      ? 'bg-amber-950/20 border-amber-500/50'
                      : 'bg-slate-900/70 border-slate-800'
                  }`}
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono-num text-xs font-bold px-2 py-0.5 rounded bg-slate-800 text-slate-200">
                            {pros.position}
                          </span>
                          <h3 className="text-base font-bold text-white">{pros.name}</h3>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">
                          {pros.age} anos · OVR Atual:{' '}
                          <span className="font-mono-num text-white font-semibold">{pros.overall}</span>
                          {' · '}
                          {pros.tested ? (
                            <span className="text-emerald-400 font-semibold">
                              Potencial Real: <span className="font-mono-num">{pros.potential}</span>
                            </span>
                          ) : (
                            <span className="text-slate-300">
                              Pot. estimado: <span className="font-mono-num">{pros.estimatedMinPot}–{pros.estimatedMaxPot}</span>
                            </span>
                          )}
                        </p>
                      </div>

                      {pros.tested && pros.isWonderkid && (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400 shrink-0">
                          <Sparkles className="w-3.5 h-3.5" />
                          Joia Rara
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">
                      Relatório: &ldquo;{pros.partialReport}&rdquo;
                    </p>

                    {pros.tested && (
                      <div className="text-xs text-emerald-300 bg-emerald-950/40 border border-emerald-800/40 rounded-lg px-2.5 py-1.5">
                        Especialidade revelada: <strong>{pros.revealedTrait}</strong> · Nota do teste:{' '}
                        <span className="font-mono-num font-bold">{pros.testScore}/100</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                    {!pros.tested ? (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          setTestingProspect(pros);
                        }}
                        className="flex-1 h-10 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-colors cursor-pointer"
                      >
                        Testar em Campo
                      </button>
                    ) : null}

                    <button
                      type="button"
                      disabled={!canAffordSign}
                      onClick={() => {
                        soundEngine.playScoutReveal(pros.isWonderkid);
                        if (isQuickMode) {
                          setQuickSigned((prev) => [pros, ...prev]);
                        }
                        onSignProspect(pros.id);
                      }}
                      className={`flex-1 h-10 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                        pros.tested
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      <span>
                        {isQuickMode ? 'Assinar' : `Assinar (${formatMoney(pros.signingCost)})`}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        soundEngine.playClick();
                        onDismissProspect(pros.id);
                      }}
                      className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-rose-950 border border-slate-700 hover:border-rose-700 text-slate-400 hover:text-rose-300 flex items-center justify-center transition-colors cursor-pointer"
                      title="Dispensar"
                      aria-label="Dispensar jovem"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Signed Academy Talents */}
      {!isQuickMode && academyPlayers.length > 0 && (
        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-white mb-3">
            Revelados pela Base no Elenco ({academyPlayers.length})
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {academyPlayers.map((p) => (
              <div
                key={p.id}
                className="bg-slate-900/60 border border-slate-800 rounded-xl p-3 flex items-center justify-between"
              >
                <div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-mono-num font-bold text-slate-400">{p.position}</span>
                    <span className="text-sm font-semibold text-white">{p.name}</span>
                    {p.isWonderkid && <Sparkles className="w-3.5 h-3.5 text-amber-400" />}
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {p.age} anos · Pot. <span className="font-mono-num text-emerald-400">{p.potential}</span> ·{' '}
                    {p.minutesPlayed} min
                  </p>
                </div>
                <div className="text-right">
                  <span className="font-mono-num text-base font-bold text-white">{p.overall}</span>
                  <span className="block text-[10px] text-slate-500">OVR</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {isQuickMode && quickSigned.length > 0 && (
        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
          <h3 className="text-sm font-semibold text-emerald-400 mb-3 flex items-center gap-1.5">
            <Check className="w-4 h-4" />
            <span>Contratados nesta Sessão ({quickSigned.length})</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {quickSigned.map((p) => (
              <div
                key={p.id}
                className="bg-slate-900/70 border border-slate-800 rounded-xl p-3 flex items-center justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-white">
                    {p.position} · {p.name}
                  </p>
                  <p className="text-xs text-slate-400">
                    {p.age} anos · Potencial Real: <strong className="text-emerald-400">{p.potential}</strong>
                  </p>
                </div>
                <span className="font-mono-num text-base font-bold text-white">{p.overall}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Interactive Trial Modal */}
      {testingProspect && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="w-full max-w-md bg-[#121A23] border border-slate-700 rounded-2xl p-4 shadow-2xl my-auto">
            <div className="flex items-center justify-between mb-3">
              <div>
                <span className="text-xs font-semibold text-amber-400">
                  Treino de Avaliação ({testingProspect.position})
                </span>
                <h3 className="font-display text-xl font-bold text-white uppercase">
                  {testingProspect.name} · OVR {testingProspect.overall}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setTestingProspect(null)}
                className="w-9 h-9 rounded-lg bg-slate-800 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <PitchCanvas
              key={testingProspect.id}
              mode="TRIAL_DRILL"
              playerName={testingProspect.name}
              playerPos={testingProspect.position}
              playerOvr={testingProspect.overall}
              opponentOvr={club ? 62 : 60}
              userColor={club ? club.primaryColor : '#F59E0B'}
              userSecondary={club ? club.secondaryColor : '#0F172A'}
              oppColor="#DC2626"
              oppSecondary="#F8FAFC"
              onComplete={handleTrialResult}
            />
          </div>
        </div>
      )}
    </div>
  );
};

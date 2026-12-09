import React, { useMemo, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { formatMoney } from '../engine/simulation';
import { CareerState, Player, Position, TransferOffer } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { ArrowDownLeft, ArrowUpRight, Check, Coins, Sparkles, X } from 'lucide-react';

interface MarketViewProps {
  career: CareerState;
  onBuyPlayer: (sellerClubId: string, playerId: string, price: number) => void;
  onRespondOffer: (offerId: string, accept: boolean) => void;
}

export const MarketView: React.FC<MarketViewProps> = ({
  career,
  onBuyPlayer,
  onRespondOffer,
}) => {
  const userClub = career.clubs[career.userClubId];
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [search, setSearch] = useState('');

  const marketList = useMemo(() => {
    const items: {
      player: Player;
      clubId: string;
      clubName: string;
      price: number;
    }[] = [];

    for (const club of Object.values(career.clubs)) {
      if (club.id === userClub.id) continue;
      if (club.squad.length <= 12) continue;
      for (const p of club.squad) {
        if (posFilter !== 'ALL' && p.position !== posFilter) continue;
        if (search.trim() && !p.name.toLowerCase().includes(search.toLowerCase())) continue;
        items.push({
          player: p,
          clubId: club.id,
          clubName: club.name,
          price: Math.round(p.value * 1.15),
        });
      }
    }

    return items
      .sort((a, b) => {
        // Prioritize affordable & high value targets first, then overall
        const aAfford = a.price <= userClub.budget ? 1 : 0;
        const bAfford = b.price <= userClub.budget ? 1 : 0;
        if (bAfford !== aAfford) return bAfford - aAfford;
        return b.player.overall - a.player.overall;
      })
      .slice(0, 36);
  }, [career.clubs, userClub.id, userClub.budget, posFilter, search]);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Incoming Offers & Financial Ledger */}
      <div className="lg:col-span-5 space-y-5">
        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
              Propostas Recebidas ({career.transferOffers.length})
            </h2>
            <span className="font-mono-num text-xs font-bold text-emerald-400">
              Caixa: {formatMoney(userClub.budget)}
            </span>
          </div>

          {career.transferOffers.length === 0 ? (
            <p className="text-xs text-slate-400 py-4">
              Nenhuma proposta de compra ativa no momento. Evolua seus jogadores da base e jogue partidas para atrair propostas milionárias!
            </p>
          ) : (
            <div className="space-y-3">
              {career.transferOffers.map((off: TransferOffer) => {
                const buyingClub = career.clubs[off.fromClubId];
                return (
                  <div
                    key={off.id}
                    className={`rounded-xl p-3.5 border space-y-2.5 ${
                      off.isWonderkidBid
                        ? 'bg-amber-950/20 border-amber-500/40'
                        : 'bg-slate-900/70 border-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        {buyingClub && <ClubCrest club={buyingClub} size={26} />}
                        <span className="text-xs font-semibold text-slate-200 truncate">
                          {off.fromClubName} quer contratar:
                        </span>
                      </div>
                      {off.isWonderkidBid && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-400 shrink-0">
                          <Sparkles className="w-3 h-3" />
                          Joia
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-white">
                          {off.playerPosition} · {off.playerName}
                        </p>
                        <p className="text-xs text-slate-400">
                          {off.playerAge} anos · OVR {off.playerOverall} · Pot. {off.playerPotential}
                        </p>
                      </div>
                      <span className="font-mono-num text-base font-bold text-emerald-400">
                        +{formatMoney(off.offerAmount)}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playScoutReveal(true);
                          onRespondOffer(off.id, true);
                        }}
                        className="h-10 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Aceitar Venda</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.playClick();
                          onRespondOffer(off.id, false);
                        }}
                        className="h-10 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                        <span>Recusar</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Financial Ledger */}
        <div className="bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5">
          <div className="flex items-center gap-2 mb-3">
            <Coins className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">Extrato Financeiro</h3>
          </div>
          <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
            {career.financeHistory.map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between gap-2 text-xs py-1.5 border-b border-slate-800/60 last:border-none"
              >
                <div className="flex items-center gap-2 min-w-0">
                  {entry.amount >= 0 ? (
                    <ArrowDownLeft className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <ArrowUpRight className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  )}
                  <span className="text-slate-300 truncate">{entry.description}</span>
                </div>
                <span
                  className={`font-mono-num font-semibold shrink-0 ${
                    entry.amount >= 0 ? 'text-emerald-400' : 'text-rose-400'
                  }`}
                >
                  {entry.amount >= 0 ? `+${formatMoney(entry.amount)}` : formatMoney(entry.amount)}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Transfer Market */}
      <div className="lg:col-span-7 bg-[#141E28] border border-slate-800 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-white uppercase tracking-wide">
              Mercado da Bola
            </h2>
            <p className="text-xs text-slate-400">
              Contrate reforços de clubes das Séries A, B e C
            </p>
          </div>

          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar jogador..."
            className="h-9 px-3 rounded-lg bg-slate-900 border border-slate-700 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
          />
        </div>

        {/* Position Filters */}
        <div className="flex items-center gap-1 p-1 bg-slate-900 rounded-xl border border-slate-800 w-fit">
          {(['ALL', 'GOL', 'DEF', 'MEI', 'ATA'] as const).map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setPosFilter(pos);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                posFilter === pos
                  ? 'bg-amber-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {pos === 'ALL' ? 'Todos' : pos}
            </button>
          ))}
        </div>

        {/* Players List */}
        <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
          {marketList.map(({ player, clubId, clubName, price }) => {
            const affordable = userClub.budget >= price;
            return (
              <div
                key={player.id}
                className="flex items-center justify-between gap-3 bg-slate-900/60 border border-slate-800/80 rounded-xl px-3 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 py-1 text-center rounded text-[11px] font-mono-num font-bold bg-slate-800 text-slate-200 shrink-0">
                    {player.position}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{player.name}</p>
                    <p className="text-xs text-slate-400 truncate">
                      {clubName} · {player.age} anos · Pot.{' '}
                      <span className="font-mono-num text-slate-300">{player.potential}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right">
                    <span className="font-mono-num text-sm font-bold text-white block leading-none">
                      {player.overall}
                    </span>
                    <span className="text-[10px] text-slate-500">OVR</span>
                  </div>
                  <button
                    type="button"
                    disabled={!affordable}
                    onClick={() => {
                      soundEngine.playScoutReveal(false);
                      onBuyPlayer(clubId, player.id, price);
                    }}
                    className="h-9 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed"
                  >
                    {formatMoney(price)}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

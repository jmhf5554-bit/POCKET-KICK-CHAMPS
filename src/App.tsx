import React, { useEffect, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { AcademyView } from './components/AcademyView';
import { ClubCrest } from './components/ClubCrest';
import { ClubSelect } from './components/ClubSelect';
import { LeagueView } from './components/LeagueView';
import { MainMenu } from './components/MainMenu';
import { MarketView } from './components/MarketView';
import { MatchModal } from './components/MatchModal';
import { SquadView } from './components/SquadView';
import { autoPickStarters, calculateMarketValue, generateProspects, nextId } from './data/clubs';
import {
  advanceToNextSeason,
  applyRoundResults,
  createNewCareer,
  formatMoney,
  getClubOvr,
  loadCareerFromStorage,
  saveCareerToStorage,
} from './engine/simulation';
import { CareerState, DivisionId, FormationId, Player, Prospect } from './types/game';
import {
  Coins,
  Compass,
  Home,
  Search,
  Trophy,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';

type Screen = 'MENU' | 'CLUB_SELECT' | 'CAREER' | 'QUICK_TRIAL';
type CareerTab = 'LEAGUE' | 'SQUAD' | 'ACADEMY' | 'MARKET';

export default function App() {
  const [screen, setScreen] = useState<Screen>('MENU');
  const [tab, setTab] = useState<CareerTab>('LEAGUE');
  const [career, setCareer] = useState<CareerState | null>(() => loadCareerFromStorage());
  const [muted, setMuted] = useState<boolean>(() => soundEngine.isMuted());

  // Quick Trial standalone prospects
  const [quickProspects, setQuickProspects] = useState<Prospect[]>(() =>
    generateProspects('local', 4)
  );

  // Match Modal state
  const [activeMatchFixtureId, setActiveMatchFixtureId] = useState<string | null>(null);

  // Season Report Modal
  const [seasonReport, setSeasonReport] = useState<{
    userPosition: number;
    oldDivision: DivisionId;
    newDivision: DivisionId;
    statusText: string;
    prizeMoney: number;
  } | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 2800);
  };

  // Persist career automatically
  useEffect(() => {
    if (career) {
      saveCareerToStorage(career);
    }
  }, [career]);

  const handleToggleMute = () => {
    const next = !muted;
    soundEngine.setMuted(next);
    setMuted(next);
    if (!next) soundEngine.playClick();
  };

  const handleStartNewCareer = (clubId: string) => {
    const fresh = createNewCareer(clubId);
    setCareer(fresh);
    saveCareerToStorage(fresh);
    setTab('LEAGUE');
    setScreen('CAREER');
  };

  const updateCareer = (updater: (prev: CareerState) => CareerState) => {
    setCareer((prev) => (prev ? updater(prev) : prev));
  };

  // Squad Actions
  const handleChangeFormation = (formation: FormationId) => {
    updateCareer((prev) => {
      const club = prev.clubs[prev.userClubId];
      const nextStarters = autoPickStarters(club.squad, formation);
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: { ...club, formation, starterIds: nextStarters },
        },
      };
    });
  };

  const handleAutoLineup = () => {
    updateCareer((prev) => {
      const club = prev.clubs[prev.userClubId];
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            starterIds: autoPickStarters(club.squad, club.formation),
          },
        },
      };
    });
    showToast('Melhores 11 escalados automaticamente.');
  };

  const handleSwapPlayers = (idA: string, idB: string) => {
    updateCareer((prev) => {
      const club = prev.clubs[prev.userClubId];
      const starterSet = new Set(club.starterIds);
      const aIn = starterSet.has(idA);
      const bIn = starterSet.has(idB);

      if (aIn && !bIn) {
        starterSet.delete(idA);
        starterSet.add(idB);
      } else if (!aIn && bIn) {
        starterSet.delete(idB);
        starterSet.add(idA);
      } else {
        // Both starters or both bench -> swap order in squad array
        const nextSquad = [...club.squad];
        const idxA = nextSquad.findIndex((p) => p.id === idA);
        const idxB = nextSquad.findIndex((p) => p.id === idB);
        if (idxA !== -1 && idxB !== -1) {
          [nextSquad[idxA], nextSquad[idxB]] = [nextSquad[idxB], nextSquad[idxA]];
        }
        return {
          ...prev,
          clubs: {
            ...prev.clubs,
            [club.id]: { ...club, squad: nextSquad },
          },
        };
      }

      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: { ...club, starterIds: Array.from(starterSet) },
        },
      };
    });
  };

  const handleQuickSellPlayer = (playerId: string) => {
    updateCareer((prev) => {
      const club = prev.clubs[prev.userClubId];
      if (club.squad.length <= 12) return prev;
      const target = club.squad.find((p) => p.id === playerId);
      if (!target) return prev;
      const saleValue = Math.round(target.value * 0.85);
      const nextSquad = club.squad.filter((p) => p.id !== playerId);
      const nextStarters = club.starterIds.filter((id) => id !== playerId);

      showToast(`${target.name} vendido por ${formatMoney(saleValue)}!`);
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            budget: club.budget + saleValue,
            squad: nextSquad,
            starterIds: nextStarters.length === 11 ? nextStarters : autoPickStarters(nextSquad, club.formation),
          },
        },
        financeHistory: [
          {
            id: nextId('fin'),
            round: prev.currentRound,
            season: prev.season,
            description: `Venda de ${target.name}`,
            amount: saleValue,
          },
          ...prev.financeHistory,
        ].slice(0, 40),
      };
    });
  };

  // Academy / Scouting Actions
  const handleRunScout = (
    tier: 'local' | 'international',
    cost: number,
    newProspects: Prospect[]
  ) => {
    updateCareer((prev) => {
      const club = prev.clubs[prev.userClubId];
      if (club.budget < cost) return prev;
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: { ...club, budget: club.budget - cost },
        },
        currentProspects: newProspects,
        financeHistory: [
          {
            id: nextId('fin'),
            round: prev.currentRound,
            season: prev.season,
            description: tier === 'local' ? 'Peneira Local (Sub-18)' : 'Olheiro Internacional',
            amount: -cost,
          },
          ...prev.financeHistory,
        ].slice(0, 40),
      };
    });
    showToast(
      tier === 'local'
        ? '4 jovens locais chegaram para avaliação!'
        : '4 promessas internacionais encontradas!'
    );
  };

  const handleCompleteTrial = (prospectId: string, score: number) => {
    updateCareer((prev) => ({
      ...prev,
      currentProspects: prev.currentProspects.map((p) =>
        p.id === prospectId ? { ...p, tested: true, testScore: score } : p
      ),
    }));
  };

  const handleSignProspect = (prospectId: string) => {
    updateCareer((prev) => {
      const club = prev.clubs[prev.userClubId];
      const pros = prev.currentProspects.find((p) => p.id === prospectId);
      if (!pros || club.budget < pros.signingCost) return prev;

      const newPlayer: Player = {
        id: nextId('acad'),
        name: pros.name,
        age: pros.age,
        position: pros.position,
        overall: pros.overall,
        potential: pros.potential,
        energy: 100,
        morale: 92,
        value: calculateMarketValue(pros.overall, pros.age, pros.potential),
        minutesPlayed: 0,
        goals: 0,
        assists: 0,
        isAcademy: true,
        isWonderkid: pros.isWonderkid,
        trait: pros.revealedTrait,
      };

      showToast(`${pros.name} assinou com o clube!`);
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [club.id]: {
            ...club,
            budget: club.budget - pros.signingCost,
            squad: [...club.squad, newPlayer],
          },
        },
        currentProspects: prev.currentProspects.filter((p) => p.id !== prospectId),
        financeHistory: [
          {
            id: nextId('fin'),
            round: prev.currentRound,
            season: prev.season,
            description: `Contrato da Base: ${pros.name}`,
            amount: -pros.signingCost,
          },
          ...prev.financeHistory,
        ].slice(0, 40),
      };
    });
  };

  const handleDismissProspect = (prospectId: string) => {
    updateCareer((prev) => ({
      ...prev,
      currentProspects: prev.currentProspects.filter((p) => p.id !== prospectId),
    }));
  };

  // Market Actions
  const handleBuyPlayer = (sellerClubId: string, playerId: string, price: number) => {
    updateCareer((prev) => {
      const userClub = prev.clubs[prev.userClubId];
      const seller = prev.clubs[sellerClubId];
      if (!seller || userClub.budget < price || seller.squad.length <= 12) return prev;

      const target = seller.squad.find((p) => p.id === playerId);
      if (!target) return prev;

      const nextSellerSquad = seller.squad.filter((p) => p.id !== playerId);
      const nextSellerStarters = seller.starterIds.includes(playerId)
        ? autoPickStarters(nextSellerSquad, seller.formation)
        : seller.starterIds;

      showToast(`${target.name} contratado por ${formatMoney(price)}!`);
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [userClub.id]: {
            ...userClub,
            budget: userClub.budget - price,
            squad: [...userClub.squad, { ...target, energy: 95, morale: 90 }],
          },
          [seller.id]: {
            ...seller,
            budget: seller.budget + price,
            squad: nextSellerSquad,
            starterIds: nextSellerStarters,
          },
        },
        financeHistory: [
          {
            id: nextId('fin'),
            round: prev.currentRound,
            season: prev.season,
            description: `Compra: ${target.name} (${seller.shortName})`,
            amount: -price,
          },
          ...prev.financeHistory,
        ].slice(0, 40),
      };
    });
  };

  const handleRespondOffer = (offerId: string, accept: boolean) => {
    updateCareer((prev) => {
      const offer = prev.transferOffers.find((o) => o.id === offerId);
      if (!offer) return prev;
      const remainingOffers = prev.transferOffers.filter((o) => o.id !== offerId);

      if (!accept) {
        return { ...prev, transferOffers: remainingOffers };
      }

      const userClub = prev.clubs[prev.userClubId];
      const buyer = prev.clubs[offer.fromClubId];
      const player = userClub.squad.find((p) => p.id === offer.playerId);
      if (!player || userClub.squad.length <= 12) {
        showToast('Elenco mínimo de 12 jogadores necessário para vender.');
        return { ...prev, transferOffers: remainingOffers };
      }

      const nextUserSquad = userClub.squad.filter((p) => p.id !== player.id);
      const nextUserStarters = userClub.starterIds.includes(player.id)
        ? autoPickStarters(nextUserSquad, userClub.formation)
        : userClub.starterIds;

      showToast(`Venda concluída! +${formatMoney(offer.offerAmount)} no caixa.`);
      return {
        ...prev,
        clubs: {
          ...prev.clubs,
          [userClub.id]: {
            ...userClub,
            budget: userClub.budget + offer.offerAmount,
            squad: nextUserSquad,
            starterIds: nextUserStarters,
          },
          ...(buyer
            ? {
                [buyer.id]: {
                  ...buyer,
                  squad: [...buyer.squad, player],
                },
              }
            : {}),
        },
        transferOffers: remainingOffers,
        financeHistory: [
          {
            id: nextId('fin'),
            round: prev.currentRound,
            season: prev.season,
            description: `Venda para ${offer.fromClubName}: ${offer.playerName}`,
            amount: offer.offerAmount,
          },
          ...prev.financeHistory,
        ].slice(0, 40),
      };
    });
  };

  // Match Handling
  const handleStartNextMatch = () => {
    if (!career) return;
    const fix = career.fixtures.find(
      (f) =>
        f.round === career.currentRound &&
        !f.played &&
        (f.homeClubId === career.userClubId || f.awayClubId === career.userClubId)
    );
    if (fix) {
      setActiveMatchFixtureId(fix.id);
    }
  };

  const handleFinishMatch = (
    homeGoals: number,
    awayGoals: number,
    goalScorers: { clubId: string; playerName: string; minute: number }[]
  ) => {
    if (!career || !activeMatchFixtureId) {
      throw new Error('No active match');
    }
    const { nextCareer, summary } = applyRoundResults(
      career,
      activeMatchFixtureId,
      homeGoals,
      awayGoals,
      goalScorers
    );
    setCareer(nextCareer);
    return summary;
  };

  const handleFinishSeason = () => {
    if (!career) return;
    const { nextCareer, seasonReport: report } = advanceToNextSeason(career);
    setCareer(nextCareer);
    setSeasonReport(report);
  };

  // Render Screens
  if (screen === 'MENU') {
    return (
      <MainMenu
        savedCareer={career}
        muted={muted}
        onToggleMute={handleToggleMute}
        onNewCareer={() => setScreen('CLUB_SELECT')}
        onContinueCareer={() => {
          if (career) {
            setTab('LEAGUE');
            setScreen('CAREER');
          }
        }}
        onQuickTrial={() => setScreen('QUICK_TRIAL')}
      />
    );
  }

  if (screen === 'CLUB_SELECT') {
    return (
      <ClubSelect
        onSelectClub={handleStartNewCareer}
        onBack={() => setScreen('MENU')}
      />
    );
  }

  if (screen === 'QUICK_TRIAL') {
    return (
      <div className="min-h-screen max-w-5xl mx-auto px-4 py-6">
        <AcademyView
          prospects={quickProspects}
          isQuickMode
          onRunScout={(_tier, _cost, list) => setQuickProspects(list)}
          onCompleteTrial={(id, score) =>
            setQuickProspects((prev) =>
              prev.map((p) => (p.id === id ? { ...p, tested: true, testScore: score } : p))
            )
          }
          onSignProspect={(id) =>
            setQuickProspects((prev) => prev.filter((p) => p.id !== id))
          }
          onDismissProspect={(id) =>
            setQuickProspects((prev) => prev.filter((p) => p.id !== id))
          }
          onExitQuickMode={() => setScreen('MENU')}
        />
      </div>
    );
  }

  if (!career) return null;
  const userClub = career.clubs[career.userClubId];
  const activeFixture = activeMatchFixtureId
    ? career.fixtures.find((f) => f.id === activeMatchFixtureId) || null
    : null;

  const navItems: { id: CareerTab; label: string; icon: React.ReactNode; badge?: number }[] = [
    { id: 'LEAGUE', label: 'Temporada', icon: <Trophy className="w-5 h-5" /> },
    { id: 'SQUAD', label: 'Elenco', icon: <Users className="w-5 h-5" /> },
    {
      id: 'ACADEMY',
      label: 'Peneira',
      icon: <Search className="w-5 h-5" />,
      badge: career.currentProspects.length || undefined,
    },
    {
      id: 'MARKET',
      label: 'Mercado',
      icon: <Coins className="w-5 h-5" />,
      badge: career.transferOffers.length || undefined,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0B1117] pb-20 md:pb-8">
      {/* Top Club Header (Compact <= 56px on mobile) */}
      <header className="sticky top-0 z-30 h-14 bg-[#0E151E]/95 backdrop-blur-md border-b border-slate-800 px-4">
        <div className="max-w-7xl mx-auto h-full flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <ClubCrest club={userClub} size={32} />
            <div className="min-w-0">
              <p className="text-sm font-bold text-white truncate">{userClub.name}</p>
              <p className="text-[11px] text-slate-400 whitespace-nowrap">
                Série {userClub.division} · OVR {getClubOvr(userClub)} ·{' '}
                <span className="font-mono-num text-emerald-400 font-semibold">
                  {formatMoney(userClub.budget)}
                </span>
              </p>
            </div>
          </div>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-2">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setTab(item.id);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === item.id
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                }`}
              >
                {item.icon}
                <span>{item.label}</span>
                {item.badge ? (
                  <span
                    className={`font-mono-num text-[11px] font-bold ${
                      tab === item.id ? 'text-slate-950' : 'text-amber-400'
                    }`}
                  >
                    ({item.badge})
                  </span>
                ) : null}
              </button>
            ))}
          </nav>

          {/* Actions: Mute + Menu */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleToggleMute}
              className="w-10 h-10 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
              aria-label="Alternar som"
            >
              {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setScreen('MENU');
              }}
              className="h-10 px-3 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">Menu</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 py-5">
        {tab === 'LEAGUE' && (
          <LeagueView
            career={career}
            onStartNextMatch={handleStartNextMatch}
            onFinishSeason={handleFinishSeason}
          />
        )}

        {tab === 'SQUAD' && (
          <SquadView
            club={userClub}
            onChangeFormation={handleChangeFormation}
            onSwapPlayers={handleSwapPlayers}
            onAutoLineup={handleAutoLineup}
            onQuickSellPlayer={handleQuickSellPlayer}
          />
        )}

        {tab === 'ACADEMY' && (
          <AcademyView
            club={userClub}
            prospects={career.currentProspects}
            onRunScout={handleRunScout}
            onCompleteTrial={handleCompleteTrial}
            onSignProspect={handleSignProspect}
            onDismissProspect={handleDismissProspect}
          />
        )}

        {tab === 'MARKET' && (
          <MarketView
            career={career}
            onBuyPlayer={handleBuyPlayer}
            onRespondOffer={handleRespondOffer}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar (Thumb zone, compact <= 64px) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-16 bg-[#0E151E]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-4 items-center">
        {navItems.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setTab(item.id);
              }}
              className={`h-full flex flex-col items-center justify-center relative cursor-pointer ${
                active ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              {item.icon}
              <span className="text-[11px] font-medium mt-1 leading-none">
                {item.label}
                {item.badge ? ` (${item.badge})` : ''}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Live Match Modal */}
      {activeFixture && (
        <MatchModal
          fixture={activeFixture}
          userClubId={userClub.id}
          homeClub={career.clubs[activeFixture.homeClubId]}
          awayClub={career.clubs[activeFixture.awayClubId]}
          onFinishMatch={handleFinishMatch}
          onCloseSummary={() => setActiveMatchFixtureId(null)}
        />
      )}

      {/* Season Summary Modal */}
      {seasonReport && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-[#141E28] border border-amber-500/40 rounded-2xl p-6 text-center space-y-4 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/15 text-amber-400 flex items-center justify-center mx-auto">
              <Compass className="w-7 h-7" />
            </div>
            <h2 className="font-display text-3xl font-extrabold text-white uppercase">
              Resumo da Temporada
            </h2>
            <p className="text-sm text-slate-200 leading-relaxed">{seasonReport.statusText}</p>
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-sm">
              <span className="text-slate-400">Premiação da Liga: </span>
              <span className="font-mono-num font-bold text-emerald-400">
                +{formatMoney(seasonReport.prizeMoney)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setSeasonReport(null);
              }}
              className="w-full h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm cursor-pointer"
            >
              Iniciar Temporada {career.season}
            </button>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toast && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-50 bg-slate-900 border border-amber-500/50 text-white text-xs font-semibold px-4 py-3 rounded-xl shadow-xl">
          {toast}
        </div>
      )}
    </div>
  );
}

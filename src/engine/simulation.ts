import {
  autoPickStarters,
  calculateMarketValue,
  clamp,
  createInitialClubs,
  createPlayer,
  nextId,
  pickRandom,
  randInt,
} from '../data/clubs';
import {
  CareerState,
  Club,
  DivisionId,
  Fixture,
  KeyMoment,
  MatchResultSummary,
  Player,
  StandingRow,
  TransferOffer,
} from '../types/game';

export const SAVE_STORAGE_KEY = 'champs_tatico_career_v1';

export function formatMoney(thousands: number): string {
  if (Math.abs(thousands) >= 1000) {
    return `R$ ${(thousands / 1000).toFixed(2).replace('.', ',')}M`;
  }
  return `R$ ${Math.round(thousands)} mil`;
}

export function getClubStarters(club: Club): Player[] {
  const starterSet = new Set(club.starterIds);
  const starters = club.squad.filter((p) => starterSet.has(p.id));
  if (starters.length === 11) return starters;
  return club.squad.slice(0, 11);
}

export function getClubOvr(club: Club): number {
  const starters = getClubStarters(club);
  if (starters.length === 0) return 50;
  const total = starters.reduce((acc, p) => {
    const energyFactor = 0.88 + (p.energy / 100) * 0.12;
    const moraleFactor = 0.94 + (p.morale / 100) * 0.06;
    return acc + p.overall * energyFactor * moraleFactor;
  }, 0);
  return Math.round(total / starters.length);
}

export function generateDivisionFixtures(
  clubIds: string[],
  division: DivisionId
): Fixture[] {
  const teams = [...clubIds];
  // Shuffle teams for fresh schedule each season
  for (let i = teams.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [teams[i], teams[j]] = [teams[j], teams[i]];
  }

  const n = teams.length; // 10
  const half = n / 2;
  const firstHalfRounds: Fixture[] = [];
  const secondHalfRounds: Fixture[] = [];

  const rot = [...teams];
  for (let round = 1; round <= n - 1; round++) {
    for (let i = 0; i < half; i++) {
      const t1 = rot[i];
      const t2 = rot[n - 1 - i];
      const flip = (round + i) % 2 === 0;
      const home = flip ? t1 : t2;
      const away = flip ? t2 : t1;

      firstHalfRounds.push({
        id: nextId('fix'),
        round,
        division,
        homeClubId: home,
        awayClubId: away,
        played: false,
      });

      secondHalfRounds.push({
        id: nextId('fix'),
        round: round + (n - 1),
        division,
        homeClubId: away,
        awayClubId: home,
        played: false,
      });
    }
    // Rotate keeping rot[0] fixed
    const last = rot.pop()!;
    rot.splice(1, 0, last);
  }

  return [...firstHalfRounds, ...secondHalfRounds];
}

export function createInitialStandings(clubs: Record<string, Club>): Record<DivisionId, StandingRow[]> {
  const standings: Record<DivisionId, StandingRow[]> = { A: [], B: [], C: [] };
  for (const club of Object.values(clubs)) {
    standings[club.division].push({
      clubId: club.id,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      gf: 0,
      ga: 0,
      points: 0,
    });
  }
  return standings;
}

export function sortStandings(rows: StandingRow[]): StandingRow[] {
  return [...rows].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    if (b.won !== a.won) return b.won - a.won;
    const gdA = a.gf - a.ga;
    const gdB = b.gf - b.ga;
    if (gdB !== gdA) return gdB - gdA;
    return b.gf - a.gf;
  });
}

export function createNewCareer(userClubId: string): CareerState {
  const clubs = createInitialClubs();
  const divisions: DivisionId[] = ['A', 'B', 'C'];
  let fixtures: Fixture[] = [];

  for (const div of divisions) {
    const ids = Object.values(clubs)
      .filter((c) => c.division === div)
      .map((c) => c.id);
    fixtures = fixtures.concat(generateDivisionFixtures(ids, div));
  }

  const standings = createInitialStandings(clubs);

  return {
    version: 1,
    season: 1,
    currentRound: 1,
    totalRounds: 18,
    userClubId,
    clubs,
    standings,
    fixtures,
    currentProspects: [],
    transferOffers: [],
    financeHistory: [
      {
        id: nextId('fin'),
        round: 1,
        season: 1,
        description: 'Orçamento inicial da temporada',
        amount: clubs[userClubId].budget,
      },
    ],
    trophies: [],
    seasonFinished: false,
  };
}

export function saveCareerToStorage(career: CareerState): void {
  try {
    localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(career));
  } catch {
    // ignore quota issues
  }
}

export function loadCareerFromStorage(): CareerState | null {
  try {
    const raw = localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CareerState;
    if (!parsed || !parsed.userClubId || !parsed.clubs || !parsed.clubs[parsed.userClubId]) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function generateKeyMomentsForMatch(
  userClub: Club,
  opponentClub: Club
): KeyMoment[] {
  const starters = getClubStarters(userClub);
  const attackers = starters.filter((p) => p.position === 'ATA' || p.position === 'MEI');
  const defenders = starters.filter((p) => p.position === 'DEF' || p.position === 'MEI');
  const gk = starters.find((p) => p.position === 'GOL') || starters[0];

  const oppOvr = getClubOvr(opponentClub);
  const userOvr = getClubOvr(userClub);
  const count = randInt(4, 6);

  // Pick sorted unique minutes
  const minuteSet = new Set<number>();
  while (minuteSet.size < count) {
    minuteSet.add(randInt(6, 87));
  }
  const minutes = Array.from(minuteSet).sort((a, b) => a - b);

  // Ensure at least 2 offensive and 1 defensive moment
  const types: KeyMoment['type'][] = [];
  for (let i = 0; i < count; i++) {
    if (i === 0) types.push('ATTACK_BUILD');
    else if (i === 1) types.push(Math.random() < 0.5 ? 'DEFEND_TACKLE' : 'DEFEND_GK');
    else if (i === 2) types.push('ATTACK_SHOT');
    else {
      const biasAttack = userOvr >= oppOvr ? 0.62 : 0.48;
      if (Math.random() < biasAttack) {
        types.push(Math.random() < 0.58 ? 'ATTACK_BUILD' : 'ATTACK_SHOT');
      } else {
        types.push(Math.random() < 0.5 ? 'DEFEND_TACKLE' : 'DEFEND_GK');
      }
    }
  }

  // Shuffle moment types except keep good rhythm
  for (let i = types.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [types[i], types[j]] = [types[j], types[i]];
  }

  return minutes.map((minute, idx) => {
    const type = types[idx];
    if (type === 'ATTACK_BUILD') {
      const player = attackers.length > 0 ? pickRandom(attackers) : pickRandom(starters);
      return {
        id: nextId('km'),
        minute,
        type,
        title: 'Contra-Ataque Promissor!',
        description: `${player.name} recebe livre no meio. Passe para o companheiro ou avance e finalize!`,
        player,
        opponentOvr: oppOvr,
      };
    }
    if (type === 'ATTACK_SHOT') {
      const player = attackers.length > 0 ? pickRandom(attackers) : pickRandom(starters);
      const isFreeKick = Math.random() < 0.35;
      return {
        id: nextId('km'),
        minute,
        type,
        title: isFreeKick ? 'Falta Perigosa!' : 'Cara a Cara com o Goleiro!',
        description: isFreeKick
          ? `${player.name} na cobrança! Arraste para bater com curva sobre a barreira.`
          : `${player.name} invade a área! Arraste da bola até o gol para finalizar.`,
        player,
        opponentOvr: oppOvr,
      };
    }
    if (type === 'DEFEND_TACKLE') {
      const player = defenders.length > 0 ? pickRandom(defenders) : pickRandom(starters);
      return {
        id: nextId('km'),
        minute,
        type,
        title: 'Perigo na Defesa!',
        description: `O adversário avança em velocidade! Dê o carrinho com ${player.name} no momento exato.`,
        player,
        opponentOvr: oppOvr,
      };
    }
    return {
      id: nextId('km'),
      minute,
      type: 'DEFEND_GK',
      title: 'Chute Adversário!',
      description: `Bola perigosa na entrada da área! Clique ou deslize para ${gk.name} defender.`,
      player: gk,
      opponentOvr: oppOvr,
    };
  });
}

function simulateAiMatchScore(home: Club, away: Club): { hg: number; ag: number } {
  const hOvr = getClubOvr(home) + 2; // slight home advantage
  const aOvr = getClubOvr(away);
  const diff = (hOvr - aOvr) / 14;

  const hExp = clamp(1.25 + diff * 0.65, 0.35, 3.3);
  const aExp = clamp(1.05 - diff * 0.55, 0.25, 3.0);

  const sampleGoals = (exp: number) => {
    let goals = 0;
    for (let i = 0; i < 6; i++) {
      if (Math.random() < exp / 6) goals++;
    }
    return goals;
  };

  return { hg: sampleGoals(hExp), ag: sampleGoals(aExp) };
}

function updateStandingsForFixture(
  rows: StandingRow[],
  homeId: string,
  awayId: string,
  hg: number,
  ag: number
) {
  const hRow = rows.find((r) => r.clubId === homeId);
  const aRow = rows.find((r) => r.clubId === awayId);
  if (!hRow || !aRow) return;

  hRow.played += 1;
  aRow.played += 1;
  hRow.gf += hg;
  hRow.ga += ag;
  aRow.gf += ag;
  aRow.ga += hg;

  if (hg > ag) {
    hRow.won += 1;
    hRow.points += 3;
    aRow.lost += 1;
  } else if (ag > hg) {
    aRow.won += 1;
    aRow.points += 3;
    hRow.lost += 1;
  } else {
    hRow.drawn += 1;
    aRow.drawn += 1;
    hRow.points += 1;
    aRow.points += 1;
  }
}

export function applyRoundResults(
  career: CareerState,
  userFixtureId: string,
  userHomeGoals: number,
  userAwayGoals: number,
  goalScorers: { clubId: string; playerName: string; minute: number }[]
): { nextCareer: CareerState; summary: MatchResultSummary } {
  const nextClubs: Record<string, Club> = JSON.parse(JSON.stringify(career.clubs));
  const nextStandings: Record<DivisionId, StandingRow[]> = JSON.parse(JSON.stringify(career.standings));
  const nextFixtures: Fixture[] = career.fixtures.map((f) => ({ ...f }));
  const round = career.currentRound;

  const userFix = nextFixtures.find((f) => f.id === userFixtureId)!;
  userFix.played = true;
  userFix.homeGoals = userHomeGoals;
  userFix.awayGoals = userAwayGoals;
  updateStandingsForFixture(
    nextStandings[userFix.division],
    userFix.homeClubId,
    userFix.awayClubId,
    userHomeGoals,
    userAwayGoals
  );

  // Simulate all other fixtures in this round across A, B, C
  for (const fix of nextFixtures) {
    if (fix.round === round && fix.id !== userFixtureId && !fix.played) {
      const home = nextClubs[fix.homeClubId];
      const away = nextClubs[fix.awayClubId];
      const { hg, ag } = simulateAiMatchScore(home, away);
      fix.played = true;
      fix.homeGoals = hg;
      fix.awayGoals = ag;
      updateStandingsForFixture(nextStandings[fix.division], fix.homeClubId, fix.awayClubId, hg, ag);
    }
  }

  // Sort standings
  nextStandings.A = sortStandings(nextStandings.A);
  nextStandings.B = sortStandings(nextStandings.B);
  nextStandings.C = sortStandings(nextStandings.C);

  // Calculate financial reward for user club
  const userClub = nextClubs[career.userClubId];
  const isUserHome = userFix.homeClubId === career.userClubId;
  const userGoals = isUserHome ? userHomeGoals : userAwayGoals;
  const oppGoals = isUserHome ? userAwayGoals : userHomeGoals;

  const divMultiplier = userClub.division === 'A' ? 2.6 : userClub.division === 'B' ? 1.6 : 1.0;
  let rewardMoney = Math.round((isUserHome ? 14 : 6) * divMultiplier); // gate receipts
  if (userGoals > oppGoals) {
    rewardMoney += Math.round(24 * divMultiplier);
  } else if (userGoals === oppGoals) {
    rewardMoney += Math.round(10 * divMultiplier);
  } else {
    rewardMoney += Math.round(4 * divMultiplier);
  }
  userClub.budget += rewardMoney;

  // Player XP, stamina & evolution for user club
  const starterSet = new Set(userClub.starterIds);
  const xpGainedPlayers: { playerId: string; name: string; oldOvr: number; newOvr: number }[] = [];

  for (const player of userClub.squad) {
    const playedMatch = starterSet.has(player.id);
    const oldOvr = player.overall;

    // Goals tally
    const scoredCount = goalScorers.filter(
      (g) => g.clubId === userClub.id && g.playerName === player.name
    ).length;
    player.goals += scoredCount;

    if (playedMatch) {
      player.minutesPlayed += 90;
      player.energy = clamp(player.energy - randInt(8, 14), 35, 100);
      // Morale adjusts on result
      if (userGoals > oppGoals) player.morale = clamp(player.morale + 5, 40, 100);
      else if (userGoals < oppGoals) player.morale = clamp(player.morale - 4, 40, 100);

      // Youth growth accelerates when playing minutes!
      if (player.overall < player.potential) {
        const ageBonus = player.age <= 18 ? 0.58 : player.age <= 21 ? 0.42 : player.age <= 25 ? 0.2 : 0.08;
        const perfBonus = scoredCount > 0 ? 0.22 : 0;
        if (Math.random() < ageBonus + perfBonus) {
          player.overall = clamp(player.overall + 1, 40, player.potential);
          player.value = calculateMarketValue(player.overall, player.age, player.potential);
          xpGainedPlayers.push({
            playerId: player.id,
            name: player.name,
            oldOvr,
            newOvr: player.overall,
          });
        }
      }
    } else {
      // Bench recovery
      player.energy = clamp(player.energy + randInt(12, 20), 45, 100);
      if (player.age <= 19 && player.overall < player.potential && Math.random() < 0.14) {
        player.overall = clamp(player.overall + 1, 40, player.potential);
        player.value = calculateMarketValue(player.overall, player.age, player.potential);
        xpGainedPlayers.push({
          playerId: player.id,
          name: player.name,
          oldOvr,
          newOvr: player.overall,
        });
      }
    }

    // Small baseline match-day recovery so starters don't hit 0 permanently
    player.energy = clamp(player.energy + 6, 40, 100);
  }

  // Generate Transfer Offers (especially for wonderkids or top performers)
  const existingOffers = career.transferOffers.filter((o) => o.expiresRound >= round + 1);
  const newOffers: TransferOffer[] = [...existingOffers];

  if (newOffers.length < 3 && Math.random() < 0.62) {
    const candidates = userClub.squad.filter(
      (p) =>
        !newOffers.some((o) => o.playerId === p.id) &&
        (p.isWonderkid || p.isAcademy || p.overall >= getClubOvr(userClub))
    );
    if (candidates.length > 0 && userClub.squad.length > 12) {
      // Prefer bidding on Wonderkids / high-potential youth
      const youthStars = candidates.filter((p) => p.age <= 21 && p.potential >= 80);
      const target =
        youthStars.length > 0 && Math.random() < 0.7
          ? pickRandom(youthStars)
          : pickRandom(candidates);

      const buyingClubs = Object.values(nextClubs).filter(
        (c) => c.id !== userClub.id && (c.division === 'A' || c.division === 'B')
      );
      const buyer = pickRandom(buyingClubs);
      const premium = target.isWonderkid ? randInt(135, 195) / 100 : randInt(105, 138) / 100;
      const offerAmount = Math.max(25, Math.round(target.value * premium));

      newOffers.push({
        id: nextId('off'),
        fromClubId: buyer.id,
        fromClubName: buyer.name,
        playerId: target.id,
        playerName: target.name,
        playerOverall: target.overall,
        playerPotential: target.potential,
        playerAge: target.age,
        playerPosition: target.position,
        offerAmount,
        expiresRound: Math.min(career.totalRounds, round + 3),
        isWonderkidBid: Boolean(target.isWonderkid || target.potential >= 84),
      });
    }
  }

  const financeHistory = [
    {
      id: nextId('fin'),
      round,
      season: career.season,
      description:
        userGoals > oppGoals
          ? `Vitória vs ${nextClubs[isUserHome ? userFix.awayClubId : userFix.homeClubId].shortName} (Bilheteria + Prêmio)`
          : userGoals === oppGoals
          ? `Empate vs ${nextClubs[isUserHome ? userFix.awayClubId : userFix.homeClubId].shortName}`
          : `Renda de jogo vs ${nextClubs[isUserHome ? userFix.awayClubId : userFix.homeClubId].shortName}`,
      amount: rewardMoney,
    },
    ...career.financeHistory,
  ].slice(0, 40);

  const isSeasonOver = round >= career.totalRounds;

  const nextCareer: CareerState = {
    ...career,
    clubs: nextClubs,
    standings: nextStandings,
    fixtures: nextFixtures,
    currentRound: isSeasonOver ? round : round + 1,
    transferOffers: newOffers,
    financeHistory,
    seasonFinished: isSeasonOver,
  };

  return {
    nextCareer,
    summary: {
      fixtureId: userFix.id,
      homeClubId: userFix.homeClubId,
      awayClubId: userFix.awayClubId,
      homeGoals: userHomeGoals,
      awayGoals: userAwayGoals,
      goalScorers,
      rewardMoney,
      xpGainedPlayers,
    },
  };
}

export function advanceToNextSeason(career: CareerState): {
  nextCareer: CareerState;
  seasonReport: {
    userPosition: number;
    oldDivision: DivisionId;
    newDivision: DivisionId;
    statusText: string;
    prizeMoney: number;
  };
} {
  const nextClubs: Record<string, Club> = JSON.parse(JSON.stringify(career.clubs));
  const userClub = nextClubs[career.userClubId];
  const oldDivision = userClub.division;

  const tableA = sortStandings(career.standings.A);
  const tableB = sortStandings(career.standings.B);
  const tableC = sortStandings(career.standings.C);

  const userTable = oldDivision === 'A' ? tableA : oldDivision === 'B' ? tableB : tableC;
  const userPosition = userTable.findIndex((r) => r.clubId === userClub.id) + 1;

  // Promotion / Relegation (Top 2 up, Bottom 2 down)
  const downFromA = tableA.slice(-2).map((r) => r.clubId);
  const upToA = tableB.slice(0, 2).map((r) => r.clubId);
  const downFromB = tableB.slice(-2).map((r) => r.clubId);
  const upToB = tableC.slice(0, 2).map((r) => r.clubId);

  for (const id of downFromA) nextClubs[id].division = 'B';
  for (const id of upToA) nextClubs[id].division = 'A';
  for (const id of downFromB) nextClubs[id].division = 'C';
  for (const id of upToB) nextClubs[id].division = 'B';

  const newDivision = nextClubs[career.userClubId].division;

  // Prize money & trophies
  let prizeMoney = oldDivision === 'A' ? 140 : oldDivision === 'B' ? 75 : 35;
  if (userPosition === 1) prizeMoney += oldDivision === 'A' ? 350 : oldDivision === 'B' ? 180 : 100;
  else if (userPosition === 2) prizeMoney += oldDivision === 'A' ? 200 : oldDivision === 'B' ? 110 : 65;
  else if (userPosition <= 4) prizeMoney += 45;

  userClub.budget += prizeMoney;

  const trophies = [...career.trophies];
  if (userPosition === 1) {
    trophies.push({
      season: career.season,
      title: `Campeão da Série ${oldDivision}`,
      division: oldDivision,
    });
  } else if (newDivision !== oldDivision && ((oldDivision === 'C' && newDivision === 'B') || (oldDivision === 'B' && newDivision === 'A'))) {
    trophies.push({
      season: career.season,
      title: `Acesso à Série ${newDivision}`,
      division: oldDivision,
    });
  }

  let statusText = `Você terminou em ${userPosition}º lugar na Série ${oldDivision}.`;
  if (userPosition === 1) {
    statusText =
      oldDivision === 'A'
        ? `CAMPEÃO DA SÉRIE A! Título histórico conquistado!`
        : `CAMPEÃO DA SÉRIE ${oldDivision}! Acesso garantido à Série ${newDivision}!`;
  } else if (newDivision !== oldDivision) {
    if (
      (oldDivision === 'C' && newDivision === 'B') ||
      (oldDivision === 'B' && newDivision === 'A')
    ) {
      statusText = `ACESSO CONQUISTADO! ${userPosition}º lugar leva o clube à Série ${newDivision}!`;
    } else {
      statusText = `Rebaixado para a Série ${newDivision} após terminar em ${userPosition}º lugar.`;
    }
  }

  // Age progression & regeneration across all clubs
  for (const club of Object.values(nextClubs)) {
    const updatedSquad: Player[] = [];
    for (const p of club.squad) {
      const nextAge = p.age + 1;
      // Retire veterans > 35 (only if squad stays >= 13)
      if (nextAge >= 36 && club.squad.length > 13 && Math.random() < 0.7) {
        continue;
      }
      let nextOvr = p.overall;
      if (nextAge <= 21 && p.overall < p.potential) {
        nextOvr = clamp(p.overall + randInt(1, 3), 40, p.potential);
      } else if (nextAge >= 32) {
        nextOvr = clamp(p.overall - randInt(1, 2), 42, 95);
      }
      updatedSquad.push({
        ...p,
        age: nextAge,
        overall: nextOvr,
        energy: 100,
        morale: 85,
        minutesPlayed: 0,
        goals: 0,
        assists: 0,
        value: calculateMarketValue(nextOvr, nextAge, p.potential),
      });
    }

    // Ensure at least 14 players per club
    while (updatedSquad.length < 14) {
      const pos = updatedSquad.some((p) => p.position === 'GOL')
        ? pickRandom(['DEF', 'MEI', 'ATA'] as const)
        : 'GOL';
      const avgOvr = club.division === 'A' ? 74 : club.division === 'B' ? 65 : 56;
      updatedSquad.push(createPlayer(pos, avgOvr - 4, [17, 21]));
    }

    club.squad = updatedSquad;
    club.starterIds = autoPickStarters(updatedSquad, club.formation);
    // AI clubs earn seasonal budget
    if (club.id !== userClub.id) {
      club.budget += club.division === 'A' ? 260 : club.division === 'B' ? 140 : 75;
    }
  }

  // New fixtures & standings
  const divisions: DivisionId[] = ['A', 'B', 'C'];
  let fixtures: Fixture[] = [];
  for (const div of divisions) {
    const ids = Object.values(nextClubs)
      .filter((c) => c.division === div)
      .map((c) => c.id);
    fixtures = fixtures.concat(generateDivisionFixtures(ids, div));
  }

  const standings = createInitialStandings(nextClubs);

  return {
    nextCareer: {
      ...career,
      season: career.season + 1,
      currentRound: 1,
      clubs: nextClubs,
      standings,
      fixtures,
      transferOffers: [],
      trophies,
      seasonFinished: false,
      financeHistory: [
        {
          id: nextId('fin'),
          round: 1,
          season: career.season + 1,
          description: `Premiação final da Temporada ${career.season}`,
          amount: prizeMoney,
        },
        ...career.financeHistory,
      ].slice(0, 40),
    },
    seasonReport: {
      userPosition,
      oldDivision,
      newDivision,
      statusText,
      prizeMoney,
    },
  };
}

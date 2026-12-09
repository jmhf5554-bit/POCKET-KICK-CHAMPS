export type Position = 'GOL' | 'DEF' | 'MEI' | 'ATA';

export type DivisionId = 'A' | 'B' | 'C';

export type FormationId = '4-4-2' | '4-3-3' | '3-5-2' | '4-2-3-1';

export type CrestPattern = 'stripes' | 'halves' | 'sash' | 'hoops' | 'solid';

export interface Player {
  id: string;
  name: string;
  age: number;
  position: Position;
  overall: number; // 40..99
  potential: number; // 40..99
  energy: number; // 0..100
  morale: number; // 0..100
  value: number; // in R$ thousands (e.g. 45 = R$ 45 mil)
  minutesPlayed: number;
  goals: number;
  assists: number;
  isAcademy?: boolean;
  isWonderkid?: boolean;
  trait?: string;
}

export interface Club {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  pattern: CrestPattern;
  division: DivisionId;
  stadium: string;
  budget: number; // in R$ thousands
  formation: FormationId;
  squad: Player[]; // First 11 are starters when sorted/organized, or track starterIds
  starterIds: string[];
  academyIds: string[];
}

export interface StandingRow {
  clubId: string;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
}

export interface Fixture {
  id: string;
  round: number;
  division: DivisionId;
  homeClubId: string;
  awayClubId: string;
  played: boolean;
  homeGoals?: number;
  awayGoals?: number;
}

export interface Prospect {
  id: string;
  name: string;
  age: number;
  position: Position;
  overall: number;
  potential: number;
  estimatedMinPot: number;
  estimatedMaxPot: number;
  partialReport: string;
  revealedTrait: string;
  tested: boolean;
  testScore?: number; // 0..100 from mini-game
  signingCost: number; // in R$ thousands
  scoutTier: 'local' | 'international';
  isWonderkid: boolean;
  signed?: boolean;
}

export interface TransferOffer {
  id: string;
  fromClubId: string;
  fromClubName: string;
  playerId: string;
  playerName: string;
  playerOverall: number;
  playerPotential: number;
  playerAge: number;
  playerPosition: Position;
  offerAmount: number; // in R$ thousands
  expiresRound: number;
  isWonderkidBid?: boolean;
}

export interface FinanceEntry {
  id: string;
  round: number;
  season: number;
  description: string;
  amount: number; // positive = income, negative = expense
}

export interface CareerState {
  version: number;
  season: number;
  currentRound: number; // 1..18 (10 teams double round robin = 18 rounds)
  totalRounds: number;
  userClubId: string;
  clubs: Record<string, Club>;
  standings: Record<DivisionId, StandingRow[]>;
  fixtures: Fixture[];
  currentProspects: Prospect[];
  transferOffers: TransferOffer[];
  financeHistory: FinanceEntry[];
  trophies: { season: number; title: string; division: DivisionId }[];
  seasonFinished: boolean;
}

export type KeyMomentType =
  | 'ATTACK_BUILD' // Pass/dribble then shoot
  | 'ATTACK_SHOT' // Direct shot / free kick / penalty
  | 'DEFEND_TACKLE' // Timed tackle / interception
  | 'DEFEND_GK'; // Goalkeeper dive save

export interface KeyMoment {
  id: string;
  minute: number;
  type: KeyMomentType;
  title: string;
  description: string;
  player: Player;
  opponentOvr: number;
}

export interface MatchResultSummary {
  fixtureId: string;
  homeClubId: string;
  awayClubId: string;
  homeGoals: number;
  awayGoals: number;
  goalScorers: { clubId: string; playerName: string; minute: number }[];
  rewardMoney: number;
  xpGainedPlayers: { playerId: string; name: string; oldOvr: number; newOvr: number }[];
}

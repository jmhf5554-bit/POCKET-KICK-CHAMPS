import { Club, CrestPattern, DivisionId, FormationId, Player, Position, Prospect } from '../types/game';

interface ClubTemplate {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  pattern: CrestPattern;
  division: DivisionId;
  stadium: string;
  baseOvr: number;
  budget: number;
}

export const CLUB_TEMPLATES: ClubTemplate[] = [
  // SÉRIE A (10 Clubes)
  { id: 'rubro_rj', name: 'Rubro-Negro RJ', shortName: 'RNR', primaryColor: '#DC2626', secondaryColor: '#111827', pattern: 'hoops', division: 'A', stadium: 'Arena Maracanã Sul', baseOvr: 79, budget: 650 },
  { id: 'alviverde_sp', name: 'Alviverde SP', shortName: 'AVP', primaryColor: '#15803D', secondaryColor: '#F8FAFC', pattern: 'solid', division: 'A', stadium: 'Parque Palestra', baseOvr: 78, budget: 620 },
  { id: 'madrid_real', name: 'Madrid Real', shortName: 'MDR', primaryColor: '#F8FAFC', secondaryColor: '#F59E0B', pattern: 'sash', division: 'A', stadium: 'Estádio Castela', baseOvr: 82, budget: 900 },
  { id: 'catalunya_fc', name: 'Catalunya FC', shortName: 'CAT', primaryColor: '#1D4ED8', secondaryColor: '#B91C1C', pattern: 'stripes', division: 'A', stadium: 'Camp Nou Sul', baseOvr: 80, budget: 780 },
  { id: 'manchester_azul', name: 'Manchester Azul', shortName: 'MNA', primaryColor: '#38BDF8', secondaryColor: '#0F172A', pattern: 'solid', division: 'A', stadium: 'Arena Etihad', baseOvr: 81, budget: 860 },
  { id: 'munique_fc', name: 'Munique FC', shortName: 'MUN', primaryColor: '#B91C1C', secondaryColor: '#F8FAFC', pattern: 'halves', division: 'A', stadium: 'Arena Baviera', baseOvr: 80, budget: 790 },
  { id: 'galo_mg', name: 'Galo Mineiro', shortName: 'GAL', primaryColor: '#111827', secondaryColor: '#F8FAFC', pattern: 'stripes', division: 'A', stadium: 'Arena MRV Sul', baseOvr: 76, budget: 480 },
  { id: 'tricolor_sp', name: 'Tricolor Paulista', shortName: 'TRI', primaryColor: '#EF4444', secondaryColor: '#111827', pattern: 'hoops', division: 'A', stadium: 'Estádio Morumbi', baseOvr: 75, budget: 450 },
  { id: 'paris_estrela', name: 'Paris Estrela', shortName: 'PRS', primaryColor: '#1E3A8A', secondaryColor: '#EF4444', pattern: 'sash', division: 'A', stadium: 'Parc des Princes', baseOvr: 79, budget: 820 },
  { id: 'milao_rosso', name: 'Milão Rossonero', shortName: 'MIL', primaryColor: '#991B1B', secondaryColor: '#090D16', pattern: 'stripes', division: 'A', stadium: 'San Siro Clássico', baseOvr: 77, budget: 540 },

  // SÉRIE B (10 Clubes)
  { id: 'estrela_rj', name: 'Estrela Solitária', shortName: 'EST', primaryColor: '#1F2937', secondaryColor: '#F8FAFC', pattern: 'stripes', division: 'B', stadium: 'Engenhão Norte', baseOvr: 70, budget: 290 },
  { id: 'imortal_rs', name: 'Imortal RS', shortName: 'IMO', primaryColor: '#0284C7', secondaryColor: '#111827', pattern: 'stripes', division: 'B', stadium: 'Arena Pampa', baseOvr: 69, budget: 270 },
  { id: 'colorado_rs', name: 'Colorado RS', shortName: 'COL', primaryColor: '#E11D48', secondaryColor: '#F8FAFC', pattern: 'solid', division: 'B', stadium: 'Beira-Lago', baseOvr: 69, budget: 275 },
  { id: 'celeste_mg', name: 'Celeste MG', shortName: 'CEL', primaryColor: '#1D4ED8', secondaryColor: '#F8FAFC', pattern: 'solid', division: 'B', stadium: 'Mineirão Azul', baseOvr: 68, budget: 250 },
  { id: 'esquadrao_ba', name: 'Esquadrão BA', shortName: 'ESQ', primaryColor: '#2563EB', secondaryColor: '#DC2626', pattern: 'halves', division: 'B', stadium: 'Fonte Nova Arena', baseOvr: 67, budget: 240 },
  { id: 'furacao_pr', name: 'Furacão PR', shortName: 'FUR', primaryColor: '#DC2626', secondaryColor: '#18181B', pattern: 'sash', division: 'B', stadium: 'Arena da Baixada', baseOvr: 67, budget: 235 },
  { id: 'londres_vermelho', name: 'Londres Vermelho', shortName: 'LDN', primaryColor: '#E11D48', secondaryColor: '#F8FAFC', pattern: 'halves', division: 'B', stadium: 'Highbury Sul', baseOvr: 71, budget: 320 },
  { id: 'turim_alvinegra', name: 'Turim Alvinegra', shortName: 'TUR', primaryColor: '#0F172A', secondaryColor: '#F8FAFC', pattern: 'stripes', division: 'B', stadium: 'Estádio Piemonte', baseOvr: 70, budget: 310 },
  { id: 'porto_dragao', name: 'Porto Dragão', shortName: 'PRT', primaryColor: '#1E40AF', secondaryColor: '#F8FAFC', pattern: 'stripes', division: 'B', stadium: 'Arena Invicta', baseOvr: 68, budget: 260 },
  { id: 'leao_recife', name: 'Leão do Recife', shortName: 'LEO', primaryColor: '#B91C1C', secondaryColor: '#F59E0B', pattern: 'hoops', division: 'B', stadium: 'Ilha do Retiro', baseOvr: 65, budget: 210 },

  // SÉRIE C (10 Clubes iniciais jogáveis)
  { id: 'peixe_litoral', name: 'Peixe Litoral', shortName: 'PXL', primaryColor: '#F8FAFC', secondaryColor: '#0F172A', pattern: 'sash', division: 'C', stadium: 'Vila do Porto', baseOvr: 61, budget: 165 },
  { id: 'leao_fortaleza', name: 'Tricolor Cearense', shortName: 'TCE', primaryColor: '#1D4ED8', secondaryColor: '#EF4444', pattern: 'hoops', division: 'C', stadium: 'Castelão do Sol', baseOvr: 60, budget: 150 },
  { id: 'coxa_verde', name: 'Pinheiro FC', shortName: 'PIN', primaryColor: '#16A34A', secondaryColor: '#F8FAFC', pattern: 'hoops', division: 'C', stadium: 'Couto Pinheiro', baseOvr: 59, budget: 140 },
  { id: 'tigre_sc', name: 'Tigre Catarinense', shortName: 'TIG', primaryColor: '#EAB308', secondaryColor: '#111827', pattern: 'hoops', division: 'C', stadium: 'Heriberto Sul', baseOvr: 58, budget: 130 },
  { id: 'esmeraldino_go', name: 'Esmeraldino GO', shortName: 'ESM', primaryColor: '#059669', secondaryColor: '#F8FAFC', pattern: 'solid', division: 'C', stadium: 'Serra Dourada', baseOvr: 58, budget: 135 },
  { id: 'macaca_camp', name: 'Ponte Preta Sul', shortName: 'PPS', primaryColor: '#18181B', secondaryColor: '#F8FAFC', pattern: 'sash', division: 'C', stadium: 'Moisés Arena', baseOvr: 57, budget: 120 },
  { id: 'bugre_camp', name: 'Guarani do Bosque', shortName: 'GDB', primaryColor: '#15803D', secondaryColor: '#FDE047', pattern: 'halves', division: 'C', stadium: 'Brinco de Ouro', baseOvr: 57, budget: 125 },
  { id: 'papao_pa', name: 'Bicolor Paraense', shortName: 'BCP', primaryColor: '#0284C7', secondaryColor: '#F8FAFC', pattern: 'stripes', division: 'C', stadium: 'Mangueirão Norte', baseOvr: 56, budget: 115 },
  { id: 'dragao_go', name: 'Dragão Rubro', shortName: 'DRG', primaryColor: '#DC2626', secondaryColor: '#111827', pattern: 'halves', division: 'C', stadium: 'Antônio Accioly', baseOvr: 56, budget: 110 },
  { id: 'ferroviaria_sp', name: 'Locomotiva FC', shortName: 'LOC', primaryColor: '#7F1D1D', secondaryColor: '#F8FAFC', pattern: 'solid', division: 'C', stadium: 'Fonte Luminosa', baseOvr: 55, budget: 105 },
];

const FIRST_NAMES_BR = [
  'Gabriel', 'Lucas', 'Matheus', 'Rafael', 'Bruno', 'Gustavo', 'Thiago', 'Felipe',
  'Pedro', 'João', 'Vinícius', 'Caio', 'Igor', 'Danilo', 'Rodrigo', 'Eduardo',
  'Kauã', 'Enzo', 'Breno', 'Yuri', 'Murilo', 'Diego', 'Luan', 'Heitor',
  'Arthur', 'Davi', 'Samuel', 'Nicolas', 'Ruan', 'Cauê', 'Vitor', 'André',
];

const LAST_NAMES_BR = [
  'Silva', 'Santos', 'Oliveira', 'Souza', 'Pereira', 'Costa', 'Rodrigues', 'Almeida',
  'Nascimento', 'Lima', 'Araújo', 'Fernandes', 'Carvalho', 'Gomes', 'Martins', 'Rocha',
  'Ribeiro', 'Alves', 'Monteiro', 'Mendes', 'Barros', 'Freitas', 'Barbosa', 'Cardoso',
  'Teixeira', 'Moura', 'Nunes', 'Cavalcanti', 'Dias', 'Moreira', 'Ferreira', 'Vieira',
];

const INTL_FIRST_NAMES = [
  'Mateo', 'Thiago', 'Julián', 'Enzo', 'Lamine', 'Jude', 'Kylian', 'Florian',
  'Kenan', 'Arda', 'Gavi', 'Endrick', 'Estêvão', 'Savinho', 'Franco', 'Valentín',
  'Dario', 'Sandro', 'Nico', 'Pau', 'Rayan', 'Kobe', 'Milo', 'Téo',
];

const INTL_LAST_NAMES = [
  'Álvarez', 'Paz', 'Bellingham', 'Yamal', 'Musiala', 'Wirtz', 'Güler', 'Varela',
  'Sosa', 'Mancini', 'Moretti', 'Dupont', 'Laurent', 'Keller', 'Vargas', 'Rojas',
  'Sánchez', 'Navarro', 'Bianchi', 'Valverde', 'Almada', 'Prestianni',
];

const SCOUT_REPORTS: Record<Position, { partial: string; trait: string }[]> = {
  GOL: [
    { partial: 'Reflexos elétricos no mano a mano, mas hesita em cruzamentos.', trait: 'Pegador de Pênalti' },
    { partial: 'Ótima reposição com os pés e leitura de área promissora.', trait: 'Muralha na Área' },
    { partial: 'Envergadura acima da média, precisa ganhar massa muscular.', trait: 'Elástico' },
  ],
  DEF: [
    { partial: 'Desarme limpo e timing afiado, porém sai pouco para o jogo.', trait: 'Carrinhos Precisos' },
    { partial: 'Muito veloz na cobertura lateral, ainda comete faltas bobas.', trait: 'Velocidade de Cobertura' },
    { partial: 'Forte no jogo aéreo e liderança vocal desde cedo.', trait: 'Líder Defensivo' },
  ],
  MEI: [
    { partial: 'Visão de passe vertical rara, mas cansa rápido no segundo tempo.', trait: 'Passe Cirúrgico' },
    { partial: 'Chute colocado perigoso de fora da área; precisa marcar mais.', trait: 'Chute de Curva' },
    { partial: 'Controle de bola colado no pé e drible curto desconcertante.', trait: 'Maestro' },
  ],
  ATA: [
    { partial: 'Explosivo nos primeiros metros, mas ainda finaliza afobado.', trait: 'Velocista Nato' },
    { partial: 'Faro de gol apurado dentro da área; pouco participativo fora dela.', trait: 'Matador Frio' },
    { partial: 'Drible imprevisível pela ponta e bola parada venenosa.', trait: 'Especialista em Curva' },
  ],
};

let uidCounter = 1;
export function nextId(prefix = 'id'): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

export function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function calculateMarketValue(overall: number, age: number, potential: number): number {
  const base = Math.pow(Math.max(1, overall - 35), 2.15) * 0.24;
  const youthMult = age <= 19 ? 1.55 : age <= 23 ? 1.25 : age >= 31 ? 0.55 : 1.0;
  const potBonus = Math.max(0, potential - overall) * (age <= 21 ? 3.4 : 1.1);
  return Math.max(12, Math.round(base * youthMult + potBonus));
}

export function generatePlayerName(international = false): string {
  if (international && Math.random() < 0.72) {
    return `${pickRandom(INTL_FIRST_NAMES)} ${pickRandom(INTL_LAST_NAMES)}`;
  }
  return `${pickRandom(FIRST_NAMES_BR)} ${pickRandom(LAST_NAMES_BR)}`;
}

export function createPlayer(
  position: Position,
  targetOvr: number,
  ageRange: [number, number] = [19, 31],
  potentialFloor?: number
): Player {
  const age = randInt(ageRange[0], ageRange[1]);
  const ovr = clamp(targetOvr + randInt(-3, 3), 42, 94);
  const potentialGap = age <= 20 ? randInt(8, 20) : age <= 24 ? randInt(3, 10) : randInt(0, 3);
  const potential = clamp(Math.max(potentialFloor ?? ovr, ovr + potentialGap), ovr, 98);
  return {
    id: nextId('plr'),
    name: generatePlayerName(ovr >= 78 && Math.random() < 0.35),
    age,
    position,
    overall: ovr,
    potential,
    energy: randInt(82, 100),
    morale: randInt(72, 95),
    value: calculateMarketValue(ovr, age, potential),
    minutesPlayed: 0,
    goals: 0,
    assists: 0,
  };
}

export const FORMATIONS: Record<FormationId, Record<Position, number>> = {
  '4-4-2': { GOL: 1, DEF: 4, MEI: 4, ATA: 2 },
  '4-3-3': { GOL: 1, DEF: 4, MEI: 3, ATA: 3 },
  '3-5-2': { GOL: 1, DEF: 3, MEI: 5, ATA: 2 },
  '4-2-3-1': { GOL: 1, DEF: 4, MEI: 5, ATA: 1 },
};

export function autoPickStarters(squad: Player[], formation: FormationId): string[] {
  const req = FORMATIONS[formation];
  const chosen: string[] = [];
  const used = new Set<string>();

  const pickForPos = (pos: Position, count: number) => {
    const candidates = squad
      .filter((p) => p.position === pos && !used.has(p.id))
      .sort((a, b) => b.overall * 0.8 + b.energy * 0.2 - (a.overall * 0.8 + a.energy * 0.2));
    for (let i = 0; i < count && i < candidates.length; i++) {
      chosen.push(candidates[i].id);
      used.add(candidates[i].id);
    }
  };

  pickForPos('GOL', req.GOL);
  pickForPos('DEF', req.DEF);
  pickForPos('MEI', req.MEI);
  pickForPos('ATA', req.ATA);

  // Fallback if short on a position
  if (chosen.length < 11) {
    const remaining = squad
      .filter((p) => !used.has(p.id))
      .sort((a, b) => b.overall - a.overall);
    for (const p of remaining) {
      if (chosen.length >= 11) break;
      chosen.push(p.id);
      used.add(p.id);
    }
  }
  return chosen;
}

export function createInitialClubs(): Record<string, Club> {
  const clubs: Record<string, Club> = {};
  for (const tpl of CLUB_TEMPLATES) {
    const squad: Player[] = [
      createPlayer('GOL', tpl.baseOvr, [21, 32]),
      createPlayer('GOL', tpl.baseOvr - 6, [18, 26]),
      createPlayer('DEF', tpl.baseOvr + 1, [20, 31]),
      createPlayer('DEF', tpl.baseOvr, [20, 31]),
      createPlayer('DEF', tpl.baseOvr - 1, [19, 30]),
      createPlayer('DEF', tpl.baseOvr - 2, [19, 29]),
      createPlayer('DEF', tpl.baseOvr - 5, [18, 25]),
      createPlayer('MEI', tpl.baseOvr + 2, [20, 30]),
      createPlayer('MEI', tpl.baseOvr, [20, 29]),
      createPlayer('MEI', tpl.baseOvr - 1, [19, 28]),
      createPlayer('MEI', tpl.baseOvr - 2, [18, 27]),
      createPlayer('MEI', tpl.baseOvr - 5, [18, 24]),
      createPlayer('ATA', tpl.baseOvr + 2, [19, 29]),
      createPlayer('ATA', tpl.baseOvr, [19, 29]),
      createPlayer('ATA', tpl.baseOvr - 4, [18, 24]),
    ];

    const formation: FormationId = pickRandom(['4-4-2', '4-3-3', '4-2-3-1']);
    const starterIds = autoPickStarters(squad, formation);

    clubs[tpl.id] = {
      id: tpl.id,
      name: tpl.name,
      shortName: tpl.shortName,
      primaryColor: tpl.primaryColor,
      secondaryColor: tpl.secondaryColor,
      pattern: tpl.pattern,
      division: tpl.division,
      stadium: tpl.stadium,
      budget: tpl.budget,
      formation,
      squad,
      starterIds,
      academyIds: [],
    };
  }
  return clubs;
}

export function generateProspects(
  tier: 'local' | 'international',
  count = 4
): Prospect[] {
  const positions: Position[] = ['GOL', 'DEF', 'MEI', 'ATA'];
  const list: Prospect[] = [];

  for (let i = 0; i < count; i++) {
    const pos = i < 4 ? positions[i] : pickRandom(positions);
    const age = randInt(15, 18);

    // Local: cheap, low starting OVR (42-56), variable potential (62-85, rare 86+)
    // International: expensive, higher starting OVR (54-67), high chance of Wonderkids (82-96)
    const isWonderkid =
      tier === 'international' ? Math.random() < 0.45 : Math.random() < 0.12;

    const overall =
      tier === 'international'
        ? randInt(isWonderkid ? 58 : 52, isWonderkid ? 68 : 63)
        : randInt(42, isWonderkid ? 56 : 53);

    const potential = isWonderkid
      ? randInt(85, tier === 'international' ? 96 : 90)
      : tier === 'international'
      ? randInt(74, 84)
      : randInt(60, 79);

    const estSpread = tier === 'international' ? 6 : 11;
    const estimatedMinPot = clamp(potential - randInt(2, estSpread), overall + 2, 95);
    const estimatedMaxPot = clamp(potential + randInt(2, estSpread), estimatedMinPot + 3, 99);

    const reportPool = SCOUT_REPORTS[pos];
    const pickedReport = pickRandom(reportPool);

    const signingCost =
      tier === 'international'
        ? randInt(25, 55) + (overall - 50) * 2
        : randInt(5, 15) + Math.max(0, overall - 44);

    list.push({
      id: nextId('pros'),
      name: generatePlayerName(tier === 'international'),
      age,
      position: pos,
      overall,
      potential,
      estimatedMinPot,
      estimatedMaxPot,
      partialReport: pickedReport.partial,
      revealedTrait: pickedReport.trait,
      tested: false,
      signingCost,
      scoutTier: tier,
      isWonderkid,
    });
  }

  return list;
}

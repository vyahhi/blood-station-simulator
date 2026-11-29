export type BloodType = 'O-' | 'O+' | 'A-' | 'A+' | 'B-' | 'B+' | 'AB-' | 'AB+';

export const BLOOD_TYPES: BloodType[] = [
  'O-',
  'O+',
  'A-',
  'A+',
  'B-',
  'B+',
  'AB-',
  'AB+',
];

/**
 * Red blood cell transfusion compatibility:
 * COMPATIBLE_DONORS[recipient] lists all donor blood types safe to transfuse.
 */
export const COMPATIBLE_DONORS: Record<BloodType, BloodType[]> = {
  'O-': ['O-'],
  'O+': ['O-', 'O+'],
  'A-': ['O-', 'A-'],
  'A+': ['O-', 'O+', 'A-', 'A+'],
  'B-': ['O-', 'B-'],
  'B+': ['O-', 'O+', 'B-', 'B+'],
  'AB-': ['O-', 'A-', 'B-', 'AB-'],
  'AB+': ['O-', 'O+', 'A-', 'A+', 'B-', 'B+', 'AB-', 'AB+'],
};

export function isCompatible(recipient: BloodType, donor: BloodType): boolean {
  return COMPATIBLE_DONORS[recipient].includes(donor);
}

export type FlowSpeedMode = 'SLOW' | 'STANDARD' | 'RAPID';

export interface FlowProfile {
  mode: FlowSpeedMode;
  label: string;
  maxRate: number; // mL per second
  accel: number; // mL/s^2
  coastDecay: number; // damping rate on release
}

export const FLOW_PROFILES: Record<FlowSpeedMode, FlowProfile> = {
  SLOW: {
    mode: 'SLOW',
    label: 'Pediatric Drip',
    maxRate: 110,
    accel: 240,
    coastDecay: 11,
  },
  STANDARD: {
    mode: 'STANDARD',
    label: 'Standard IV',
    maxRate: 175,
    accel: 340,
    coastDecay: 9.5,
  },
  RAPID: {
    mode: 'RAPID',
    label: 'Trauma Rapid Infuser',
    maxRate: 265,
    accel: 520,
    coastDecay: 7.5,
  },
};

export type HairStyle =
  | 'swoop'
  | 'bob'
  | 'bun'
  | 'curly'
  | 'long'
  | 'spiky'
  | 'bald';

export interface PatientAppearance {
  skin: string;
  skinShadow: string;
  cheek: string;
  hairStyle: HairStyle;
  hairColor: string;
  glasses: boolean;
  beard: boolean;
  freckles: boolean;
  elder: boolean;
}

export interface Patient {
  id: string;
  name: string;
  caseNote: string;
  bloodType: BloodType;
  targetMl: number;
  flowMode: FlowSpeedMode;
  isVampire: boolean;
  maxSafeMl: number; // hard burst limit
  appearance: PatientAppearance;
}

const PATIENT_NAMES = [
  'Alex M.',
  'Maya K.',
  'Devon R.',
  'Sora T.',
  'Elena V.',
  'Marcus J.',
  'Priya N.',
  'Liam C.',
  'Chloe B.',
  'Kenji H.',
  'Nadia F.',
  'Samir P.',
];

const CASE_NOTES = [
  'Marathon dehydration',
  'Scooter wipeout on Mass Ave',
  'Post-op top-up',
  'Sundai all-nighter recovery',
  'Low hemoglobin',
  'Trauma bay #3',
  'Elective transfusion',
  'Emergency rapid fill',
];

const CLASSIC_TARGETS = [250, 350, 450, 500];

const HAIR_STYLES: HairStyle[] = [
  'swoop',
  'bob',
  'bun',
  'curly',
  'long',
  'spiky',
  'bald',
];

const ELDER_HAIR_COLORS = ['#c4c7c2', '#a6aca8', '#dde0da'];

interface PopulationProfile {
  tones: { skin: string; skinShadow: string; cheek: string }[];
  hairColors: string[];
  hairStyles: HairStyle[];
  bloodWeights: Record<BloodType, number>; // Real-world Red Cross / population % distributions
}

const POPULATION_PROFILES: PopulationProfile[] = [
  {
    // European / Caucasian (higher Rh- rate ~17%)
    tones: [
      { skin: '#f6d2be', skinShadow: '#e6b89f', cheek: '#e88b84' },
      { skin: '#f1c2ab', skinShadow: '#dfa98e', cheek: '#e47f79' },
    ],
    hairColors: ['#4b3629', '#7c5035', '#b56a3f', '#d2a45a', '#2f2d2c'],
    hairStyles: HAIR_STYLES,
    bloodWeights: {
      'O+': 37,
      'A+': 33,
      'B+': 9,
      'AB+': 3,
      'O-': 8,
      'A-': 7,
      'B-': 2,
      'AB-': 1,
    },
  },
  {
    // African / Black (higher O+ and B+, lower Rh-)
    tones: [
      { skin: '#8d573a', skinShadow: '#76462c', cheek: '#8c443b' },
      { skin: '#673d29', skinShadow: '#522f1e', cheek: '#6d352d' },
    ],
    hairColors: ['#252322', '#352d2a'],
    hairStyles: ['curly', 'bun', 'bald', 'spiky', 'swoop'],
    bloodWeights: {
      'O+': 47,
      'A+': 24,
      'B+': 18,
      'AB+': 4,
      'O-': 4,
      'A-': 2,
      'B-': 0.8,
      'AB-': 0.2,
    },
  },
  {
    // Hispanic / Latino (highest O+ ~53%)
    tones: [
      { skin: '#eba992', skinShadow: '#dd957c', cheek: '#df7671' },
      { skin: '#d89b72', skinShadow: '#c4855c', cheek: '#cb6d63' },
    ],
    hairColors: ['#2f2d2c', '#4b3629', '#61412d'],
    hairStyles: HAIR_STYLES,
    bloodWeights: {
      'O+': 53,
      'A+': 29,
      'B+': 9,
      'AB+': 2,
      'O-': 4,
      'A-': 2,
      'B-': 0.8,
      'AB-': 0.2,
    },
  },
  {
    // East Asian (high B+ and AB+, very rare Rh- ~2%)
    tones: [
      { skin: '#f3cfb6', skinShadow: '#e1b79b', cheek: '#e68882' },
      { skin: '#e8bc9c', skinShadow: '#d4a382', cheek: '#dc7c74' },
    ],
    hairColors: ['#262524', '#38322e'],
    hairStyles: ['swoop', 'bob', 'bun', 'long', 'spiky', 'bald'],
    bloodWeights: {
      'O+': 39,
      'A+': 27,
      'B+': 25,
      'AB+': 7,
      'O-': 1,
      'A-': 0.5,
      'B-': 0.4,
      'AB-': 0.1,
    },
  },
  {
    // South Asian (highest B+ ~33%, rare Rh-)
    tones: [
      { skin: '#c98b63', skinShadow: '#b3744d', cheek: '#bc6459' },
      { skin: '#b57852', skinShadow: '#9e633f', cheek: '#a9584d' },
    ],
    hairColors: ['#262423', '#3b2e28'],
    hairStyles: HAIR_STYLES,
    bloodWeights: {
      'O+': 35,
      'A+': 22,
      'B+': 33,
      'AB+': 7,
      'O-': 1,
      'A-': 0.7,
      'B-': 1,
      'AB-': 0.3,
    },
  },
];

function sampleWeightedBloodType(weights: Record<BloodType, number>): BloodType {
  const entries = BLOOD_TYPES.map((bt) => [bt, weights[bt]] as const);
  const total = entries.reduce((sum, [, w]) => sum + w, 0);
  let r = Math.random() * total;
  for (const [bt, w] of entries) {
    r -= w;
    if (r <= 0) return bt;
  }
  return 'O+';
}

function generateDemographicPatient(): {
  bloodType: BloodType;
  appearance: PatientAppearance;
} {
  const pop =
    POPULATION_PROFILES[Math.floor(Math.random() * POPULATION_PROFILES.length)];
  const tone = pop.tones[Math.floor(Math.random() * pop.tones.length)];
  const elder = Math.random() < 0.24;
  const hairStyle =
    pop.hairStyles[Math.floor(Math.random() * pop.hairStyles.length)];
  const hairColor = elder
    ? ELDER_HAIR_COLORS[Math.floor(Math.random() * ELDER_HAIR_COLORS.length)]
    : pop.hairColors[Math.floor(Math.random() * pop.hairColors.length)];
  const glasses = elder ? Math.random() < 0.55 : Math.random() < 0.28;
  const beard =
    hairStyle !== 'bun' && hairStyle !== 'long' && Math.random() < 0.26;
  const freckles = !beard && Math.random() < 0.22;

  return {
    bloodType: sampleWeightedBloodType(pop.bloodWeights),
    appearance: {
      skin: tone.skin,
      skinShadow: tone.skinShadow,
      cheek: tone.cheek,
      hairStyle,
      hairColor,
      glasses,
      beard,
      freckles,
      elder,
    },
  };
}

export function generatePatient(
  mode: 'classic' | 'shift',
  round: number
): Patient {
  const isVampire = mode === 'shift' && round >= 2 && Math.random() < 0.14;
  const { bloodType, appearance } = generateDemographicPatient();

  let targetMl: number;
  let flowMode: FlowSpeedMode;

  if (mode === 'classic') {
    targetMl =
      round === 1
        ? 450
        : CLASSIC_TARGETS[Math.floor(Math.random() * CLASSIC_TARGETS.length)];
    flowMode = 'STANDARD';
  } else {
    // Shift mode: varied targets and flow speeds that ramp up
    const raw = 200 + Math.floor(Math.random() * 7) * 50; // 200..500
    targetMl = raw;
    const roll = Math.random();
    if (round >= 4 && roll < 0.4) {
      flowMode = 'RAPID';
    } else if (roll < 0.25) {
      flowMode = 'SLOW';
    } else {
      flowMode = 'STANDARD';
    }
  }

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: isVampire
      ? 'Count Vlad (VIP)'
      : PATIENT_NAMES[Math.floor(Math.random() * PATIENT_NAMES.length)],
    caseNote: isVampire
      ? 'Night-shift connoisseur — accepts ANY type!'
      : CASE_NOTES[Math.floor(Math.random() * CASE_NOTES.length)],
    bloodType: isVampire ? 'AB+' : bloodType,
    targetMl,
    flowMode,
    isVampire,
    maxSafeMl: targetMl + 160,
    appearance,
  };
}

export type RoundGrade =
  | 'PERFECT'
  | 'SURGICAL'
  | 'STABLE'
  | 'SHAKY'
  | 'UNDERFILL'
  | 'OVERFILL'
  | 'MISMATCH';

export interface RoundResult {
  grade: RoundGrade;
  title: string;
  subtitle: string;
  deltaMl: number; // actual - target
  absErrorMl: number;
  points: number;
  oNegPenalty: boolean;
  compatible: boolean;
}

export function evaluateTransfusion(
  patient: Patient,
  donor: BloodType,
  pumpedMl: number,
  streak: number
): RoundResult {
  const compatible = patient.isVampire || isCompatible(patient.bloodType, donor);
  const deltaMl = Number((pumpedMl - patient.targetMl).toFixed(1));
  const absErrorMl = Number(Math.abs(deltaMl).toFixed(1));

  if (!compatible) {
    return {
      grade: 'MISMATCH',
      title: 'HEMOLYTIC ALARM!',
      subtitle: `${donor} is incompatible with ${patient.bloodType}. Compatible: ${COMPATIBLE_DONORS[patient.bloodType].join(', ')}`,
      deltaMl,
      absErrorMl,
      points: 0,
      oNegPenalty: false,
      compatible: false,
    };
  }

  // Check if player wasted O- when patient wasn't O- (and not vampire)
  const oNegPenalty =
    donor === 'O-' && patient.bloodType !== 'O-' && !patient.isVampire;

  const streakMult = 1 + Math.min(streak, 5) * 0.2;
  const vampBonus = patient.isVampire ? 1.5 : 1;

  if (absErrorMl <= 0.5) {
    const base = 1000;
    const pts = Math.round(base * streakMult * vampBonus) - (oNegPenalty ? 100 : 0);
    return {
      grade: 'PERFECT',
      title: 'PERFECT TRANSFUSION!',
      subtitle: oNegPenalty
        ? 'Dead-on accuracy! (-100 pts for using scarce O-)'
        : 'Exact mL! Chief of Medicine material.',
      deltaMl,
      absErrorMl,
      points: Math.max(100, pts),
      oNegPenalty,
      compatible: true,
    };
  }

  if (absErrorMl <= 3.0) {
    const base = 700;
    const pts = Math.round(base * streakMult * vampBonus) - (oNegPenalty ? 100 : 0);
    return {
      grade: 'SURGICAL',
      title: 'SURGICAL PRECISION',
      subtitle: oNegPenalty
        ? `Off by ${deltaMl > 0 ? '+' : ''}${deltaMl.toFixed(1)} mL (-100 pts O- reserve)`
        : `Within ${absErrorMl.toFixed(1)} mL of target!`,
      deltaMl,
      absErrorMl,
      points: Math.max(100, pts),
      oNegPenalty,
      compatible: true,
    };
  }

  if (absErrorMl <= 12.0) {
    const base = 420;
    const pts = Math.round(base * streakMult * vampBonus) - (oNegPenalty ? 75 : 0);
    return {
      grade: 'STABLE',
      title: 'PATIENT STABLE',
      subtitle: `Off by ${deltaMl > 0 ? '+' : ''}${deltaMl.toFixed(1)} mL. Vitals look good.`,
      deltaMl,
      absErrorMl,
      points: Math.max(50, pts),
      oNegPenalty,
      compatible: true,
    };
  }

  if (absErrorMl <= 30.0) {
    const base = 180;
    const pts = Math.round(base * vampBonus) - (oNegPenalty ? 50 : 0);
    return {
      grade: 'SHAKY',
      title: 'A LITTLE WOOZY',
      subtitle:
        deltaMl < 0
          ? `Short by ${absErrorMl.toFixed(1)} mL. Patient needs orange juice.`
          : `Over by +${absErrorMl.toFixed(1)} mL. Mild fluid overload.`,
      deltaMl,
      absErrorMl,
      points: Math.max(25, pts),
      oNegPenalty,
      compatible: true,
    };
  }

  if (deltaMl < 0) {
    return {
      grade: 'UNDERFILL',
      title: 'UNDER-TRANSFUSED',
      subtitle: `Stopped ${absErrorMl.toFixed(1)} mL short! Hold the pump longer.`,
      deltaMl,
      absErrorMl,
      points: 0,
      oNegPenalty,
      compatible: true,
    };
  }

  return {
    grade: 'OVERFILL',
    title: 'IV BAG OVERLOAD!',
    subtitle: `Overfilled by +${absErrorMl.toFixed(1)} mL! Release earlier next time.`,
    deltaMl,
    absErrorMl,
    points: 0,
    oNegPenalty,
    compatible: true,
  };
}

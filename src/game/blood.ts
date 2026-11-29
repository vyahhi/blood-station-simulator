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

const SKIN_TONES = [
  { skin: '#f6d2be', skinShadow: '#e6b89f', cheek: '#e88b84' },
  { skin: '#eba992', skinShadow: '#dd957c', cheek: '#df7671' },
  { skin: '#d89b72', skinShadow: '#c4855c', cheek: '#cb6d63' },
  { skin: '#b57852', skinShadow: '#9e633f', cheek: '#a9584d' },
  { skin: '#8d573a', skinShadow: '#76462c', cheek: '#8c443b' },
  { skin: '#673d29', skinShadow: '#522f1e', cheek: '#6d352d' },
];

const HAIR_STYLES: HairStyle[] = [
  'swoop',
  'bob',
  'bun',
  'curly',
  'long',
  'spiky',
  'bald',
];

const YOUNG_HAIR_COLORS = [
  '#2f2d2c', // jet black
  '#4b3629', // dark brown
  '#7c5035', // chestnut
  '#b56a3f', // auburn
  '#d2a45a', // golden blonde
];

const ELDER_HAIR_COLORS = ['#c4c7c2', '#a6aca8', '#dde0da'];

function randomAppearance(): PatientAppearance {
  const tone = SKIN_TONES[Math.floor(Math.random() * SKIN_TONES.length)];
  const elder = Math.random() < 0.24;
  const hairStyle =
    HAIR_STYLES[Math.floor(Math.random() * HAIR_STYLES.length)];
  const hairColor = elder
    ? ELDER_HAIR_COLORS[Math.floor(Math.random() * ELDER_HAIR_COLORS.length)]
    : YOUNG_HAIR_COLORS[Math.floor(Math.random() * YOUNG_HAIR_COLORS.length)];
  const glasses = elder ? Math.random() < 0.55 : Math.random() < 0.28;
  const beard =
    hairStyle !== 'bun' && hairStyle !== 'long' && Math.random() < 0.26;
  const freckles = !beard && Math.random() < 0.24;

  return {
    skin: tone.skin,
    skinShadow: tone.skinShadow,
    cheek: tone.cheek,
    hairStyle,
    hairColor,
    glasses,
    beard,
    freckles,
    elder,
  };
}

export function generatePatient(
  mode: 'classic' | 'shift',
  round: number
): Patient {
  const isVampire = mode === 'shift' && round >= 2 && Math.random() < 0.14;
  const bloodType =
    BLOOD_TYPES[Math.floor(Math.random() * BLOOD_TYPES.length)];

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
    appearance: randomAppearance(),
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

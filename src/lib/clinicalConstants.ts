// src/lib/clinicalConstants.ts
//
// Shared clinical option lists used by both the patient pre-assessment
// and the physio validate screen. Extracted from the original inline
// definitions in app/(patient)/pre-assessment/index.tsx so both screens
// stay in sync.
//
// IMPORTANT: changing these values may invalidate existing data in the
// database. Add new options to the end of arrays; do not rename existing
// values without a migration plan.

// ─── BODY REGIONS ────────────────────────────────────────────
// Used for: SubjectiveAssessment.bodyRegions
export const BODY_REGIONS = [
    'Head/Face',
    'Neck',
    'Shoulder',
    'Upper back',
    'Elbow',
    'Forearm',
    'Wrist/Hand',
    'Chest',
    'Mid back',
    'Lower back',
    'Hip',
    'Buttock',
    'Thigh',
    'Knee',
    'Calf',
    'Ankle/Foot',
] as const

// ─── SYMPTOM CHARACTER ───────────────────────────────────────
// Used for: SubjectiveAssessment.symptomCharacter
// Multi-select — patient picks all that apply
export const SYMPTOM_CHARACTER = [
    'Sharp / shooting',
    'Aching / dull',
    'Burning',
    'Throbbing / pulsing',
    'Tingling / pins and needles',
    'Numbness',
    'Stiffness',
    'Cramping',
] as const

// ─── AGGRAVATING FACTORS ─────────────────────────────────────
// Used for: SubjectiveAssessment.aggravatingFactors
export const AGGRAVATING = [
    'Sitting for long',
    'Standing for long',
    'Walking',
    'Bending forward',
    'Lifting',
    'Climbing stairs',
    'Lying down',
    'Coughing or sneezing',
    'Work activities',
    'Sport / exercise',
    'Driving',
    'Cold weather',
] as const

// ─── EASING FACTORS ──────────────────────────────────────────
// Used for: SubjectiveAssessment.easingFactors
export const EASING = [
    'Rest',
    'Heat',
    'Cold / ice',
    'Movement',
    'Stretching',
    'Massage',
    'Medication',
    'Certain positions',
    'Sleep',
] as const

// ─── ONSET TYPES ─────────────────────────────────────────────
// Used for: SubjectiveAssessment.onsetType
export const ONSET_TYPES = [
    { value: 'sudden', label: 'Sudden (specific incident)' },
    { value: 'gradual', label: 'Gradual (over weeks/months)' },
    { value: 'unknown', label: "I'm not sure" },
] as const

// ─── DURATION CATEGORIES ─────────────────────────────────────
// Used for: SubjectiveAssessment.durationCategory
export const DURATION_CATEGORIES = [
    { value: 'acute', label: 'Acute (< 4 weeks)' },
    { value: 'subacute', label: 'Subacute (4–12 weeks)' },
    { value: 'chronic', label: 'Chronic (> 12 weeks)' },
] as const

// ─── RED FLAG QUESTION KEYS ──────────────────────────────────
// The boolean response keys stored in SubjectiveAssessment.redFlagResponses
// (the JSON shape) plus the `anyFlagged` aggregate.
export const RED_FLAG_KEYS = [
    'fever',
    'weightLoss',
    'bladderBowel',
    'constantPain',
    'cancerHistory',
    'anticoagulants',
    'saddleAnaesthesia',
    'significantTrauma',
] as const

// Helper: human-readable labels for the red-flag keys (used in the
// validate screen so the physio sees a label, not a JSON key)
export const RED_FLAG_LABELS: Record<typeof RED_FLAG_KEYS[number], string> = {
    fever: 'Fever',
    weightLoss: 'Unexplained weight loss',
    bladderBowel: 'Bladder or bowel changes',
    constantPain: 'Constant unrelenting pain',
    cancerHistory: 'History of cancer',
    anticoagulants: 'On anticoagulants',
    saddleAnaesthesia: 'Saddle anaesthesia',
    significantTrauma: 'Significant trauma',
}

// ─── CLINICAL UNITS (physio's confirmed assessment unit) ────
// Used for: SubjectiveAssessment.confirmedUnit
export const CLINICAL_UNITS = [
    'ORTHOPAEDIC',
    'NEUROLOGICAL',
    'CARDIOPULMONARY',
    'PAEDIATRIC',
    'GERIATRIC',
    'WOMENS_HEALTH',
    'SPORTS',
    'OTHER',
] as const

export const CLINICAL_UNIT_LABELS: Record<typeof CLINICAL_UNITS[number], string> = {
    ORTHOPAEDIC: 'Orthopaedic',
    NEUROLOGICAL: 'Neurological',
    CARDIOPULMONARY: 'Cardiopulmonary',
    PAEDIATRIC: 'Paediatric',
    GERIATRIC: 'Geriatric',
    WOMENS_HEALTH: "Women's Health",
    SPORTS: 'Sports',
    OTHER: 'Other',
}

// ─── ASSESSMENT STYLES ───────────────────────────────────────
// Used for: SubjectiveAssessment.confirmedStyle
export const ASSESSMENT_STYLES = [
    { value: 'SEGMENTAL', label: 'Segmental' },
    { value: 'SYSTEMIC', label: 'Systemic' },
    { value: 'FUNCTIONAL', label: 'Functional' },
    { value: 'SCREENING', label: 'Screening' },
    { value: 'NEURODEVELOPMENTAL', label: 'Neurodevelopmental' },
] as const

// ─── TYPE EXPORTS ────────────────────────────────────────────
// Useful when consumers want literal-typed unions instead of plain string
export type BodyRegion = typeof BODY_REGIONS[number]
export type SymptomCharacter = typeof SYMPTOM_CHARACTER[number]
export type AggravatingFactor = typeof AGGRAVATING[number]
export type EasingFactor = typeof EASING[number]
export type OnsetType = typeof ONSET_TYPES[number]['value']
export type DurationCategory = typeof DURATION_CATEGORIES[number]['value']
export type RedFlagKey = typeof RED_FLAG_KEYS[number]
export type ClinicalUnit = typeof CLINICAL_UNITS[number]
export type AssessmentStyle = typeof ASSESSMENT_STYLES[number]['value']
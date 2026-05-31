import React, { useState, useRef } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, KeyboardAvoidingView,
  Platform, Alert, Animated,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router, useLocalSearchParams } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Ruler, MessageSquare, Thermometer, ClipboardList, Lock, Shield, AlertTriangle, Target, Check } from 'lucide-react-native'
import { Button } from '../../../src/components/ui/Button'
import { Input } from '../../../src/components/ui/Input'
import { Card } from '../../../src/components/ui/Card'
import {
  Colors, FontSize, FontWeight,
  Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'

// ─── CONSTANTS ───────────────────────────────────────────────
const BODY_REGIONS = [
  'Neck / Cervical', 'Shoulder', 'Elbow', 'Wrist / Hand',
  'Mid-back / Thoracic', 'Low back / Waist / Lumbar',
  'Hip / Groin', 'Knee', 'Ankle / Foot', 'Multiple regions',
]

const SYMPTOM_CHARACTER = [
  'Aching / dull', 'Sharp / like a knife', 'Burning / hot feeling',
  'Stiff / hard to move', 'Tingling / pins & needles',
  'Numb / no feeling', 'Weak / no strength',
  'Swollen', 'Clicking / catching', 'Throbbing / pulsing',
]

const AGGRAVATING = [
  'Sitting for long', 'Standing for long', 'Walking', 'Climbing stairs',
  'Bending forward', 'Bending backward', 'Lifting things',
  'Morning stiffness', 'Night pain', 'Work activities',
]

const EASING = [
  'Resting', 'Heat / warm cloth', 'Cold / ice',
  'Pain medicines', 'Lying down', 'Moving around', 'Certain positions',
]

const PAST_CONDITIONS = [
  'High blood pressure', 'Diabetes (sugar)', 'Sickle cell disease',
  'Arthritis / joint swelling', 'Osteoporosis (weak bones)', 'Cancer',
  'HIV/AIDS', 'Asthma', 'Heart problem', 'Kidney disease',
  'Stroke (in the past)', 'Epilepsy / fits', 'Thyroid problem',
  'None of the above',
]

const RED_FLAGS = [
  { key: 'weightLoss', label: 'Have you lost a lot of weight recently without trying?' },
  { key: 'fever', label: 'Do you have a fever, or does the painful area look red and feel hot?' },
  { key: 'cancerHistory', label: 'Have you ever been told you have cancer of any kind?' },
  { key: 'constantPain', label: 'Is the pain there ALL the time — never fully goes away, even at rest?' },
  { key: 'saddleAnaesthesia', label: 'Any strange numbness or odd feeling in your groin or inner thighs?' },
  { key: 'bladderBowel', label: 'Any difficulty controlling your toilet (bladder or bowel) recently?' },
  { key: 'significantTrauma', label: 'Have you had a big fall, road accident, or serious injury recently?' },
  { key: 'anticoagulants', label: 'Are you taking blood-thinning tablets or long-term steroid tablets?' },
]

const YELLOW_FLAG_QUESTIONS = [
  {
    key: 'painCatastrophizing',
    text: 'My pain is terrible and I worry it will never get better'
  },
  {
    key: 'fearAvoidance',
    text: 'I am afraid that moving or exercising will make my pain much worse'
  },
  {
    key: 'activityAvoidance',
    text: 'My problem has made me avoid things I used to enjoy'
  },
  {
    key: 'mood',
    text: 'In the last 2 weeks I have felt worried, anxious or low in my spirit'
  },
  {
    key: 'functionalImpact',
    text: 'My problem has made it very hard to do my work or daily tasks'
  },
]

const SECTIONS = [
  'Your measurements',
  'Main problem',
  'Pain & symptoms',
  'Your history',
  'Red flag screen',
  'Your life & goals',
]

// ─── SECTION HEADER ─────────────────────────────────────────
function SectionHeader({ title, icon }: { title: string; icon: any }) {
  return (
    <View style={sh.wrap}>
      {icon}
      <Text style={sh.title}>{title}</Text>
    </View>
  )
}
const sh = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.xl },
  icon: { fontSize: 22 },
  title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
})

// ─── NRS PAIN SCALE ─────────────────────────────────────────
function NrsScale({
  value, onChange, label,
}: { value?: number; onChange: (n: number) => void; label: string }) {
  const getColor = (n: number) =>
    n <= 3 ? Colors.p500 : n <= 6 ? Colors.warning : Colors.danger

  return (
    <View style={nrs.wrap}>
      <Text style={nrs.label}>{label}</Text>
      <Text style={nrs.hint}>0 = no pain at all · 10 = worst pain imaginable</Text>
      <View style={nrs.row}>
        {Array.from({ length: 11 }, (_, i) => (
          <TouchableOpacity
            key={i}
            style={[
              nrs.btn,
              value === i && { backgroundColor: getColor(i), borderColor: getColor(i) },
            ]}
            onPress={() => onChange(i)}
            activeOpacity={0.8}
          >
            <Text style={[
              nrs.btnText,
              value === i && { color: Colors.white },
            ]}>
              {i}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
      <View style={nrs.scale}>
        <Text style={nrs.scaleL}>None</Text>
        <Text style={nrs.scaleM}>Moderate</Text>
        <Text style={nrs.scaleR}>Worst</Text>
      </View>
    </View>
  )
}
const nrs = StyleSheet.create({
  wrap: { marginBottom: Spacing.md },
  label: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: Spacing.xs },
  hint: { fontSize: FontSize.xs, color: Colors.n400, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', gap: 4, flexWrap: 'wrap' },
  btn: {
    width: 34, height: 34,
    borderRadius: Radius.sm,
    borderWidth: 1.5,
    borderColor: Colors.n200,
    backgroundColor: Colors.n50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.n600 },
  scale: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.xs },
  scaleL: { fontSize: FontSize.xs, color: Colors.p500 },
  scaleM: { fontSize: FontSize.xs, color: Colors.warning },
  scaleR: { fontSize: FontSize.xs, color: Colors.danger },
})

// ─── CHIP SELECTOR ──────────────────────────────────────────
function ChipGroup({
  label, options, selected, onToggle, hint,
}: {
  label?: string
  options: string[]
  selected: string[]
  onToggle: (v: string) => void
  hint?: string
}) {
  return (
    <View style={cg.wrap}>
      {label && <Text style={cg.label}>{label}</Text>}
      {hint && <Text style={cg.hint}>{hint}</Text>}
      <View style={cg.row}>
        {options.map(opt => {
          const on = selected.includes(opt)
          return (
            <TouchableOpacity
              key={opt}
              style={[cg.chip, on && cg.chipOn]}
              onPress={() => onToggle(opt)}
              activeOpacity={0.8}
            >
              <Text style={[cg.chipText, on && cg.chipTextOn]}>{opt}</Text>
            </TouchableOpacity>
          )
        })}
      </View>
    </View>
  )
}
const cg = StyleSheet.create({
  wrap: { marginBottom: Spacing.md },
  label: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: Spacing.xs },
  hint: { fontSize: FontSize.xs, color: Colors.n400, marginBottom: Spacing.sm },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.n200,
    backgroundColor: Colors.n50,
  },
  chipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
  chipText: { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
  chipTextOn: { color: Colors.white },
})

// ─── RED FLAG QUESTION ──────────────────────────────────────
function RedFlagQuestion({
  question, value, onChange,
}: { question: string; value?: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={rf.wrap}>
      <Text style={rf.question}>{question}</Text>
      <View style={rf.btns}>
        {[
          { label: 'No', val: false },
          { label: 'Yes', val: true },
        ].map(opt => (
          <TouchableOpacity
            key={opt.label}
            style={[
              rf.btn,
              value === opt.val && (opt.val ? rf.btnYes : rf.btnNo),
            ]}
            onPress={() => onChange(opt.val)}
          >
            <Text style={[
              rf.btnText,
              value === opt.val && { color: Colors.white },
            ]}>
              {opt.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  )
}
const rf = StyleSheet.create({
  wrap: { marginBottom: Spacing.xl },
  question: { fontSize: FontSize.base, color: Colors.n800, lineHeight: 22, marginBottom: Spacing.sm },
  btns: { flexDirection: 'row', gap: Spacing.md },
  btn: {
    flex: 1,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.n200,
    alignItems: 'center',
    backgroundColor: Colors.n50,
  },
  btnNo: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
  btnYes: { backgroundColor: Colors.danger, borderColor: Colors.danger },
  btnText: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n600 },
})

// ─── MAIN SCREEN ─────────────────────────────────────────────
export default function SubjectiveAssessment() {
  const { appointmentId } = useLocalSearchParams<{ appointmentId?: string }>()
  const scrollRef = useRef<ScrollView>(null)

  const [currentSection, setCurrentSection] = useState(0)
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)

  // Multi-select state
  const [bodyRegions, setBodyRegions] = useState<string[]>([])
  const [symptomCharacter, setSymptomCharacter] = useState<string[]>([])
  const [aggravatingFactors, setAggravatingFactors] = useState<string[]>([])
  const [easingFactors, setEasingFactors] = useState<string[]>([])
  const [pastConditions, setPastConditions] = useState<string[]>([])

  // NRS scores
  const [nrsNow, setNrsNow] = useState<number | undefined>()
  const [nrsWorst, setNrsWorst] = useState<number | undefined>()
  const [nrsBest, setNrsBest] = useState<number | undefined>()


  // Red flags
  const [redFlags, setRedFlags] = useState<Record<string, boolean>>({})

  const updateRedFlag = (key: string, val: boolean) => {
    setRedFlags(prev => ({ ...prev, [key]: val }))
  }

  const anyRedFlag = Object.values(redFlags).some(v => v === true)

  // Yellow flags — Likert scale 1-5 per question
  const [yellowFlags, setYellowFlags] = useState<Record<string, number>>({})

  const updateYellowFlag = (key: string, score: number) => {
    setYellowFlags(prev => ({ ...prev, [key]: score }))
  }

  // Calculate overall yellow flag score (low/medium/high) for clinician
  const yellowFlagScore = (() => {
    const values = Object.values(yellowFlags)
    if (values.length === 0) return undefined
    const total = values.reduce((sum, v) => sum + v, 0)
    const max = values.length * 5
    const pct = total / max
    if (pct >= 0.7) return 'high'
    if (pct >= 0.45) return 'medium'
    return 'low'
  })()

  const { control, handleSubmit, getValues, formState: { errors } } = useForm({
    defaultValues: {
      heightDescription: '',   // ← ADD
      weightDescription: '',
      chiefComplaint: '',
      onsetDescription: '',
      durationDescription: '',
      previousEpisodesDetail: '',
      previousTreatmentDetail: '',
      activitiesCannotDo: '',
      activitiesDifficult: '',
      pastSurgicalHistory: '',
      currentMedications: '',
      allergies: '',
      occupation: '',
      workImpact: '',
      livingWith: '',
      communityParticipation: '',
      homeEnvironment: '',
      patientGoals: '',
      onsetType: '',
      durationCategory: '',
      diurnalPattern: '',
      previousEpisodes: '',
      previousTreatment: '',
    },
  })

  // Save draft silently
  const saveDraft = async () => {
    setSaving(true)
    try {
      const vals = getValues()
      await api.post('/subjective', {
        appointmentId,
        chiefComplaint: vals.chiefComplaint,
        bodyRegions,
        symptomCharacter,
        aggravatingFactors,
        easingFactors,
        nrsNow, nrsWorst, nrsBest,
        redFlagResponses: { ...redFlags, anyFlagged: anyRedFlag },
        yellowFlagResponses: yellowFlags,        // ← ADD
        yellowFlagScore,
        onsetType: vals.onsetType,
        onsetDescription: vals.onsetDescription,
        durationCategory: vals.durationCategory,
        activitiesCannotDo: vals.activitiesCannotDo,
        activitiesDifficult: vals.activitiesDifficult,
        pastMedicalHistory: { conditions: pastConditions },
        pastSurgicalHistory: { operations: [{ notes: vals.pastSurgicalHistory }] },
        pastDrugHistory: { medications: [{ notes: vals.currentMedications }], allergies: [vals.allergies] },
        patientGoals: vals.patientGoals,
        occupation: vals.occupation,
        status: 'DRAFT',
        syncStatus: 'SYNCED',
      })
    } catch { } finally {
      setSaving(false)
    }
  }

  // Submit for physio validation
  // Parse a free-text height string into centimeters
  // Handles: "170 cm", "1.70 m", "5'7\"", "5 feet 7 inches", "5ft 7in", etc.
  function parseHeightToCm(text: string): number | undefined {
    if (!text) return undefined
    const trimmed = text.trim().toLowerCase()

    // Plain cm: "170", "170cm", "170 cm"
    const cmMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*cm?$/i)
    if (cmMatch) {
      const cm = parseFloat(cmMatch[1])
      if (cm > 50 && cm < 250) return cm
    }

    // Meters: "1.70 m", "1.7m"
    const mMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*m$/i)
    if (mMatch) {
      const m = parseFloat(mMatch[1])
      if (m > 0.5 && m < 2.5) return Math.round(m * 100)
    }

    // Feet & inches: "5'7\"", "5 feet 7 inches", "5ft 7in", "5'7"
    const ftInMatch = trimmed.match(
      /(\d+)\s*(?:'|ft|feet|foot)\s*(\d+)?\s*(?:"|in|inch|inches)?/i
    )
    if (ftInMatch) {
      const ft = parseInt(ftInMatch[1])
      const inches = ftInMatch[2] ? parseInt(ftInMatch[2]) : 0
      if (ft >= 2 && ft <= 8) {
        return Math.round((ft * 30.48) + (inches * 2.54))
      }
    }

    return undefined
  }

  // Parse a free-text weight string into kilograms
  // Handles: "74 kg", "163 lbs", "163 pounds", etc.
  function parseWeightToKg(text: string): number | undefined {
    if (!text) return undefined
    const trimmed = text.trim().toLowerCase()

    // Kg: "74", "74kg", "74 kg", "74.5 kg"
    const kgMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*kg?$/i)
    if (kgMatch) {
      const kg = parseFloat(kgMatch[1])
      if (kg > 20 && kg < 300) return kg
    }

    // Pounds: "163 lbs", "163 pounds", "163lb"
    const lbMatch = trimmed.match(/^(\d+(?:\.\d+)?)\s*(?:lb|lbs|pound|pounds)$/i)
    if (lbMatch) {
      const lb = parseFloat(lbMatch[1])
      if (lb > 40 && lb < 600) return Math.round(lb * 0.453592 * 10) / 10
    }

    return undefined
  }
  const onSubmit = async () => {
    setLoading(true)
    try {
      const vals = getValues()
      const heightCm = parseHeightToCm(vals.heightDescription ?? '')
      const weightKg = parseWeightToKg(vals.weightDescription ?? '')
      await api.post('/subjective', {
        appointmentId,
        heightCm,                          // ← ADD
        weightKg,
        chiefComplaint: vals.chiefComplaint,
        bodyRegions,
        symptomCharacter,
        aggravatingFactors,
        easingFactors,
        nrsNow, nrsWorst, nrsBest,
        redFlagResponses: { ...redFlags, anyFlagged: anyRedFlag },
        yellowFlagResponses: yellowFlags,        // ← ADD
        yellowFlagScore,
        onsetType: vals.onsetType,
        onsetDescription: vals.onsetDescription,
        durationCategory: vals.durationCategory,
        durationDescription: vals.durationDescription,
        previousEpisodes: vals.previousEpisodes === 'yes',
        previousEpisodesDetail: vals.previousEpisodesDetail,
        previousTreatment: vals.previousTreatment === 'yes',
        previousTreatmentDetail: vals.previousTreatmentDetail,
        activitiesCannotDo: vals.activitiesCannotDo,
        activitiesDifficult: vals.activitiesDifficult,
        pastMedicalHistory: { conditions: pastConditions },
        pastSurgicalHistory: { operations: [{ notes: vals.pastSurgicalHistory }] },
        pastDrugHistory: { medications: [{ notes: vals.currentMedications }], allergies: [vals.allergies] },
        patientGoals: vals.patientGoals,
        occupation: vals.occupation,
        workImpact: vals.workImpact,
        livingWith: vals.livingWith,
        communityParticipation: vals.communityParticipation,
        homeEnvironmentChallenges: vals.homeEnvironment,
        status: 'PENDING_VALIDATION',
        syncStatus: 'SYNCED',
      })

      Alert.alert(
        'Form submitted',
        'Your pre-assessment has been sent to your physiotherapist for review. They will discuss this with you at your appointment.',
        [{ text: 'Done', onPress: () => router.replace('/(patient)') }]
      )
    } catch (err: any) {
      Alert.alert('Could not submit', err?.response?.data?.message || 'Please try again')
    } finally {
      setLoading(false)
    }
  }

  const goNext = async () => {
    await saveDraft()
    if (currentSection < SECTIONS.length - 1) {
      setCurrentSection(s => s + 1)
      scrollRef.current?.scrollTo({ y: 0, animated: true })
    }
  }

  const goBack = () => {
    if (currentSection > 0) {
      setCurrentSection(s => s - 1)
      scrollRef.current?.scrollTo({ y: 0, animated: true })
    } else {
      router.back()
    }
  }

  return (
    <SafeAreaView style={styles.safe}>

      {/* Fixed header */}
      <View style={styles.header}>
        <View style={styles.headerTop}>
          <TouchableOpacity onPress={goBack} style={styles.backBtn}>
            <Text style={styles.backText}>← Back</Text>
          </TouchableOpacity>
          <View style={styles.headerCenter}>
            <Text style={styles.headerTitle}>Pre-Assessment Form</Text>
            <Text style={styles.headerSub}>{currentSection + 1} of {SECTIONS.length}</Text>
          </View>
          {saving
            ? <Text style={styles.savingText}>Saving…</Text>
            : <TouchableOpacity onPress={saveDraft}><Text style={styles.saveBtn}>Save</Text></TouchableOpacity>
          }
        </View>

        {/* Progress bar */}
        <View style={styles.progressTrack}>
          <View style={[
            styles.progressFill,
            { width: `${((currentSection + 1) / SECTIONS.length) * 100}%` },
          ]} />
        </View>

        {/* Section pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.sectionPills}
        >
          {SECTIONS.map((s, i) => (
            <View
              key={i}
              style={[
                styles.pill,
                i === currentSection && styles.pillActive,
                i < currentSection && styles.pillDone,
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                {i < currentSection && <Check size={14} color={Colors.p600} style={{ marginRight: 4 }} />}
                <Text style={[
                  styles.pillText,
                  i === currentSection && styles.pillTextActive,
                  i < currentSection && styles.pillTextDone,
                ]}>
                  {s}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollRef}
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          {/* ── SECTION 0: Measurements ── */}
          {currentSection === 0 && (
            <View style={styles.section}>
              <SectionHeader icon={<Ruler size={22} color={Colors.n900} strokeWidth={1.5} />} title="Your measurements" />
              <Card style={styles.infoCard}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }}>
                  <MessageSquare size={16} color={Colors.n600} strokeWidth={1.5} style={{ marginTop: 2 }} />
                  <Text style={[styles.infoText, { flex: 1 }]}>
                    Answer in whatever way is easiest for you — you can type, use
                    voice input, or ask someone to help you fill this in.
                  </Text>
                </View>
              </Card>
              <Controller
                control={control}
                name="heightDescription"        // ← FIXED
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Height"
                    placeholder="e.g. 5 feet 7 inches, or 170 cm"
                    value={value}
                    onChangeText={onChange}
                    hint="Type your height in any format you know it"
                  />
                )}
              />
              <Controller
                control={control}
                name="weightDescription"        // ← FIXED
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Weight"
                    placeholder="e.g. 74 kg, or 163 pounds"
                    value={value}
                    onChangeText={onChange}
                    hint="This helps your physio calculate important health measurements"
                  />
                )}
              />
              <Card style={styles.ndpaNote}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }}>
                  <Lock size={16} color={Colors.n600} strokeWidth={1.5} style={{ marginTop: 2 }} />
                  <Text style={[styles.ndpaText, { flex: 1 }]}>
                    Your measurements are only visible to your physiotherapist.
                    They are stored securely and never shared with third parties.
                  </Text>
                </View>
              </Card>
            </View>
          )}

          {/* ── SECTION 1: Main Problem ── */}
          {currentSection === 1 && (
            <View style={styles.section}>
              <SectionHeader icon={<MessageSquare size={22} color={Colors.n900} strokeWidth={1.5} />} title="Tell us about your main problem" />

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>
                  What is the main problem that brought you here today?
                </Text>
                <Text style={styles.fieldHint}>
                  Use your own words — Nigerian Pidgin is fine too
                </Text>
                <Controller
                  control={control}
                  name="chiefComplaint"
                  render={({ field: { onChange, value } }) => (
                    <Input
                      placeholder={`e.g. "My waist dey pain me well well since I carry generator last month. E dey shift go down my right leg."`}
                      value={value}
                      onChangeText={onChange}
                      multiline
                      style={{ minHeight: 120 }}
                    />
                  )}
                />
              </View>

              <ChipGroup
                label="Where is the problem on your body?"
                hint="Tap all the areas that are affected"
                options={BODY_REGIONS}
                selected={bodyRegions}
                onToggle={r => setBodyRegions(prev =>
                  prev.includes(r) ? prev.filter(x => x !== r) : [...prev, r]
                )}
              />

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>How did it start?</Text>
                <View style={styles.optRow}>
                  {[
                    { val: 'sudden', label: 'Suddenly\n(injury / accident)' },
                    { val: 'gradual', label: 'Slowly\n(built up over time)' },
                    { val: 'unknown', label: 'Not sure\nhow it started' },
                  ].map(opt => (
                    <Controller
                      key={opt.val}
                      control={control}
                      name="onsetType"
                      render={({ field: { onChange, value } }) => (
                        <TouchableOpacity
                          style={[styles.optCard, value === opt.val && styles.optCardOn]}
                          onPress={() => onChange(opt.val)}
                        >
                          <Text style={[styles.optText, value === opt.val && styles.optTextOn]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      )}
                    />
                  ))}
                </View>
              </View>

              <Controller
                control={control}
                name="onsetDescription"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Describe how it started"
                    placeholder="What were you doing when it started? Was there a fall, twist, or accident? Or did it come on slowly?"
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 90 }}
                  />
                )}
              />

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>How long have you had this?</Text>
                <View style={styles.durationRow}>
                  {[
                    { val: 'acute', label: 'Less than 6 weeks' },
                    { val: 'subacute', label: '6 weeks to 3 months' },
                    { val: 'chronic', label: 'More than 3 months' },
                    { val: 'years', label: 'More than a year' },
                  ].map(opt => (
                    <Controller
                      key={opt.val}
                      control={control}
                      name="durationCategory"
                      render={({ field: { onChange, value } }) => (
                        <TouchableOpacity
                          style={[styles.durationChip, value === opt.val && styles.durationChipOn]}
                          onPress={() => onChange(opt.val)}
                        >
                          <Text style={[styles.durationText, value === opt.val && styles.durationTextOn]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      )}
                    />
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* ── SECTION 2: Pain & Symptoms ── */}
          {currentSection === 2 && (
            <View style={styles.section}>
              <SectionHeader icon={<Thermometer size={22} color={Colors.n900} strokeWidth={1.5} />} title="Your pain and symptoms" />

              <NrsScale
                label="Right now — how bad is your pain?"
                value={nrsNow}
                onChange={setNrsNow}
              />
              <NrsScale
                label="At its WORST — how bad does it get?"
                value={nrsWorst}
                onChange={setNrsWorst}
              />
              <NrsScale
                label="At its BEST — how mild does it get?"
                value={nrsBest}
                onChange={setNrsBest}
              />

              <ChipGroup
                label="How does it feel? Tap all that apply"
                options={SYMPTOM_CHARACTER}
                selected={symptomCharacter}
                onToggle={v => setSymptomCharacter(prev =>
                  prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]
                )}
              />

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>When is it worst?</Text>
                <View style={styles.durationRow}>
                  {[
                    { val: 'morning', label: 'Morning' },
                    { val: 'daytime', label: 'Daytime' },
                    { val: 'evening', label: 'Evening' },
                    { val: 'night', label: 'Night' },
                    { val: 'no_pattern', label: 'No pattern' },
                  ].map(opt => (
                    <Controller
                      key={opt.val}
                      control={control}
                      name="diurnalPattern"
                      render={({ field: { onChange, value } }) => (
                        <TouchableOpacity
                          style={[styles.durationChip, value === opt.val && styles.durationChipOn]}
                          onPress={() => onChange(opt.val)}
                        >
                          <Text style={[styles.durationText, value === opt.val && styles.durationTextOn]}>
                            {opt.label}
                          </Text>
                        </TouchableOpacity>
                      )}
                    />
                  ))}
                </View>
              </View>

              <ChipGroup
                label="What makes it WORSE? Tap all that apply"
                options={AGGRAVATING}
                selected={aggravatingFactors}
                onToggle={v => setAggravatingFactors(prev =>
                  prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]
                )}
              />

              <ChipGroup
                label="What makes it BETTER? Tap all that apply"
                options={EASING}
                selected={easingFactors}
                onToggle={v => setEasingFactors(prev =>
                  prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]
                )}
              />

              <Controller
                control={control}
                name="activitiesCannotDo"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Activities you can NO LONGER do because of this"
                    placeholder="e.g. walking to market, praying, playing with my children, going to work, farming..."
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 80 }}
                  />
                )}
              />

              <Controller
                control={control}
                name="activitiesDifficult"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Activities that are difficult but still possible"
                    placeholder="What can you still do but with difficulty or pain?"
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 80 }}
                  />
                )}
              />
            </View>
          )}

          {/* ── SECTION 3: Past History ── */}
          {currentSection === 3 && (
            <View style={styles.section}>
              <SectionHeader icon={<ClipboardList size={22} color={Colors.n900} strokeWidth={1.5} />} title="Your health history" />

              <ChipGroup
                label="Do you have any of these health conditions? Tap all that apply"
                options={PAST_CONDITIONS}
                selected={pastConditions}
                onToggle={v => setPastConditions(prev =>
                  prev.includes(v) ? prev.filter(x => x !== v) : [...prev, v]
                )}
              />

              <Controller
                control={control}
                name="pastSurgicalHistory"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Have you ever had an operation or surgery?"
                    placeholder="If yes: what was it? Which part of the body? When? Any complications after?"
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 80 }}
                    hint="Type 'No' if you have never had surgery"
                  />
                )}
              />

              <Controller
                control={control}
                name="currentMedications"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Current medicines, tablets, injections or herbal treatments"
                    placeholder="List each one: name · how much · how often. Include agbo, vitamin tablets, and any injections."
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 80 }}
                    hint="Type 'None' if you are not taking any medicines"
                  />
                )}
              />

              <Controller
                control={control}
                name="allergies"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Allergies to any medicine or substance"
                    placeholder="If yes: which ones? What happens when you take them?"
                    value={value}
                    onChangeText={onChange}
                    hint="Type 'None known' if you have no known allergies"
                  />
                )}
              />

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Have you had this problem before?</Text>
                <View style={styles.yesNoRow}>
                  {['No — first time', 'Yes — once before', 'Yes — happens regularly'].map(opt => (
                    <Controller
                      key={opt}
                      control={control}
                      name="previousEpisodes"
                      render={({ field: { onChange, value } }) => (
                        <TouchableOpacity
                          style={[styles.yesNoBtn, value === opt && styles.yesNoBtnOn]}
                          onPress={() => onChange(opt)}
                        >
                          <Text style={[styles.yesNoBtnText, value === opt && styles.yesNoBtnTextOn]}>
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      )}
                    />
                  ))}
                </View>
              </View>

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Have you seen anyone about this before?</Text>
                <View style={styles.yesNoRow}>
                  {['No — first time seeking help', 'Yes — a doctor / GP', 'Yes — a physiotherapist', 'Yes — a traditional healer / herbalist', 'Yes — a bone specialist (orthopaedic)'].map(opt => (
                    <Controller
                      key={opt}
                      control={control}
                      name="previousTreatment"
                      render={({ field: { onChange, value } }) => (
                        <TouchableOpacity
                          style={[styles.yesNoBtn, value === opt && styles.yesNoBtnOn]}
                          onPress={() => onChange(opt)}
                        >
                          <Text style={[styles.yesNoBtnText, value === opt && styles.yesNoBtnTextOn]}>
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      )}
                    />
                  ))}
                </View>
              </View>
            </View>
          )}

          {/* ── SECTION 4: Red Flag Screen ── */}
          {currentSection === 4 && (
            <View style={styles.section}>
              <SectionHeader icon={<Shield size={22} color={Colors.n900} strokeWidth={1.5} />} title="Safety screening" />

              <Card style={styles.rfInfo}>
                <Text style={styles.rfInfoTitle}>Why are we asking these questions?</Text>
                <Text style={styles.rfInfoText}>
                  These questions help your physiotherapist make sure you receive
                  the right care. If any of these apply to you, they need to know
                  immediately. There is no wrong answer — just answer honestly.
                </Text>
              </Card>

              {anyRedFlag && (
                <View style={[styles.rfAlert, { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }]}>
                  <AlertTriangle size={20} color={Colors.danger} strokeWidth={1.5} style={{ marginTop: 2 }} />
                  <Text style={[styles.rfAlertText, { flex: 1 }]}>
                    One or more of your answers requires immediate attention.
                    Your physiotherapist will be notified and will contact you as soon as possible.
                  </Text>
                </View>
              )}

              {RED_FLAGS.map(flag => (
                <RedFlagQuestion
                  key={flag.key}
                  question={flag.label}
                  value={redFlags[flag.key]}
                  onChange={val => updateRedFlag(flag.key, val)}
                />
              ))}

              {/* Yellow flags */}
              <View style={styles.yellowSection}>
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: Spacing.sm, gap: 4 }}>
                  <AlertTriangle size={20} color={Colors.warning} strokeWidth={1.5} />
                  <Text style={[styles.yellowTitle, { marginBottom: 0 }]}>How are you feeling about your problem?</Text>
                </View>
                <Text style={styles.yellowSub}>
                  There are no right or wrong answers. This helps us understand
                  how your problem is affecting you emotionally.
                </Text>
                {YELLOW_FLAG_QUESTIONS.map(({ key, text }) => {
                  const selectedScore = yellowFlags[key]
                  return (
                    <View key={key} style={styles.yellowQ}>
                      <Text style={styles.yellowQText}>{text}</Text>
                      <View style={styles.scaleRow}>
                        {['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree']
                          .map((opt, j) => {
                            const score = j + 1
                            const isSelected = selectedScore === score
                            return (
                              <TouchableOpacity
                                key={j}
                                style={styles.scaleBtn}
                                onPress={() => updateYellowFlag(key, score)}
                                accessibilityLabel={`${text} — ${opt}`}
                              >
                                <View style={[
                                  styles.scaleCircle,
                                  isSelected && styles.scaleCircleSelected,
                                ]} />
                                <Text style={[
                                  styles.scaleOptText,
                                  isSelected && styles.scaleOptTextSelected,
                                ]}>
                                  {score}
                                </Text>
                              </TouchableOpacity>
                            )
                          })}
                      </View>
                      {/* Optional: show selected label for clarity */}
                      {selectedScore && (
                        <Text style={styles.scaleSelectedLabel}>
                          {['Strongly disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly agree'][selectedScore - 1]}
                        </Text>
                      )}
                    </View>
                  )
                })}
              </View>
            </View>
          )}

          {/* ── SECTION 5: Life & Goals ── */}
          {currentSection === 5 && (
            <View style={styles.section}>
              <SectionHeader icon={<Target size={22} color={Colors.n900} strokeWidth={1.5} />} title="Your life and your goals" />

              <Controller
                control={control}
                name="occupation"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="What is your main job or daily activity?"
                    placeholder="e.g. Trader, civil servant, driver, student, housewife, farmer, mechanic..."
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />

              <Controller
                control={control}
                name="workImpact"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Has this problem affected your work or income?"
                    placeholder="e.g. I am still working but with difficulty / I have been off work / my problem happened at work..."
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 70 }}
                  />
                )}
              />

              <View style={styles.field}>
                <Text style={styles.fieldLabel}>Who do you live with?</Text>
                <View style={styles.durationRow}>
                  {['My husband or wife', 'My children', 'Extended family', 'I live alone', 'With housemates'].map(opt => (
                    <Controller
                      key={opt}
                      control={control}
                      name="livingWith"
                      render={({ field: { onChange, value } }) => (
                        <TouchableOpacity
                          style={[styles.durationChip, value === opt && styles.durationChipOn]}
                          onPress={() => onChange(opt)}
                        >
                          <Text style={[styles.durationText, value === opt && styles.durationTextOn]}>
                            {opt}
                          </Text>
                        </TouchableOpacity>
                      )}
                    />
                  ))}
                </View>
              </View>

              <Controller
                control={control}
                name="communityParticipation"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Are you able to attend church, mosque or community activities?"
                    placeholder="e.g. Yes but with difficulty / No I cannot go / I now miss most events..."
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 60 }}
                  />
                )}
              />

              <Controller
                control={control}
                name="homeEnvironment"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Any home environment challenges we should know about?"
                    placeholder="e.g. Many stairs at home / sleep on the floor / very soft bed / long distance to clinic / standing all day at work..."
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 70 }}
                  />
                )}
              />

              <Controller
                control={control}
                name="patientGoals"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="What do you most want to be able to do again after treatment? *"
                    placeholder="e.g. Walking to market without pain / Going back to work / Playing football with my children / Praying without difficulty / Farming again..."
                    value={value}
                    onChangeText={onChange}
                    multiline
                    style={{ minHeight: 100 }}
                    hint="This is the most important question — your physiotherapist uses this to set your treatment goals"
                  />
                )}
              />

              {/* Final submission card */}
              <Card style={styles.submitCard} elevated>
                <Text style={styles.submitTitle}>Ready to submit?</Text>
                <Text style={styles.submitBody}>
                  Your answers will be sent to your physiotherapist who will review them
                  before your appointment. You can still edit them up to 24 hours after submitting.
                </Text>
                {anyRedFlag && (
                  <View style={[styles.submitRedFlag, { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }]}>
                    <AlertTriangle size={20} color={Colors.danger} strokeWidth={1.5} style={{ marginTop: 2 }} />
                    <Text style={[styles.submitRedFlagText, { flex: 1 }]}>
                      You have flagged urgent safety concerns. Your physiotherapist
                      will be notified immediately.
                    </Text>
                  </View>
                )}
                <Button
                  label="Submit pre-assessment →"
                  onPress={onSubmit}
                  loading={loading}
                  size="lg"
                  style={{ marginTop: Spacing.md }}
                />
                <Button
                  label="Save as draft — finish later"
                  onPress={async () => {
                    await saveDraft()
                    Alert.alert('Draft saved', 'Your progress has been saved. You can come back and finish this later.')
                  }}
                  variant="ghost"
                  style={{ marginTop: Spacing.sm }}
                />
              </Card>
            </View>
          )}

          {/* Navigation — all sections except last */}
          {currentSection < SECTIONS.length - 1 && (
            <View style={styles.navRow}>
              <Button
                label="← Back"
                onPress={goBack}
                variant="ghost"
                style={{ flex: 1 }}
              />
              <Button
                label={`Next: ${SECTIONS[currentSection + 1]} →`}
                onPress={goNext}
                style={{ flex: 2 }}
              />
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },

  // Header
  header: {
    backgroundColor: Colors.n900,
    paddingHorizontal: Spacing.xxl,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  backBtn: { paddingRight: Spacing.md },
  backText: { color: Colors.p400, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },
  headerCenter: { flex: 1, alignItems: 'center' },
  headerTitle: { color: Colors.white, fontSize: FontSize.base, fontWeight: FontWeight.bold },
  headerSub: { color: Colors.n400, fontSize: FontSize.xs, marginTop: 2 },
  savingText: { color: Colors.n400, fontSize: FontSize.xs },
  saveBtn: { color: Colors.p400, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },

  progressTrack: {
    height: 4,
    backgroundColor: Colors.n700,
    borderRadius: Radius.full,
    marginBottom: Spacing.md,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: Colors.p500,
    borderRadius: Radius.full,
  },

  sectionPills: { marginBottom: Spacing.sm },
  pill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.n800,
    marginRight: Spacing.sm,
  },
  pillActive: { backgroundColor: Colors.p500 },
  pillDone: { backgroundColor: Colors.p800 },
  pillText: { fontSize: FontSize.xs, color: Colors.n500, fontWeight: FontWeight.medium },
  pillTextActive: { color: Colors.white, fontWeight: FontWeight.bold },
  pillTextDone: { color: Colors.p300 },

  // Content
  scroll: { flexGrow: 1, paddingBottom: 40 },
  section: { padding: Spacing.xxl },

  field: { marginBottom: Spacing.xl },
  fieldLabel: { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: Spacing.xs },
  fieldHint: { fontSize: FontSize.xs, color: Colors.n400, marginBottom: Spacing.sm },

  // Option cards (onset type)
  optRow: { flexDirection: 'row', gap: Spacing.sm },
  optCard: {
    flex: 1,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    borderColor: Colors.n200,
    backgroundColor: Colors.n50,
    alignItems: 'center',
  },
  optCardOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
  optText: { fontSize: FontSize.xs, color: Colors.n600, textAlign: 'center', fontWeight: FontWeight.medium, lineHeight: 18 },
  optTextOn: { color: Colors.p800, fontWeight: FontWeight.semibold },

  // Duration chips
  durationRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  durationChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.full,
    borderWidth: 1.5,
    borderColor: Colors.n200,
    backgroundColor: Colors.n50,
  },
  durationChipOn: { backgroundColor: Colors.p500, borderColor: Colors.p500 },
  durationText: { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
  durationTextOn: { color: Colors.white },

  // Yes/No buttons
  yesNoRow: { gap: Spacing.sm },
  yesNoBtn: {
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    borderColor: Colors.n200,
    backgroundColor: Colors.n50,
  },
  yesNoBtnOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
  yesNoBtnText: { fontSize: FontSize.sm, color: Colors.n600 },
  yesNoBtnTextOn: { color: Colors.p800, fontWeight: FontWeight.semibold },

  // Info / NDPA cards
  infoCard: { backgroundColor: Colors.p50, borderColor: Colors.p200, marginBottom: Spacing.xl },
  infoText: { fontSize: FontSize.sm, color: Colors.p800, lineHeight: 20 },
  ndpaNote: { backgroundColor: Colors.n50, borderColor: Colors.n200 },
  ndpaText: { fontSize: FontSize.xs, color: Colors.n500, lineHeight: 18 },

  // Red flags
  rfInfo: { backgroundColor: Colors.p50, borderColor: Colors.p200, marginBottom: Spacing.xl },
  rfInfoTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.bold, color: Colors.p800, marginBottom: Spacing.xs },
  rfInfoText: { fontSize: FontSize.sm, color: Colors.p700, lineHeight: 20 },
  rfAlert: {
    backgroundColor: Colors.dangerBg,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.danger,
    padding: Spacing.md,
    marginBottom: Spacing.xl,
  },
  rfAlertText: { fontSize: FontSize.sm, color: Colors.danger, lineHeight: 20, fontWeight: FontWeight.semibold },

  // Yellow flags
  yellowSection: {
    marginTop: Spacing.xxl,
    padding: Spacing.xl,
    backgroundColor: Colors.warningBg,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.warning,
  },
  yellowTitle: { fontSize: FontSize.base, fontWeight: FontWeight.bold, color: Colors.n900, marginBottom: Spacing.xs },
  yellowSub: { fontSize: FontSize.sm, color: Colors.n600, lineHeight: 20, marginBottom: Spacing.lg },
  yellowQ: { marginBottom: Spacing.lg },
  yellowQText: { fontSize: FontSize.sm, color: Colors.n800, lineHeight: 20, marginBottom: Spacing.sm },
  scaleRow: { flexDirection: 'row', justifyContent: 'space-between' },
  scaleBtn: { alignItems: 'center', gap: 4 },
  scaleCircle: {
    width: 24, height: 24,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: Colors.n300,
    backgroundColor: Colors.white,
  },
  // ─── ADD THESE ──────────────────────────────────
  scaleCircleSelected: {
    borderColor: Colors.warning,
    backgroundColor: Colors.warning,
  },
  scaleOptTextSelected: {
    color: Colors.warning,
    fontWeight: FontWeight.bold,
  },
  scaleSelectedLabel: {
    fontSize: FontSize.xs,
    color: Colors.warning,
    fontWeight: FontWeight.semibold,
    marginTop: Spacing.xs,
    textAlign: 'center',
  },
  scaleOptText: { fontSize: 10, color: Colors.n500 },

  // Submit card
  submitCard: { padding: Spacing.xxl },
  submitTitle: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900, marginBottom: Spacing.sm },
  submitBody: { fontSize: FontSize.sm, color: Colors.n600, lineHeight: 22 },
  submitRedFlag: {
    backgroundColor: Colors.dangerBg,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.lg,
  },
  submitRedFlagText: { fontSize: FontSize.xs, color: Colors.danger, lineHeight: 18 },

  navRow: { flexDirection: 'row', gap: Spacing.md, paddingHorizontal: Spacing.xxl, paddingBottom: Spacing.xxl },
})
import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, KeyboardAvoidingView,
  Platform, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Smartphone, Lock, Sunrise, Sun, Moon, RefreshCw, Activity, AlertTriangle } from 'lucide-react-native'
import { Button } from '../../../src/components/ui/Button'
import { Input } from '../../../src/components/ui/Input'
import { Card } from '../../../src/components/ui/Card'
import {
  Colors, FontSize, FontWeight,
  Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'

// ─── SCHEMAS ────────────────────────────────────────────────
const BiodataSchema = z.object({
  fullName:         z.string().min(2,  'Full name is required'),
  dateOfBirth:      z.string().optional(),
  sex:              z.enum(['MALE','FEMALE','PREFER_NOT_TO_SAY']).optional(),
  stateOfResidence: z.string().optional(),
  lga:              z.string().optional(),
  stateOfOrigin:    z.string().optional(),
  occupation:       z.string().optional(),
  phoneSms:         z.string().optional(),
  phoneWhatsapp:    z.string().optional(),
  bestTimeOfDay:    z.string().optional(),
  anchorHabit:      z.string().optional(),
  // NEW: separate field for the custom habit text so it doesn't
  // conflict with the anchorHabit radio selection
  anchorHabitCustom: z.string().optional(),
})
type BiodataForm = z.infer<typeof BiodataSchema>

const SEX_OPTIONS  = [
  { value: 'MALE',              label: 'Male'   },
  { value: 'FEMALE',            label: 'Female' },
  { value: 'PREFER_NOT_TO_SAY', label: 'Prefer not to say' },
]

const TIME_OPTIONS = [
  { value: 'morning',   label: 'Morning',   desc: 'I am most active before noon'   },
  { value: 'afternoon', label: 'Afternoon',  desc: 'I prefer afternoons'             },
  { value: 'evening',   label: 'Evening',   desc: 'Evenings work best for me'       },
  { value: 'flexible',  label: 'Flexible',  desc: 'My schedule varies day to day'   },
]

const ANCHOR_HABITS = [
  'After morning prayers',
  'After brushing my teeth',
  'After my morning tea or coffee',
  'After my morning shower',
  'Before eating breakfast',
  'After eating breakfast',
  'During my lunch break',
  'After eating dinner',
  'Before going to sleep',
  'While watching TV in the evening',
  'Other (I will describe below)',
]

const NIGERIAN_STATES = [
  'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue',
  'Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT',
  'Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi',
  'Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo',
  'Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara','The Gambia',
]

// ─── STEP INDICATOR ─────────────────────────────────────────
function StepBar({ current, total }: { current: number; total: number }) {
  return (
    <View style={sb.row}>
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[sb.dot, i <= current && sb.dotOn]}
        />
      ))}
    </View>
  )
}
const sb = StyleSheet.create({
  row: { flexDirection: 'row', gap: 4, marginVertical: Spacing.md },
  dot: { flex: 1, height: 4, backgroundColor: Colors.n800, borderRadius: 2 },
  dotOn: { backgroundColor: Colors.p500 },
})

export default function PatientOnboarding() {
  const [step,    setStep]   = useState(0)
  const [loading, setLoading]= useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const TOTAL = 3

  const { control, handleSubmit, watch, setValue, formState: { errors } } = useForm<BiodataForm>({
    resolver: zodResolver(BiodataSchema),
    // FIX: every field accessed via watch() or setValue() MUST be
    // initialized in defaultValues — otherwise RHF doesn't track
    // changes properly and the UI won't re-render when set.
    // The "unresponsive bestTimeOfDay buttons" bug was caused by
    // this field being missing.
    defaultValues: {
      fullName:          '',
      sex:               undefined,
      dateOfBirth:       '',
      occupation:        '',
      stateOfResidence:  '',
      stateOfOrigin:     '',
      lga:               '',
      phoneSms:          '',
      phoneWhatsapp:     '',
      bestTimeOfDay:     '',
      anchorHabit:       '',
      anchorHabitCustom: '',
    },
  })

  const selectedSex     = watch('sex')
  const selectedTime    = watch('bestTimeOfDay')
  const selectedState   = watch('stateOfResidence')
  const selectedHabit   = watch('anchorHabit')

  const onSubmit = async (data: BiodataForm) => {
    if (step < TOTAL - 1) {
      setStep(s => s + 1)
      return
    }
    setSubmitError(null)
    setLoading(true)
    try {
      // If "Other" was selected, use the custom habit text instead.
      const finalAnchorHabit = data.anchorHabit === 'Other (I will describe below)'
        ? (data.anchorHabitCustom ?? '').trim()
        : data.anchorHabit

      // Build payload: drop the internal anchorHabitCustom field
      const { anchorHabitCustom: _ignored, ...rest } = data
      const payload = { ...rest, anchorHabit: finalAnchorHabit }

      await api.put('/patient/profile', payload)

      // Submit required patient consents
      const consents = [
        'PRIVACY_POLICY',
        'DATA_PROTECTION_NDPA',
        'CLINICAL_DATA_USE',
        'TERMS_OF_SERVICE',
      ]
      await Promise.all(
        consents.map(consentType =>
          api.post('/onboarding/consents', {
            consentType,
            version: '1.0',
            agreed:  true,
          })
        )
      )

      router.replace('/(patient)')
    } catch (err: any) {
      // FIX: Alert.alert silently fails on web. Use inline error
      // state instead so the patient actually sees the issue.
      setSubmitError(
        err?.response?.data?.message
        || 'Could not save. Please check your connection and try again.'
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.md }}>
              <TouchableOpacity onPress={() => router.back()}>
                <Text style={{ color: Colors.p500, fontSize: FontSize.base, fontWeight: '600' }}>← Back</Text>
              </TouchableOpacity>
              <View style={styles.logoMark}>
                <Text style={styles.logoLetter}>P</Text>
              </View>
            </View>
            <Text style={styles.stepLabel}>Step {step + 1} of {TOTAL}</Text>
          </View>
          <StepBar current={step} total={TOTAL} />
          <Text style={styles.headerTitle}>
            {step === 0 && 'Tell us about yourself'}
            {step === 1 && 'Your contact details'}
            {step === 2 && 'Personalise your exercises'}
          </Text>
          <Text style={styles.headerSub}>
            {step === 0 && 'This helps your physiotherapist prepare for your first session'}
            {step === 1 && 'How your physiotherapist can reach you with reminders'}
            {step === 2 && 'We use this to send your exercises at the best time for you'}
          </Text>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >

          {/* ── STEP 0: Basic biodata ── */}
          {step === 0 && (
            <View style={styles.stepContent}>
              <Controller
                control={control}
                name="fullName"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Full Name *"
                    placeholder="Your full name"
                    value={value}
                    onChangeText={onChange}
                    error={errors.fullName?.message}
                    autoCapitalize="words"
                  />
                )}
              />

              {/* Sex */}
              <Text style={styles.fieldLabel}>Sex</Text>
              <View style={styles.sexRow}>
                {SEX_OPTIONS.map(opt => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.sexBtn,
                      selectedSex === opt.value && styles.sexBtnOn,
                    ]}
                    onPress={() => setValue('sex', opt.value as any, { shouldDirty: true })}
                  >
                    <Text style={[
                      styles.sexBtnText,
                      selectedSex === opt.value && styles.sexBtnTextOn,
                    ]}>
                      {opt.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Controller
                control={control}
                name="dateOfBirth"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Date of Birth"
                    placeholder="DD/MM/YYYY"
                    value={value}
                    onChangeText={onChange}
                    keyboardType="numeric"
                    hint="Optional — used for age-specific clinical benchmarks"
                  />
                )}
              />

              <Controller
                control={control}
                name="occupation"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Occupation"
                    placeholder="e.g. Trader, civil servant, student, driver"
                    value={value}
                    onChangeText={onChange}
                    hint="Helps your physio understand the demands on your body"
                  />
                )}
              />

              {/* State of Residence */}
              <Text style={styles.fieldLabel}>State you live in</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.chipScroll}
              >
                {NIGERIAN_STATES.map(state => (
                  <TouchableOpacity
                    key={state}
                    style={[
                      styles.chip,
                      selectedState === state && styles.chipOn,
                    ]}
                    onPress={() => setValue('stateOfResidence', state, { shouldDirty: true })}
                  >
                    <Text style={[
                      styles.chipText,
                      selectedState === state && styles.chipTextOn,
                    ]}>
                      {state}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              <Controller
                control={control}
                name="lga"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Local Government Area (LGA)"
                    placeholder="e.g. Ikeja, Eti-Osa, Ibadan North"
                    value={value}
                    onChangeText={onChange}
                  />
                )}
              />

              <Button
                label="Next →"
                onPress={() => setStep(1)}
                style={styles.nextBtn}
              />
            </View>
          )}

          {/* ── STEP 1: Contact details ── */}
          {step === 1 && (
            <View style={styles.stepContent}>
              <Card style={styles.infoCard}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4 }}>
                  <Smartphone size={16} color={Colors.p800} strokeWidth={1.5} style={{ marginTop: 2 }} />
                  <Text style={[styles.infoCardText, { flex: 1 }]}>
                    Your physiotherapist will use these numbers to send you appointment
                    reminders and updates. You can have different numbers for SMS and WhatsApp.
                  </Text>
                </View>
              </Card>

              <Controller
                control={control}
                name="phoneSms"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="SMS Phone Number"
                    placeholder="e.g. 0801 234 5678"
                    value={value}
                    onChangeText={onChange}
                    keyboardType="phone-pad"
                    hint="For text message appointment reminders"
                  />
                )}
              />

              <Controller
                control={control}
                name="phoneWhatsapp"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="WhatsApp Number"
                    placeholder="e.g. 0801 234 5678"
                    value={value}
                    onChangeText={onChange}
                    keyboardType="phone-pad"
                    hint="Can be the same as your SMS number or different"
                  />
                )}
              />

              <Card style={styles.ndpaCard}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: Spacing.xs }}>
                  <Lock size={16} color={Colors.n800} strokeWidth={1.5} />
                  <Text style={[styles.ndpaTitle, { marginBottom: 0 }]}>Your privacy (NDPA 2023)</Text>
                </View>
                <Text style={styles.ndpaText}>
                  Your phone numbers are only shared with your physiotherapist.
                  They are never sold or shared with any third party.
                  You can request deletion of your data at any time.
                </Text>
              </Card>

              <View style={styles.navRow}>
                <Button label="← Back" onPress={() => setStep(0)} variant="ghost" style={{ flex: 1 }} />
                <Button label="Next →"  onPress={() => setStep(2)} style={{ flex: 2 }} />
              </View>
            </View>
          )}

          {/* ── STEP 2: Home program personalisation ── */}
          {step === 2 && (
            <View style={styles.stepContent}>
              <Card style={styles.infoCard}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 4 }}>
                  <Activity size={16} color={Colors.p800} strokeWidth={1.5} style={{ marginTop: 2 }} />
                  <Text style={[styles.infoCardText, { flex: 1 }]}>
                    Your physiotherapist will prescribe home exercises for you to do
                    between sessions. We will remind you at the best time for you and
                    attach exercises to something you already do every day.
                  </Text>
                </View>
              </Card>

              {/* Best time of day */}
              <Text style={styles.fieldLabel}>When are you most active during the day?</Text>
              <View style={styles.timeGrid}>
                {TIME_OPTIONS.map(opt => (
                  <TouchableOpacity
                    key={opt.value}
                    style={[
                      styles.timeCard,
                      selectedTime === opt.value && styles.timeCardOn,
                    ]}
                    onPress={() => setValue('bestTimeOfDay', opt.value, { shouldDirty: true })}
                    activeOpacity={0.8}
                  >
                    <View style={styles.timeIcon}>
                      {opt.value === 'morning' && <Sunrise size={24} color={selectedTime === opt.value ? Colors.p800 : Colors.n800} strokeWidth={1.5} />}
                      {opt.value === 'afternoon' && <Sun size={24} color={selectedTime === opt.value ? Colors.p800 : Colors.n800} strokeWidth={1.5} />}
                      {opt.value === 'evening' && <Moon size={24} color={selectedTime === opt.value ? Colors.p800 : Colors.n800} strokeWidth={1.5} />}
                      {opt.value === 'flexible' && <RefreshCw size={24} color={selectedTime === opt.value ? Colors.p800 : Colors.n800} strokeWidth={1.5} />}
                    </View>
                    <Text style={[
                      styles.timeLabel,
                      selectedTime === opt.value && styles.timeLabelOn,
                    ]}>
                      {opt.label}
                    </Text>
                    <Text style={styles.timeDesc}>{opt.desc}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Anchor habit */}
              <Text style={[styles.fieldLabel, { marginTop: Spacing.xl }]}>
                What do you do every day without fail?
              </Text>
              <Text style={styles.fieldHint}>
                We will attach your exercises to this habit so you never forget them
              </Text>
              <View style={styles.habitList}>
                {ANCHOR_HABITS.map(habit => {
                  const selected = selectedHabit === habit
                  return (
                    <TouchableOpacity
                      key={habit}
                      style={[styles.habitItem, selected && styles.habitItemOn]}
                      onPress={() => setValue('anchorHabit', habit, { shouldDirty: true })}
                    >
                      <View style={[styles.habitRadio, selected && styles.habitRadioOn]}>
                        {selected && <View style={styles.habitRadioDot} />}
                      </View>
                      <Text style={[styles.habitText, selected && styles.habitTextOn]}>
                        {habit}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              {/* Custom habit text — uses separate anchorHabitCustom field
                  to avoid Controller conflict with the radio buttons above */}
              {selectedHabit === 'Other (I will describe below)' && (
                <Controller
                  control={control}
                  name="anchorHabitCustom"
                  render={({ field: { onChange, value } }) => (
                    <Input
                      label="Describe your daily habit"
                      placeholder="e.g. After I drop my children at school..."
                      value={value}
                      onChangeText={onChange}
                      multiline
                    />
                  )}
                />
              )}

              {/* Inline error display — web-safe alternative to Alert.alert */}
              {submitError && (
                <View style={styles.errorBox}>
                  <AlertTriangle size={16} color={Colors.danger} strokeWidth={2} />
                  <Text style={styles.errorText}>{submitError}</Text>
                </View>
              )}

              <View style={styles.navRow}>
                <Button label="← Back" onPress={() => setStep(1)} variant="ghost" style={{ flex: 1 }} />
                <Button
                  label="Complete setup"
                  onPress={handleSubmit(onSubmit)}
                  loading={loading}
                  style={{ flex: 2 }}
                />
              </View>
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  safe:   { flex: 1, backgroundColor: Colors.white },
  scroll: { flexGrow: 1, paddingBottom: Spacing.xxxl },

  // Header
  header: {
    backgroundColor:   Colors.n900,
    paddingHorizontal: Spacing.xxl,
    paddingTop:        Spacing.xl,
    paddingBottom:     Spacing.xxl,
    gap:               Spacing.md,
  },
  headerTop: {
    flexDirection:   'row',
    justifyContent:  'space-between',
    alignItems:      'center',
    marginBottom:    Spacing.md,
  },
  logoMark: {
    width:  36, height: 36,
    borderRadius:    9,
    backgroundColor: Colors.p500,
    alignItems:      'center',
    justifyContent:  'center',
  },
  logoLetter: { color: Colors.white, fontSize: 16, fontWeight: FontWeight.bold },
  stepLabel:  { color: Colors.n400, fontSize: FontSize.sm },
  headerTitle:{ color: Colors.white, fontSize: FontSize.xl, fontWeight: FontWeight.bold },
  headerSub:  { color: Colors.n400, fontSize: FontSize.sm, lineHeight: 20 },

  // Content
  stepContent: { paddingHorizontal: Spacing.xxl, paddingTop: Spacing.xxl, gap: Spacing.sm },

  fieldLabel: {
    fontSize:      FontSize.xs,
    fontWeight:    '700',
    color:         Colors.n600,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom:  Spacing.xs,
    marginTop:     Spacing.sm,
  },
  fieldHint: {
    fontSize:     FontSize.sm,
    color:        Colors.n500,
    marginBottom: Spacing.md,
    lineHeight:   18,
  },

  // Sex selector
  sexRow: { flexDirection: 'row', gap: Spacing.sm, marginBottom: Spacing.sm },
  sexBtn: {
    flex:           1,
    padding:        Spacing.sm,
    borderRadius:   Radius.md,
    borderWidth:    1.5,
    borderColor:    Colors.n200,
    alignItems:     'center',
  },
  sexBtnOn:     { backgroundColor: Colors.p500, borderColor: Colors.p500 },
  sexBtnText:   { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
  sexBtnTextOn: { color: Colors.white, fontWeight: FontWeight.semibold },

  // Chips
  chipScroll: { marginBottom: Spacing.sm },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs,
    borderRadius:      Radius.full,
    borderWidth:       1.5,
    borderColor:       Colors.n200,
    backgroundColor:   Colors.n50,
    marginRight:       Spacing.sm,
  },
  chipOn:     { backgroundColor: Colors.p500, borderColor: Colors.p500 },
  chipText:   { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
  chipTextOn: { color: Colors.white },

  nextBtn:  { marginTop: Spacing.xl },
  navRow:   { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl },

  // Info cards
  infoCard: { backgroundColor: Colors.p50, borderColor: Colors.p200, marginBottom: Spacing.md },
  infoCardText: { fontSize: FontSize.sm, color: Colors.p800, lineHeight: 20 },
  ndpaCard: { backgroundColor: Colors.n50, borderColor: Colors.n200, marginTop: Spacing.sm },
  ndpaTitle:{ fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n800, marginBottom: Spacing.xs },
  ndpaText: { fontSize: FontSize.sm, color: Colors.n500, lineHeight: 20 },

  // Time cards
  timeGrid: {
    flexDirection: 'row',
    flexWrap:      'wrap',
    gap:           Spacing.md,
    marginBottom:  Spacing.sm,
  },
  timeCard: {
    width:           '47%',
    padding:         Spacing.lg,
    borderRadius:    Radius.lg,
    borderWidth:     1.5,
    borderColor:     Colors.n200,
    backgroundColor: Colors.white,
    gap:             Spacing.xs,
    ...Shadow.sm,
  },
  timeCardOn:  { borderColor: Colors.p500, backgroundColor: Colors.p50 },
  timeIcon:    {  },
  timeLabel:   { fontSize: FontSize.base, fontWeight: FontWeight.semibold, color: Colors.n800 },
  timeLabelOn: { color: Colors.p800 },
  timeDesc:    { fontSize: FontSize.xs, color: Colors.n500, lineHeight: 16 },

  // Habit list
  habitList: { gap: Spacing.xs, marginBottom: Spacing.md },
  habitItem: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.md,
    padding:       Spacing.md,
    borderRadius:  Radius.md,
    borderWidth:   1.5,
    borderColor:   Colors.n100,
    backgroundColor: Colors.white,
  },
  habitItemOn: { borderColor: Colors.p500, backgroundColor: Colors.p50 },
  habitRadio: {
    width:         20, height: 20,
    borderRadius:  10,
    borderWidth:   2,
    borderColor:   Colors.n300,
    alignItems:    'center',
    justifyContent:'center',
    flexShrink:    0,
  },
  habitRadioOn:  { borderColor: Colors.p500 },
  habitRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.p500 },
  habitText:     { flex: 1, fontSize: FontSize.sm, color: Colors.n700 },
  habitTextOn:   { color: Colors.p800, fontWeight: FontWeight.semibold },

  // Error display (inline, web-safe)
  errorBox: {
    flexDirection: 'row',
    alignItems:    'center',
    gap:           Spacing.sm,
    backgroundColor: Colors.dangerBg ?? '#FEE2E2',
    borderRadius:  Radius.md,
    padding:       Spacing.md,
    marginTop:     Spacing.md,
  },
  errorText: {
    flex:       1,
    fontSize:   FontSize.sm,
    color:      Colors.danger,
    fontWeight: FontWeight.semibold,
  },
})
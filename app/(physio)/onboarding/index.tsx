// app/(physio)/onboarding/index.tsx
import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, KeyboardAvoidingView,
  Platform, Alert, Image,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import * as ImagePicker from 'expo-image-picker'
import { Calendar, CheckCircle, Lock, Image as ImageIcon, MapPin, Building, Info, ClipboardList, Lightbulb, Check, AlertTriangle } from 'lucide-react-native'
import { Button } from '../../../src/components/ui/Button'
import { Input } from '../../../src/components/ui/Input'
import { Card } from '../../../src/components/ui/Card'
import {
  Colors, FontSize, FontWeight,
  Spacing, Radius, Shadow,
} from '../../../src/theme'
import { api } from '../../../src/api/client'

// ─── TYPES ──────────────────────────────────────────────────
const ProfileSchema = z.object({
  fullName:        z.string().min(2,  'Full name is required'),
  phone:           z.string().optional(),
  practiceName:    z.string().optional(),
  practiceAddress: z.string().optional(),
  state:           z.string().optional(),
  lga:             z.string().optional(),
})
type ProfileForm = z.infer<typeof ProfileSchema>

const SPECIALISATIONS = [
  'Orthopaedic / Musculoskeletal',
  'Neurological',
  'Cardiopulmonary',
  'Paediatric',
  'Geriatric',
  'Sports physiotherapy',
  'Women\'s health',
  'Oncology',
  'Occupational rehabilitation',
  'Pain management',
]

const BILLING_MODES = [
  { value: 'PER_SESSION', label: 'Per session',  desc: 'Invoice after each appointment' },
  { value: 'WEEKLY',      label: 'Weekly',        desc: 'Invoice at end of each week'   },
  { value: 'MONTHLY',     label: 'Monthly',       desc: 'Invoice at end of each month'  },
]

const getBillingIcon = (val: string, color: string) => {
  if (val === 'PER_SESSION') return <ClipboardList size={28} color={color} strokeWidth={1.5} />
  if (val === 'WEEKLY') return <Calendar size={28} color={color} strokeWidth={1.5} />
  return <Calendar size={28} color={color} strokeWidth={1.5} />
}

const NIGERIAN_STATES = [
  'Abia','Adamawa','Akwa Ibom','Anambra','Bauchi','Bayelsa','Benue',
  'Borno','Cross River','Delta','Ebonyi','Edo','Ekiti','Enugu','FCT',
  'Gombe','Imo','Jigawa','Kaduna','Kano','Katsina','Kebbi','Kogi',
  'Kwara','Lagos','Nasarawa','Niger','Ogun','Ondo','Osun','Oyo',
  'Plateau','Rivers','Sokoto','Taraba','Yobe','Zamfara','The Gambia',
]

// ─── STEP INDICATOR ─────────────────────────────────────────
function StepIndicator({ current, total }: { current: number; total: number }) {
  return (
    <View style={si.row}>
      {Array.from({ length: total }).map((_, i) => (
        <View
          key={i}
          style={[
            si.dot,
            i < current  && si.done,
            i === current && si.active,
          ]}
        />
      ))}
    </View>
  )
}

const si = StyleSheet.create({
  row: {
    flexDirection:  'row',
    gap:            6,
    justifyContent: 'center',
    marginBottom:   Spacing.xxl,
  },
  dot: {
    height:          4,
    flex:            1,
    borderRadius:    Radius.full,
    backgroundColor: Colors.n200,
  },
  done:   { backgroundColor: Colors.p300 },
  active: { backgroundColor: Colors.p500 },
})

// ─── MAIN SCREEN ────────────────────────────────────────────
export default function PhysioOnboarding() {
  const [step,            setStep]           = useState(0)
  const [specialisations, setSpecialisations]= useState<string[]>([])
  const [billingMode,     setBillingMode]    = useState('PER_SESSION')
  const [letterheadUri,   setLetterheadUri]  = useState<string | null>(null)
  const [loading,         setLoading]        = useState(false)

  const { control, handleSubmit, formState: { errors } } = useForm<ProfileForm>({
    resolver: zodResolver(ProfileSchema),
    defaultValues: {
      fullName:        '',
      phone:           '',
      practiceName:    '',
      practiceAddress: '',
      state:           '',
      lga:             '',
    },
  })

  const TOTAL_STEPS = 4

  const toggleSpecialisation = (s: string) => {
    setSpecialisations(prev =>
      prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]
    )
  }

  const pickLetterhead = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync()
    if (!perm.granted) {
      Alert.alert('Permission needed', 'Please allow access to your photo library')
      return
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality:    0.8,
      allowsEditing: true,
      aspect:     [4, 1],
    })
    if (!result.canceled) {
      setLetterheadUri(result.assets[0].uri)
    }
  }

  const uploadLetterhead = async (physioId: string) => {
    if (!letterheadUri) return

    // Get pre-signed upload URL
    const urlRes = await api.get('/physio/letterhead/upload-url', {
      params: { mimeType: 'image/jpeg' },
    })
    const { uploadUrl } = urlRes.data

    // Upload directly to S3
    const formData = new FormData()
    formData.append('file', {
      uri:  letterheadUri,
      name: 'letterhead.jpg',
      type: 'image/jpeg',
    } as any)

    await fetch(uploadUrl, {
      method:  'PUT',
      body:    formData,
      headers: { 'Content-Type': 'image/jpeg' },
    })
  }

  const onSubmitProfile = async (data: ProfileForm) => {
    if (step < TOTAL_STEPS - 1) {
      setStep(s => s + 1)
      return
    }

    // Final step — submit everything
    setLoading(true)
    try {
      await api.put('/physio/profile', {
        ...data,
        specialisations:    specialisations,
        defaultBillingMode: billingMode,
      })

      // Submit required consents
      const consents = [
        'PRIVACY_POLICY',
        'DATA_PROTECTION_NDPA',
        'CLINICAL_DATA_USE',
        'TERMS_OF_SERVICE',
        'CLINICAL_RESPONSIBILITY',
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

      if (letterheadUri) {
        await uploadLetterhead('physio')
      }

      router.replace('/(physio)/invitation-link')
    } catch (err: any) {
      Alert.alert(
        'Could not save',
        err?.response?.data?.message || 'Please check your connection and try again'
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
          <View style={styles.logoMark}>
            <Text style={styles.logoLetter}>P</Text>
          </View>
          <View style={styles.headerText}>
            <Text style={styles.headerTitle}>Set up your practice</Text>
            <Text style={styles.headerSub}>Step {step + 1} of {TOTAL_STEPS}</Text>
          </View>
          <StepIndicator current={step} total={TOTAL_STEPS} />
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* ── STEP 0: Basic Profile ── */}
          {step === 0 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Your details</Text>
              <Text style={styles.stepSub}>
                This information appears on your patient letters and documents
              </Text>

              <Controller
                control={control}
                name="fullName"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Full Name *"
                    placeholder="e.g. Dr. Amaka Okafor"
                    value={value}
                    onChangeText={onChange}
                    error={errors.fullName?.message}
                    autoCapitalize="words"
                  />
                )}
              />
              <Controller
                control={control}
                name="practiceName"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Practice / Clinic Name"
                    placeholder="e.g. Lagos Physio Centre"
                    value={value}
                    onChangeText={onChange}
                    autoCapitalize="words"
                  />
                )}
              />
              <Controller
                control={control}
                name="phone"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Phone Number"
                    placeholder="e.g. 0801 234 5678"
                    value={value}
                    onChangeText={onChange}
                    keyboardType="phone-pad"
                  />
                )}
              />
              <Controller
                control={control}
                name="practiceAddress"
                render={({ field: { onChange, value } }) => (
                  <Input
                    label="Practice Address"
                    placeholder="Street address of your clinic"
                    value={value}
                    onChangeText={onChange}
                    multiline
                  />
                )}
              />

              {/* State picker */}
              <Text style={styles.fieldLabel}>State</Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={styles.stateScroll}
              >
                {NIGERIAN_STATES.map(state => (
                  <Controller
                    key={state}
                    control={control}
                    name="state"
                    render={({ field: { onChange, value } }) => (
                      <TouchableOpacity
                        style={[
                          styles.stateChip,
                          value === state && styles.stateChipOn,
                        ]}
                        onPress={() => onChange(state)}
                      >
                        <Text style={[
                          styles.stateChipText,
                          value === state && styles.stateChipTextOn,
                        ]}>
                          {state}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                ))}
              </ScrollView>

              <Button
                label="Next — Specialisations"
                onPress={() => setStep(1)}
                style={styles.nextBtn}
              />
            </View>
          )}

          {/* ── STEP 1: Specialisations ── */}
          {step === 1 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Your specialisations</Text>
              <Text style={styles.stepSub}>
                Select all clinical areas you practise in.
                This determines which assessment templates are available.
              </Text>

              <View style={styles.specGrid}>
                {SPECIALISATIONS.map(spec => {
                  const selected = specialisations.includes(spec)
                  return (
                    <TouchableOpacity
                      key={spec}
                      style={[styles.specCard, selected && styles.specCardOn]}
                      onPress={() => toggleSpecialisation(spec)}
                      activeOpacity={0.8}
                    >
                      <View style={[styles.specCheck, selected && styles.specCheckOn]}>
                        {selected && <Check size={16} color={Colors.white} strokeWidth={3} />}
                      </View>
                      <Text style={[styles.specLabel, selected && styles.specLabelOn]}>
                        {spec}
                      </Text>
                    </TouchableOpacity>
                  )
                })}
              </View>

              {specialisations.length === 0 && (
                <View style={styles.warnBox}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: Spacing.xs }}>
                    <AlertTriangle size={16} color={Colors.warning} />
                    <Text style={styles.warnText}>
                      Select at least one specialisation to continue
                    </Text>
                  </View>
                </View>
              )}

              <View style={styles.navRow}>
                <Button
                  label="← Back"
                  onPress={() => setStep(0)}
                  variant="ghost"
                  style={{ flex: 1 }}
                />
                <Button
                  label="Next — Billing"
                  onPress={() => specialisations.length > 0 && setStep(2)}
                  disabled={specialisations.length === 0}
                  style={{ flex: 2 }}
                />
              </View>
            </View>
          )}

          {/* ── STEP 2: Billing Mode ── */}
          {step === 2 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Billing preference</Text>
              <Text style={styles.stepSub}>
                How do you prefer to bill your patients?
                Patients agree to this when they confirm their first appointment.
              </Text>

              <View style={styles.billingList}>
                {BILLING_MODES.map(mode => (
                  <TouchableOpacity
                    key={mode.value}
                    style={[
                      styles.billingCard,
                      billingMode === mode.value && styles.billingCardOn,
                    ]}
                    onPress={() => setBillingMode(mode.value)}
                    activeOpacity={0.8}
                  >
                    <View style={styles.billingIcon}>
                      {getBillingIcon(mode.value, billingMode === mode.value ? Colors.p500 : Colors.n500)}
                    </View>
                    <View style={styles.billingText}>
                      <Text style={[
                        styles.billingLabel,
                        billingMode === mode.value && styles.billingLabelOn,
                      ]}>
                        {mode.label}
                      </Text>
                      <Text style={styles.billingDesc}>{mode.desc}</Text>
                    </View>
                    <View style={[
                      styles.billingRadio,
                      billingMode === mode.value && styles.billingRadioOn,
                    ]}>
                      {billingMode === mode.value && (
                        <View style={styles.billingRadioDot} />
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </View>

              <Card style={styles.infoCard}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.sm }}>
                  <Lightbulb size={20} color={Colors.p800} strokeWidth={1.5} style={{ marginTop: 2, flexShrink: 0 }} />
                  <Text style={[styles.infoCardText, { flex: 1 }]}>
                    You can override the billing mode for any individual patient
                    when you confirm their appointment. This is just your default preference.
                  </Text>
                </View>
              </Card>

              <View style={styles.navRow}>
                <Button label="← Back" onPress={() => setStep(1)} variant="ghost" style={{ flex: 1 }} />
                <Button label="Next — Letterhead" onPress={() => setStep(3)} style={{ flex: 2 }} />
              </View>
            </View>
          )}

          {/* ── STEP 3: Letterhead + Consents ── */}
          {step === 3 && (
            <View style={styles.stepContent}>
              <Text style={styles.stepTitle}>Practice letterhead</Text>
              <Text style={styles.stepSub}>
                Your letterhead logo appears on patient letters and exported documents.
                You can skip this and add it later from your profile settings.
              </Text>

              {/* Upload area */}
              <TouchableOpacity
                style={styles.uploadArea}
                onPress={pickLetterhead}
                activeOpacity={0.8}
              >
                {letterheadUri ? (
                  <Image
                    source={{ uri: letterheadUri }}
                    style={styles.letterheadPreview}
                    resizeMode="contain"
                  />
                ) : (
                  <View style={styles.uploadPlaceholder}>
                    <View style={styles.uploadIcon}>
                      <ImageIcon size={36} color={Colors.n400} strokeWidth={1.5} />
                    </View>
                    <Text style={styles.uploadText}>Tap to upload letterhead</Text>
                    <Text style={styles.uploadHint}>
                      PNG or JPG · Recommended: 800 × 200px
                    </Text>
                  </View>
                )}
              </TouchableOpacity>

              {letterheadUri && (
                <TouchableOpacity
                  onPress={() => setLetterheadUri(null)}
                  style={styles.removeBtn}
                >
                  <Text style={styles.removeBtnText}>Remove and upload different image</Text>
                </TouchableOpacity>
              )}

              {/* Consents */}
              <View style={styles.consentSection}>
                <Text style={styles.consentTitle}>Agreements & compliance</Text>
                <Text style={styles.consentSub}>
                  By completing setup you agree to all of the following.
                  These are required to use PhysioData Africa.
                </Text>

                {[
                  {
                    icon: <CheckCircle size={20} color={Colors.n600} strokeWidth={1.5} />,
                    title: 'NDPA 2023 Compliance',
                    body:  'You agree to handle all patient data in accordance with the Nigeria Data Protection Act 2023',
                  },
                  {
                    icon: <Building size={20} color={Colors.n600} strokeWidth={1.5} />,
                    title: 'National Health Act 2014',
                    body:  'You acknowledge that patients own their health data and have the right to access it',
                  },
                  {
                    icon: <CheckCircle size={20} color={Colors.n600} strokeWidth={1.5} />,
                    title: 'Clinical Responsibility',
                    body:  'You confirm you are a qualified physiotherapist and take full clinical responsibility for all records created on this platform',
                  },
                  {
                    icon: <Lock size={20} color={Colors.n600} strokeWidth={1.5} />,
                    title: 'Data Security',
                    body:  'You agree to keep your login credentials secure and not share access with unauthorised persons',
                  },
                ].map((item, i) => (
                  <View key={i} style={styles.consentItem}>
                    <View style={styles.consentIcon}>{item.icon}</View>
                    <View style={styles.consentText}>
                      <Text style={styles.consentItemTitle}>{item.title}</Text>
                      <Text style={styles.consentItemBody}>{item.body}</Text>
                    </View>
                  </View>
                ))}
              </View>

              <View style={styles.navRow}>
                <Button label="← Back" onPress={() => setStep(2)} variant="ghost" style={{ flex: 1 }} />
                <Button
                  label="Complete Setup"
                  onPress={handleSubmit(onSubmitProfile)}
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
  },
  logoMark: {
    width:           40,
    height:          40,
    borderRadius:    10,
    backgroundColor: Colors.p500,
    alignItems:      'center',
    justifyContent:  'center',
    marginBottom:    Spacing.md,
  },
  logoLetter: { color: Colors.white, fontSize: 18, fontWeight: FontWeight.bold },
  headerText: { marginBottom: Spacing.lg },
  headerTitle:{ color: Colors.white,  fontSize: FontSize.xl,   fontWeight: FontWeight.bold },
  headerSub:  { color: Colors.n400,   fontSize: FontSize.sm,   marginTop: 3 },

  // Step content
  stepContent: { paddingHorizontal: Spacing.xxl, paddingTop: Spacing.xxl },
  stepTitle:   { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.n900, marginBottom: Spacing.sm },
  stepSub:     { fontSize: FontSize.base, color: Colors.n500, lineHeight: 22, marginBottom: Spacing.xxl },

  nextBtn: { marginTop: Spacing.xl },
  navRow:  { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.xl },

  // State chips
  fieldLabel:   { fontSize: FontSize.xs, fontWeight: '700', color: Colors.n600, textTransform: 'uppercase', letterSpacing: 0.6, marginBottom: Spacing.xs },
  stateScroll:  { marginBottom: Spacing.md },
  stateChip: {
    paddingHorizontal: Spacing.md,
    paddingVertical:   Spacing.xs,
    borderRadius:      Radius.full,
    borderWidth:       1.5,
    borderColor:       Colors.n200,
    backgroundColor:   Colors.n50,
    marginRight:       Spacing.sm,
  },
  stateChipOn:     { backgroundColor: Colors.p500, borderColor: Colors.p500 },
  stateChipText:   { fontSize: FontSize.sm, color: Colors.n600, fontWeight: FontWeight.medium },
  stateChipTextOn: { color: Colors.white },

  // Specialisations
  specGrid: { gap: Spacing.sm, marginBottom: Spacing.md },
  specCard: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.md,
    padding:         Spacing.lg,
    borderRadius:    Radius.lg,
    borderWidth:     1.5,
    borderColor:     Colors.n200,
    backgroundColor: Colors.white,
    ...Shadow.sm,
  },
  specCardOn:    { borderColor: Colors.p500, backgroundColor: Colors.p50 },
  specCheck: {
    width:           22,
    height:          22,
    borderRadius:    6,
    borderWidth:     1.5,
    borderColor:     Colors.n300,
    alignItems:      'center',
    justifyContent:  'center',
    flexShrink:      0,
  },
  specCheckOn:   { backgroundColor: Colors.p500, borderColor: Colors.p500 },
  specLabel:     { fontSize: FontSize.base, color: Colors.n700, flex: 1 },
  specLabelOn:   { color: Colors.p800, fontWeight: FontWeight.semibold },

  warnBox: {
    backgroundColor: Colors.warningBg,
    borderRadius:    Radius.md,
    padding:         Spacing.md,
    marginBottom:    Spacing.md,
  },
  warnText: { color: Colors.warning, fontSize: FontSize.sm, fontWeight: FontWeight.semibold },

  // Billing
  billingList: { gap: Spacing.md, marginBottom: Spacing.xl },
  billingCard: {
    flexDirection:   'row',
    alignItems:      'center',
    gap:             Spacing.md,
    padding:         Spacing.xl,
    borderRadius:    Radius.lg,
    borderWidth:     1.5,
    borderColor:     Colors.n200,
    backgroundColor: Colors.white,
    ...Shadow.sm,
  },
  billingCardOn:  { borderColor: Colors.p500, backgroundColor: Colors.p50 },
  billingIcon:    { },
  billingText:    { flex: 1 },
  billingLabel:   { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.n800 },
  billingLabelOn: { color: Colors.p800 },
  billingDesc:    { fontSize: FontSize.sm, color: Colors.n500, marginTop: 3 },
  billingRadio: {
    width:         20, height: 20,
    borderRadius:  10,
    borderWidth:   2,
    borderColor:   Colors.n300,
    alignItems:    'center',
    justifyContent:'center',
    flexShrink:    0,
  },
  billingRadioOn:  { borderColor: Colors.p500 },
  billingRadioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: Colors.p500 },

  infoCard: { backgroundColor: Colors.p50, borderColor: Colors.p200 },
  infoCardText: { fontSize: FontSize.sm, color: Colors.p800, lineHeight: 20 },

  // Letterhead
  uploadArea: {
    borderWidth:   1.5,
    borderColor:   Colors.n300,
    borderStyle:   'dashed',
    borderRadius:  Radius.lg,
    minHeight:     140,
    alignItems:    'center',
    justifyContent:'center',
    backgroundColor: Colors.n50,
    marginBottom:  Spacing.md,
    overflow:      'hidden',
  },
  uploadPlaceholder: { alignItems: 'center', padding: Spacing.xxl, gap: Spacing.md },
  uploadIcon:  { },
  uploadText:  { fontSize: FontSize.md, fontWeight: FontWeight.semibold, color: Colors.n700 },
  uploadHint:  { fontSize: FontSize.sm, color: Colors.n400, textAlign: 'center' },
  letterheadPreview: { width: '100%', height: 140 },
  removeBtn:   { alignItems: 'center', marginBottom: Spacing.xl },
  removeBtnText:{ fontSize: FontSize.sm, color: Colors.danger, fontWeight: FontWeight.semibold },

  // Consents
  consentSection: {
    marginTop:       Spacing.xl,
    padding:         Spacing.xl,
    backgroundColor: Colors.n50,
    borderRadius:    Radius.lg,
    borderWidth:     1,
    borderColor:     Colors.n200,
  },
  consentTitle: { fontSize: FontSize.md, fontWeight: FontWeight.bold, color: Colors.n900, marginBottom: Spacing.xs },
  consentSub:   { fontSize: FontSize.sm, color: Colors.n500, marginBottom: Spacing.lg, lineHeight: 20 },
  consentItem:  { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.lg },
  consentIcon:  { marginTop: 2 },
  consentText:  { flex: 1 },
  consentItemTitle: { fontSize: FontSize.sm, fontWeight: FontWeight.semibold, color: Colors.n800, marginBottom: 3 },
  consentItemBody:  { fontSize: FontSize.sm, color: Colors.n500, lineHeight: 18 },
})
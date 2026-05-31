import React, { useState } from 'react'
import {
  View, Text, StyleSheet, ScrollView, Platform,
  TouchableOpacity, ActivityIndicator, Image, Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  FileText, ImageIcon, Upload, Trash2,
  Check, AlertCircle,
} from 'lucide-react-native'
import { api } from '../../../src/api/client'
import { Card } from '../../../src/components/ui/Card'
import { BackButton } from '../../../src/components/ui/BackButton'
import { showAlert } from '../../../src/lib/alerts'
import {
  Colors, FontSize, FontWeight, Spacing, Radius, Shadow,
} from '../../../src/theme'

// ─── CONFIG ───────────────────────────────────────────────────
const LETTERHEAD_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf'
const LETTERHEAD_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const LETTERHEAD_MAX = 10 * 1024 * 1024 // 10 MB

const LOGO_ACCEPT = 'image/jpeg,image/png,image/webp'
const LOGO_MIMES = ['image/jpeg', 'image/png', 'image/webp']
const LOGO_MAX = 5 * 1024 * 1024 // 5 MB

// ─── TYPES ────────────────────────────────────────────────────
interface BrandingAsset {
  s3Key: string
  url: string | null
}
interface BrandingResponse {
  letterhead: BrandingAsset | null
  logo: BrandingAsset | null
}

type AssetKind = 'letterhead' | 'logo'

// ─── MAIN SCREEN ──────────────────────────────────────────────
export default function BrandingScreen() {
  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery<BrandingResponse>({
    queryKey: ['physio-branding'],
    queryFn: async () => (await api.get('/physio/branding')).data,
  })

  return (
    <SafeAreaView style={styles.safe}>
      {/* Header */}
      <View style={styles.header}>
        <BackButton color={Colors.p400} />
        <Text style={styles.headerTitle}>Practice branding</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <Text style={styles.intro}>
          Customise how your practice appears on exports, letters, and
          patient-facing materials.
        </Text>

        {isLoading ? (
          <View style={{ paddingVertical: Spacing.xxxl ?? 40, alignItems: 'center' }}>
            <ActivityIndicator color={Colors.p500} size="large" />
          </View>
        ) : (
          <>
            <AssetCard
              kind="letterhead"
              asset={data?.letterhead ?? null}
              onRefresh={() => queryClient.invalidateQueries({ queryKey: ['physio-branding'] })}
            />
            <View style={{ height: Spacing.xl }} />
            <AssetCard
              kind="logo"
              asset={data?.logo ?? null}
              onRefresh={() => queryClient.invalidateQueries({ queryKey: ['physio-branding'] })}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

// ─── ASSET CARD ───────────────────────────────────────────────
function AssetCard({
  kind, asset, onRefresh,
}: {
  kind: AssetKind
  asset: BrandingAsset | null
  onRefresh: () => void
}) {
  const [uploadProgress, setUploadProgress] = useState<number | null>(null)
  const [error, setError] = useState<string | null>(null)

  const config = kind === 'letterhead'
    ? {
      title: 'Letterhead',
      description: 'Used at the top of: PROM exports, invoices, patient reports, referral letters.',
      accept: LETTERHEAD_ACCEPT,
      mimes: LETTERHEAD_MIMES,
      maxBytes: LETTERHEAD_MAX,
      maxLabel: '10 MB',
      formats: 'JPG, PNG, WebP, PDF',
      Icon: FileText,
    }
    : {
      title: 'Practice logo',
      description: 'Shown in: patient app header, invitation links, exports.',
      accept: LOGO_ACCEPT,
      mimes: LOGO_MIMES,
      maxBytes: LOGO_MAX,
      maxLabel: '5 MB',
      formats: 'JPG, PNG, WebP (square recommended)',
      Icon: ImageIcon,
    }

  // ─── Upload mutation ────────────────────────────────────────
  const uploadMutation = useMutation({
    mutationFn: async (file: File) => {
      // Validate client-side first
      if (!config.mimes.includes(file.type)) {
        throw new Error(`File must be one of: ${config.formats}`)
      }
      if (file.size > config.maxBytes) {
        throw new Error(`File must be under ${config.maxLabel}`)
      }

      setUploadProgress(0)

      // Step 1: get presigned URL
      const urlRes = await api.post(
        `/physio/branding/${kind}/upload-url`,
        { mimeType: file.type, fileSizeBytes: file.size },
      )
      const { uploadUrl, s3Key } = urlRes.data as { uploadUrl: string; s3Key: string }

      setUploadProgress(20)

      // Step 2: PUT to S3 directly
      const uploadRes = await fetch(uploadUrl, {
        method: 'PUT',
        headers: { 'Content-Type': file.type },
        body: file,
      })
      if (!uploadRes.ok) {
        throw new Error(`Upload failed (${uploadRes.status})`)
      }

      setUploadProgress(80)

      // Step 3: commit to backend
      const commitRes = await api.post(`/physio/branding/${kind}`, { s3Key })

      setUploadProgress(100)
      return commitRes.data
    },
    onSuccess: () => {
      setUploadProgress(null)
      setError(null)
      onRefresh()
    },
    onError: (err: any) => {
      setUploadProgress(null)
      setError(err?.message ?? err?.response?.data?.message ?? 'Upload failed')
    },
  })

  const deleteMutation = useMutation({
    mutationFn: async () => api.delete(`/physio/branding/${kind}`),
    onSuccess: () => {
      onRefresh()
    },
    onError: (err: any) => {
      setError(err?.response?.data?.message ?? 'Could not remove file')
    },
  })

  // ─── File picker ───────────────────────────────────────────
  const handlePickFile = () => {
    if (Platform.OS !== 'web') {
      showAlert(
        'Mobile upload',
        'For now, please upload your branding from a desktop browser.'
      )
      return
    }

    // Web: native file input
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = config.accept
    input.onchange = (e: any) => {
      const file = e.target.files?.[0]
      if (file) uploadMutation.mutate(file)
    }
    input.click()
  }

  const handleReplace = () => handlePickFile()

  const handleDelete = () => {
    if (Platform.OS === 'web') {
      if (window.confirm(`Remove your ${config.title.toLowerCase()}?`)) {
        deleteMutation.mutate()
      }
    } else {
      Alert.alert(
        `Remove ${config.title.toLowerCase()}?`,
        'This cannot be undone.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Remove', style: 'destructive', onPress: () => deleteMutation.mutate() },
        ]
      )
    }
  }

  const hasAsset = !!asset && !!asset.url
  const isPdf = asset?.s3Key?.endsWith('.pdf') ?? false

  return (
    <Card style={styles.assetCard}>
      <View style={styles.assetHeader}>
        <config.Icon size={18} color={Colors.n500} strokeWidth={1.75} />
        <Text style={styles.assetTitle}>{config.title}</Text>
      </View>
      <Text style={styles.assetDescription}>{config.description}</Text>

      {/* Preview / upload zone */}
      <View style={styles.previewWrap}>
        {hasAsset ? (
          <View style={styles.previewBox}>
            {isPdf ? (
              <View style={styles.pdfPreview}>
                <FileText size={48} color={Colors.p500} strokeWidth={1.5} />
                <Text style={styles.pdfLabel}>PDF letterhead</Text>
              </View>
            ) : (
              <Image
                source={{ uri: asset!.url! }}
                style={styles.imagePreview}
                resizeMode="contain"
              />
            )}
          </View>
        ) : uploadProgress !== null ? (
          <View style={styles.uploadingBox}>
            <ActivityIndicator color={Colors.p500} size="large" />
            <Text style={styles.uploadingText}>
              Uploading... {uploadProgress}%
            </Text>
          </View>
        ) : (
          <TouchableOpacity
            onPress={handlePickFile}
            style={styles.uploadDropzone}
            activeOpacity={0.7}
          >
            <Upload size={32} color={Colors.n400} strokeWidth={1.5} />
            <Text style={styles.dropzoneText}>
              Click to upload {config.title.toLowerCase()}
            </Text>
            <Text style={styles.dropzoneHint}>
              {config.formats} · Max {config.maxLabel}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Error */}
      {error && (
        <View style={styles.errorBox}>
          <AlertCircle size={14} color={Colors.danger} strokeWidth={2} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {/* Actions when asset exists */}
      {hasAsset && uploadProgress === null && (
        <View style={styles.actions}>
          <TouchableOpacity
            onPress={handleReplace}
            style={styles.actionBtn}
            disabled={uploadMutation.isPending}
          >
            <Upload size={14} color={Colors.p500} strokeWidth={2} />
            <Text style={styles.actionBtnText}>Replace</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={handleDelete}
            style={[styles.actionBtn, styles.actionBtnDanger]}
            disabled={deleteMutation.isPending}
          >
            <Trash2 size={14} color={Colors.danger} strokeWidth={2} />
            <Text style={[styles.actionBtnText, styles.actionBtnTextDanger]}>
              {deleteMutation.isPending ? 'Removing...' : 'Remove'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Success confirmation */}
      {uploadMutation.isSuccess && uploadProgress === null && (
        <View style={styles.successBox}>
          <Check size={14} color={Colors.success} strokeWidth={2.5} />
          <Text style={styles.successText}>Saved</Text>
        </View>
      )}
    </Card>
  )
}

// ─── STYLES ───────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.background },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl,
    paddingVertical: Spacing.lg,
    backgroundColor: Colors.n900,
    gap: Spacing.md,
  },
  headerTitle: {
    flex: 1,
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.white,
    textAlign: 'center',
  },

  content: {
    padding: Spacing.xxl,
    maxWidth: 800,
    width: '100%',
    alignSelf: 'center' as any,
  },

  intro: {
    fontSize: FontSize.sm,
    color: Colors.n600,
    lineHeight: 20,
    marginBottom: Spacing.xl,
  },

  assetCard: { padding: Spacing.xl },

  assetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  assetTitle: {
    fontSize: FontSize.md,
    fontWeight: FontWeight.bold,
    color: Colors.n900,
  },
  assetDescription: {
    fontSize: FontSize.sm,
    color: Colors.n500,
    marginBottom: Spacing.lg,
    lineHeight: 18,
  },

  previewWrap: { marginBottom: Spacing.md },

  uploadDropzone: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl ?? 40,
    paddingHorizontal: Spacing.xl,
    backgroundColor: Colors.n50,
    borderWidth: 2,
    borderColor: Colors.n200,
    borderStyle: 'dashed',
    borderRadius: Radius.md,
    gap: Spacing.sm,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  dropzoneText: {
    fontSize: FontSize.sm,
    fontWeight: FontWeight.semibold,
    color: Colors.n700,
  },
  dropzoneHint: {
    fontSize: FontSize.xs,
    color: Colors.n500,
  },

  uploadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl ?? 40,
    gap: Spacing.md,
  },
  uploadingText: {
    fontSize: FontSize.sm,
    color: Colors.p600,
    fontWeight: FontWeight.semibold,
  },

  previewBox: {
    borderRadius: Radius.md,
    overflow: 'hidden',
    backgroundColor: Colors.n50,
    borderWidth: 1,
    borderColor: Colors.n200,
  },
  imagePreview: {
    width: '100%',
    height: 200,
    backgroundColor: Colors.white,
  },
  pdfPreview: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: Spacing.xxxl ?? 40,
    gap: Spacing.md,
  },
  pdfLabel: {
    fontSize: FontSize.sm,
    color: Colors.n600,
    fontWeight: FontWeight.semibold,
  },

  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    backgroundColor: Colors.dangerBg ?? '#FEE2E2',
    borderRadius: Radius.sm,
    padding: Spacing.sm,
    marginTop: Spacing.sm,
  },
  errorText: {
    flex: 1,
    fontSize: FontSize.xs,
    color: Colors.danger,
    fontWeight: FontWeight.medium,
  },

  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    marginTop: Spacing.sm,
  },
  successText: {
    fontSize: FontSize.xs,
    color: Colors.success,
    fontWeight: FontWeight.semibold,
  },

  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    borderWidth: 1,
    borderColor: Colors.p500,
    backgroundColor: Colors.white,
    ...(Platform.OS === 'web' ? { cursor: 'pointer' as any } : {}),
  },
  actionBtnDanger: {
    borderColor: Colors.danger,
  },
  actionBtnText: {
    fontSize: FontSize.xs,
    fontWeight: FontWeight.semibold,
    color: Colors.p500,
  },
  actionBtnTextDanger: {
    color: Colors.danger,
  },
})

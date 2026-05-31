import React from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { ChevronLeft, User, Mail, Phone, Calendar, Heart } from 'lucide-react-native'
import { Colors, FontSize, FontWeight, Spacing, Radius } from '../../src/theme'
import { api } from '../../src/api/client'

export default function PersonalInfoScreen() {
    const { data: profile, isLoading } = useQuery({
        queryKey: ['patient-profile'],
        queryFn: async () => (await api.get('/patient/profile')).data,
    })

    const InfoRow = ({ icon: Icon, label, value }: any) => (
        <View style={styles.infoRow}>
            <View style={styles.iconWrap}>
                <Icon size={20} color={Colors.n600} />
            </View>
            <View style={styles.infoText}>
                <Text style={styles.infoLabel}>{label}</Text>
                <Text style={styles.infoValue}>{value || 'Not provided'}</Text>
            </View>
        </View>
    )

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ChevronLeft size={24} color={Colors.n900} />
                </TouchableOpacity>
                <Text style={styles.title}>Personal Info</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>
                {isLoading ? (
                    <Text style={styles.loading}>Loading profile...</Text>
                ) : (
                    <View style={styles.card}>
                        <InfoRow icon={User} label="Full Name" value={profile?.fullName} />
                        <View style={styles.divider} />
                        <InfoRow icon={Calendar} label="Date of Birth" value={profile?.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString() : ''} />
                        <View style={styles.divider} />
                        <InfoRow icon={Mail} label="Email Address" value={profile?.email} />
                        <View style={styles.divider} />
                        <InfoRow icon={Phone} label="Phone Number" value={profile?.phoneNumber} />
                        <View style={styles.divider} />
                        <InfoRow icon={Heart} label="Emergency Contact" value={profile?.emergencyContactName ? `${profile.emergencyContactName} (${profile.emergencyContactPhone})` : ''} />
                    </View>
                )}
            </ScrollView>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: Spacing.xl,
        paddingVertical: Spacing.lg,
    },
    backBtn: { padding: Spacing.xs, marginLeft: -Spacing.xs },
    title: { fontSize: FontSize.lg, fontWeight: FontWeight.bold, color: Colors.n900 },
    scroll: { padding: Spacing.xl },
    loading: { textAlign: 'center', color: Colors.n500, marginTop: Spacing.xxl },
    card: { backgroundColor: Colors.white, borderRadius: Radius.lg, overflow: 'hidden' },
    infoRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md },
    iconWrap: { width: 40, alignItems: 'center' },
    infoText: { flex: 1 },
    infoLabel: { fontSize: FontSize.xs, color: Colors.n500, marginBottom: 2 },
    infoValue: { fontSize: FontSize.base, color: Colors.n900, fontWeight: '500' },
    divider: { height: 1, backgroundColor: Colors.n100, marginLeft: 56 },
})

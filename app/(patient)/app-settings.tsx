import React, { useState } from 'react'
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Switch } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import { ChevronLeft, Bell, Moon, Globe } from 'lucide-react-native'
import { Colors, FontSize, FontWeight, Spacing, Radius } from '../../src/theme'

export default function AppSettingsScreen() {
    const [pushEnabled, setPushEnabled] = useState(true)
    const [emailEnabled, setEmailEnabled] = useState(true)
    const [darkMode, setDarkMode] = useState(false)

    const SettingToggle = ({ icon: Icon, label, value, onValueChange }: any) => (
        <View style={styles.settingRow}>
            <View style={styles.iconWrap}>
                <Icon size={20} color={Colors.n600} />
            </View>
            <Text style={styles.settingLabel}>{label}</Text>
            <Switch
                value={value}
                onValueChange={onValueChange}
                trackColor={{ false: Colors.n200, true: Colors.p500 }}
            />
        </View>
    )

    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
                    <ChevronLeft size={24} color={Colors.n900} />
                </TouchableOpacity>
                <Text style={styles.title}>App Settings</Text>
                <View style={{ width: 24 }} />
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Notifications</Text>
                    <View style={styles.card}>
                        <SettingToggle
                            icon={Bell}
                            label="Push Notifications"
                            value={pushEnabled}
                            onValueChange={setPushEnabled}
                        />
                        <View style={styles.divider} />
                        <SettingToggle
                            icon={Bell}
                            label="Email Notifications"
                            value={emailEnabled}
                            onValueChange={setEmailEnabled}
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Appearance</Text>
                    <View style={styles.card}>
                        <SettingToggle
                            icon={Moon}
                            label="Dark Mode"
                            value={darkMode}
                            onValueChange={setDarkMode}
                        />
                    </View>
                </View>

                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Language</Text>
                    <View style={styles.card}>
                        <TouchableOpacity style={styles.settingRow}>
                            <View style={styles.iconWrap}>
                                <Globe size={20} color={Colors.n600} />
                            </View>
                            <Text style={styles.settingLabel}>English (UK)</Text>
                            <Text style={styles.linkText}>Change</Text>
                        </TouchableOpacity>
                    </View>
                </View>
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
    section: { marginBottom: Spacing.xxl },
    sectionTitle: {
        fontSize: FontSize.sm,
        fontWeight: '600',
        color: Colors.n500,
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: Spacing.sm,
        marginLeft: Spacing.sm,
    },
    card: { backgroundColor: Colors.white, borderRadius: Radius.lg, overflow: 'hidden' },
    settingRow: { flexDirection: 'row', alignItems: 'center', padding: Spacing.md },
    iconWrap: { width: 40, alignItems: 'center' },
    settingLabel: { flex: 1, fontSize: FontSize.base, color: Colors.n900, fontWeight: '500' },
    divider: { height: 1, backgroundColor: Colors.n100, marginLeft: 56 },
    linkText: { fontSize: FontSize.sm, color: Colors.p500, fontWeight: '600' },
})

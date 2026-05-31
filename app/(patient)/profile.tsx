import React from 'react'
import {
    View, Text, StyleSheet, ScrollView,
    TouchableOpacity,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { router } from 'expo-router'
import {
    User, Settings, LogOut, ChevronRight,
} from 'lucide-react-native'
import {
    Colors, FontSize, FontWeight,
    Spacing, Radius,
} from '../../src/theme'
import { logout } from '../../src/api/auth'
import { useAuthStore } from '../../src/store/authStore'

function MenuItem({
    icon: Icon, label, onPress, destructive,
}: { icon: any; label: string; onPress?: () => void; destructive?: boolean }) {
    return (
        <TouchableOpacity style={styles.menuItem} onPress={onPress}>
            <View style={[styles.iconWrap, destructive && { backgroundColor: Colors.dangerBg }]}>
                <Icon size={20} color={destructive ? Colors.danger : Colors.p700} strokeWidth={1.5} />
            </View>
            <Text style={[styles.menuLabel, destructive && { color: Colors.danger }]}>
                {label}
            </Text>
            {!destructive && (
                <ChevronRight size={20} color={Colors.n400} />
            )}
        </TouchableOpacity>
    )
}

export default function MoreScreen() {
    return (
        <SafeAreaView style={styles.safe}>
            <View style={styles.header}>
                <Text style={styles.title}>More</Text>
            </View>

            <ScrollView contentContainerStyle={styles.scroll}>
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>Account</Text>
                    <View style={styles.card}>
                        <MenuItem
                            icon={User}
                            label="Personal Info"
                            onPress={() => router.push('/(patient)/personal-info')}
                        />
                        <View style={styles.divider} />
                        <MenuItem
                            icon={Settings}
                            label="App Settings"
                            onPress={() => router.push('/(patient)/app-settings')}
                        />
                    </View>
                </View>

                <View style={[styles.section, { marginTop: Spacing.xl }]}>
                    <View style={styles.card}>
                        <MenuItem
                            icon={LogOut}
                            label="Sign Out"
                            destructive
                            onPress={async () => {
                                try {
                                    await logout()
                                } catch (err) {
                                    console.warn('Logout API failed:', err)
                                }
                                await useAuthStore.getState().clearAuth()
                                router.replace('/(auth)')
                            }}
                        />
                    </View>
                </View>
            </ScrollView>
        </SafeAreaView>
    )
}

const styles = StyleSheet.create({
    safe: { flex: 1, backgroundColor: Colors.background },
    header: {
        paddingHorizontal: Spacing.xl,
        paddingTop: Spacing.lg,
        paddingBottom: Spacing.md,
    },
    title: { fontSize: FontSize.xxl, fontWeight: FontWeight.bold, color: Colors.n900 },
    scroll: { padding: Spacing.xl, paddingBottom: 100 },
    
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
    
    card: {
        backgroundColor: Colors.white,
        borderRadius: Radius.lg,
        overflow: 'hidden',
    },
    menuItem: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: Spacing.md,
        backgroundColor: Colors.white,
    },
    iconWrap: {
        width: 36, height: 36,
        borderRadius: 18,
        backgroundColor: Colors.p50,
        alignItems: 'center',
        justifyContent: 'center',
        marginRight: Spacing.md,
    },
    menuLabel: {
        flex: 1,
        fontSize: FontSize.base,
        fontWeight: '500',
        color: Colors.n800,
    },
    divider: {
        height: 1,
        backgroundColor: Colors.n100,
        marginLeft: 68, // align with text
    },
})

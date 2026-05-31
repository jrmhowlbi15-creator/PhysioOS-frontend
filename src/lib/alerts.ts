/**
 * @deprecated WARNING: DO NOT USE THESE FUNCTIONS.
 * The entire app has migrated to the modern Bottom Sheet system (docs/07-bottom-sheet-system.md).
 * React Native's Alert.alert() is unreliable on web and provides a poor UX.
 * Please use `useBottomSheet` along with `<ErrorSheet>`, `<ConfirmSheet>`, or `<ActionSheet>`.
 * Example:
 * const { showSheet } = useBottomSheet()
 * showSheet(<ErrorSheet title="Error" message="Something went wrong" />)
 */
import { Alert, Platform } from 'react-native'

// ─── CROSS-PLATFORM ALERT HELPERS ─────────────────────────────
//
// React Native's Alert.alert() is unreliable on web — sometimes
// it silently does nothing. These helpers fall back to the
// browser's native dialogs on web while keeping the native
// experience on mobile.

interface AlertButton {
    text: string
    style?: 'default' | 'cancel' | 'destructive'
    onPress?: () => void | Promise<void>
}

/**
 * Show an alert (info or error). Works on both web and mobile.
 *
 * @example
 * showAlert('Login failed', 'Invalid email or password')
 */
export function showAlert(title: string, message?: string): void {
    if (Platform.OS === 'web') {
        // Use native browser alert — always shows
        const text = message ? `${title}\n\n${message}` : title
        window.alert(text)
    } else {
        Alert.alert(title, message)
    }
}

/**
 * Show a confirmation dialog with custom buttons. Works on both
 * web and mobile.
 *
 * @example
 * showConfirm(
 *   'Log out',
 *   'Are you sure you want to log out?',
 *   [
 *     { text: 'Cancel', style: 'cancel' },
 *     { text: 'Log out', style: 'destructive', onPress: handleLogout }
 *   ]
 * )
 */
export function showConfirm(
    title: string,
    message: string,
    buttons: AlertButton[],
): void {
    if (Platform.OS === 'web') {
        // On web, we only have OK/Cancel via window.confirm
        // Find the "destructive" or non-cancel button — that's the action
        const confirmBtn = buttons.find(b => b.style !== 'cancel')
        const cancelBtn = buttons.find(b => b.style === 'cancel')

        const text = message ? `${title}\n\n${message}` : title
        const ok = window.confirm(text)

        if (ok && confirmBtn?.onPress) {
            confirmBtn.onPress()
        } else if (!ok && cancelBtn?.onPress) {
            cancelBtn.onPress()
        }
    } else {
        Alert.alert(title, message, buttons)
    }
}

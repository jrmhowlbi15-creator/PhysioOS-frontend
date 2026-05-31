import React, { createContext, useContext, useRef, useState, useCallback } from 'react'
import { BottomSheetModal, BottomSheetModalProvider, BottomSheetBackdrop, BottomSheetView } from '@gorhom/bottom-sheet'
import { BottomSheetBackdropProps } from '@gorhom/bottom-sheet'
import { Colors } from '../../theme'
import { useHaptics } from '../../hooks/useHaptics'

interface BottomSheetContextValue {
  showSheet: (content: React.ReactNode, options?: ShowSheetOptions) => void
  hideSheet: () => void
}

interface ShowSheetOptions {
  /**
   * Snap points. Use percentages (e.g., '60%') or pixel values (e.g., 300).
   * Default: ['auto'] which sizes to content.
   */
  snapPoints?: (string | number)[]
  /**
   * Whether tapping the backdrop dismisses the sheet. Default true.
   */
  dismissible?: boolean
}

const BottomSheetContext = createContext<BottomSheetContextValue | null>(null)

export const BottomSheetProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const sheetRef = useRef<BottomSheetModal>(null)
  const [content, setContent] = useState<React.ReactNode>(null)
  const [snapPoints, setSnapPoints] = useState<(string | number)[]>(['auto'])
  const [dismissible, setDismissible] = useState(true)
  const haptics = useHaptics()

  const showSheet = useCallback((c: React.ReactNode, options?: ShowSheetOptions) => {
    setContent(c)
    setSnapPoints(options?.snapPoints ?? ['auto'])
    setDismissible(options?.dismissible ?? true)
    requestAnimationFrame(() => {
      sheetRef.current?.present()
      haptics.trigger('light')
    })
  }, [haptics])

  const hideSheet = useCallback(() => {
    sheetRef.current?.dismiss()
  }, [])

  const renderBackdrop = useCallback(
    (props: BottomSheetBackdropProps) => (
      <BottomSheetBackdrop
        {...props}
        appearsOnIndex={0}
        disappearsOnIndex={-1}
        opacity={0.55}
        pressBehavior={dismissible ? 'close' : 'none'}
      />
    ),
    [dismissible]
  )

  return (
    <BottomSheetContext.Provider value={{ showSheet, hideSheet }}>
      <BottomSheetModalProvider>
        {children}
        <BottomSheetModal
          ref={sheetRef}
          snapPoints={snapPoints}
          enableDynamicSizing={snapPoints[0] === 'auto'}
          enablePanDownToClose={dismissible}
          backdropComponent={renderBackdrop}
          handleIndicatorStyle={{ backgroundColor: Colors.n200, width: 36, height: 4 }}
          backgroundStyle={{ backgroundColor: Colors.white, borderTopLeftRadius: 24, borderTopRightRadius: 24 }}
          onDismiss={() => setContent(null)}
        >
          <BottomSheetView>{content}</BottomSheetView>
        </BottomSheetModal>
      </BottomSheetModalProvider>
    </BottomSheetContext.Provider>
  )
}

export function useBottomSheet() {
  const ctx = useContext(BottomSheetContext)
  if (!ctx) throw new Error('useBottomSheet must be used within BottomSheetProvider')
  return ctx
}

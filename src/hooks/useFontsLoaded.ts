import {
  useFonts,
  DMSans_400Regular,
  DMSans_500Medium,
} from '@expo-google-fonts/dm-sans'

export function useFontsLoaded() {
  const [loaded, error] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
  })

  return { loaded, error }
}

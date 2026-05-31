import React from 'react'
import { Text } from 'react-native'
import { ScreenContainer, HeaderTitle } from '../../src/components/layout'

export default function PhysioLibraryScreen() {
  return (
    <ScreenContainer topBackground="navy">
      <HeaderTitle title="Library" subtitle="Exercise library" />
      <Text style={{ padding: 20 }}>Library placeholder</Text>
    </ScreenContainer>
  )
}

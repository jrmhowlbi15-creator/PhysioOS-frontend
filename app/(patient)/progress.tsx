import React from 'react'
import { Text } from 'react-native'
import { ScreenContainer, HeaderTitle } from '../../src/components/layout'

export default function PatientProgressScreen() {
  return (
    <ScreenContainer topBackground="navy">
      <HeaderTitle title="Progress" subtitle="Track your recovery" />
      <Text style={{ padding: 20 }}>Progress placeholder</Text>
    </ScreenContainer>
  )
}

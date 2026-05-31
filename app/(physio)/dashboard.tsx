import React from 'react'
import { Text } from 'react-native'
import { ScreenContainer, HeaderTitle } from '../../src/components/layout'

export default function PhysioDashboardScreen() {
  return (
    <ScreenContainer topBackground="navy">
      <HeaderTitle title="Dashboard" subtitle="Overview" />
      <Text style={{ padding: 20 }}>Dashboard placeholder</Text>
    </ScreenContainer>
  )
}

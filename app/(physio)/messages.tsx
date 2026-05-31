import React from 'react'
import { Text } from 'react-native'
import { ScreenContainer, HeaderTitle } from '../../src/components/layout'

export default function PhysioMessagesScreen() {
  return (
    <ScreenContainer topBackground="navy">
      <HeaderTitle title="Messages" subtitle="Patient communications" />
      <Text style={{ padding: 20 }}>Messages placeholder</Text>
    </ScreenContainer>
  )
}

import React from 'react'
import { Text } from 'react-native'
import { ScreenContainer, HeaderTitle } from '../../src/components/layout'

export default function PatientMessagesScreen() {
  return (
    <ScreenContainer topBackground="navy">
      <HeaderTitle title="Messages" subtitle="Chat with your physiotherapist" />
      <Text style={{ padding: 20 }}>Messages placeholder</Text>
    </ScreenContainer>
  )
}

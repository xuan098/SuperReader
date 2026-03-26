import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { BookshelfScreen } from '../ui/screens/BookshelfScreen';
import { ReaderScreen } from '../ui/screens/ReaderScreen';

export type RootStackParamList = {
  Bookshelf: undefined;
  Reader: { bookId: string };
};

const Stack = createNativeStackNavigator<RootStackParamList>();

export const AppNavigator: React.FC = () => {
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="Bookshelf"
        screenOptions={{
          headerShown: false,
        }}
      >
        <Stack.Screen name="Bookshelf" component={BookshelfScreen} />
        <Stack.Screen name="Reader" component={ReaderScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
};
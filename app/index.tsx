import React from 'react';
import { useClipStore } from '../src/store/clipStore';
import HomeScreen from '../src/screens/HomeScreen';
import OnboardingScreen from '../src/screens/OnboardingScreen';

export default function Index() {
  const { settings } = useClipStore();

  // If first launch, show onboarding, otherwise show home
  return settings.isFirstLaunch ? <OnboardingScreen /> : <HomeScreen />;
}
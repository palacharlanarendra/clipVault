import React, { useState } from 'react';
import {
  View,
  StyleSheet,
  Dimensions,
  ScrollView,
  Image,
} from 'react-native';
import {
  Text,
  Button,
  Card,
  useTheme,
} from 'react-native-paper';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useClipStore } from '../store/clipStore';

const { width } = Dimensions.get('window');

interface OnboardingSlide {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  icon: string;
}

const slides: OnboardingSlide[] = [
  {
    id: 1,
    title: 'Privacy First',
    subtitle: '100% Offline & Secure',
    description: 'Your clipboard history stays on your device. No cloud sync, no data collection, complete privacy.',
    icon: '🔒',
  },
  {
    id: 2,
    title: 'Always Available',
    subtitle: 'Works Completely Offline',
    description: 'Access your clipboard history anytime, anywhere. No internet required, lightning fast performance.',
    icon: '⚡',
  },
  {
    id: 3,
    title: 'Easy Access',
    subtitle: 'Smart & Simple',
    description: 'Search, pin, and organize your clips. Automatic detection with manual control when you need it.',
    icon: '✨',
  },
];

export default function OnboardingScreen() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const theme = useTheme();
  const { updateSettings } = useClipStore();

  const handleNext = () => {
    if (currentSlide < slides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    }
  };

  const handlePrevious = () => {
    if (currentSlide > 0) {
      setCurrentSlide(currentSlide - 1);
    }
  };

  const handleGetStarted = () => {
    updateSettings({ isFirstLaunch: false });
    router.replace('/');
  };

  const renderSlide = (slide: OnboardingSlide) => (
    <View style={[styles.slide, { width }]} key={slide.id}>
      <Card style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Card.Content style={styles.cardContent}>
          <Text style={styles.icon}>{slide.icon}</Text>
          <Text variant="headlineMedium" style={[styles.title, { color: theme.colors.primary }]}>
            {slide.title}
          </Text>
          <Text variant="titleMedium" style={[styles.subtitle, { color: theme.colors.secondary }]}>
            {slide.subtitle}
          </Text>
          <Text variant="bodyLarge" style={[styles.description, { color: theme.colors.onSurface }]}>
            {slide.description}
          </Text>
        </Card.Content>
      </Card>
    </View>
  );

  const renderDots = () => (
    <View style={styles.dotsContainer}>
      {slides.map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            {
              backgroundColor: index === currentSlide 
                ? theme.colors.primary 
                : theme.colors.outline,
            },
          ]}
        />
      ))}
    </View>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(event) => {
          const slideIndex = Math.round(event.nativeEvent.contentOffset.x / width);
          setCurrentSlide(slideIndex);
        }}
        contentOffset={{ x: currentSlide * width, y: 0 }}
      >
        {slides.map(renderSlide)}
      </ScrollView>

      {renderDots()}

      <View style={styles.buttonContainer}>
        <View style={styles.buttonRow}>
          {currentSlide > 0 && (
            <Button
              mode="outlined"
              onPress={handlePrevious}
              style={styles.button}
            >
              Previous
            </Button>
          )}
          
          <View style={styles.buttonSpacer} />
          
          {currentSlide < slides.length - 1 ? (
            <Button
              mode="contained"
              onPress={handleNext}
              style={styles.button}
            >
              Next
            </Button>
          ) : (
            <Button
              mode="contained"
              onPress={handleGetStarted}
              style={[styles.button, styles.getStartedButton]}
            >
              Get Started
            </Button>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  slide: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    maxWidth: 350,
    elevation: 4,
    borderRadius: 16,
  },
  cardContent: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 20,
  },
  icon: {
    fontSize: 80,
    marginBottom: 20,
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
    fontWeight: 'bold',
  },
  subtitle: {
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    textAlign: 'center',
    lineHeight: 24,
  },
  dotsContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  buttonContainer: {
    paddingHorizontal: 20,
    paddingBottom: 20,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  button: {
    minWidth: 100,
  },
  buttonSpacer: {
    flex: 1,
  },
  getStartedButton: {
    minWidth: 140,
  },
});
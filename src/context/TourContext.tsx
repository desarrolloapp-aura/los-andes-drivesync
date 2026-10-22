import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useRouter } from 'expo-router';

interface TourContextType {
  currentStep: number;
  hasCompletedTour: boolean;
  startTour: () => void;
  nextStep: () => void;
  skipTour: () => void;
}

const TourContext = createContext<TourContextType>({
  currentStep: 0,
  hasCompletedTour: true,
  startTour: () => {},
  nextStep: () => {},
  skipTour: () => {},
});

export const TourProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [hasCompletedTour, setHasCompletedTour] = useState(true); // Default true until loaded
  const router = useRouter();

  useEffect(() => {
    const loadTourState = async () => {
      try {
        const completed = await AsyncStorage.getItem('@tour_completed');
        if (completed === null) {
          // First time user, they haven't completed the tour
          setHasCompletedTour(false);
          setCurrentStep(1); // Start at step 1 automatically when they reach sync-setup
        } else {
          setHasCompletedTour(true);
        }
      } catch (error) {
        console.error('Error loading tour state:', error);
      }
    };
    loadTourState();
  }, []);

  const startTour = () => {
    setHasCompletedTour(false);
    setCurrentStep(1);
    AsyncStorage.removeItem('@tour_completed');
  };

  const nextStep = () => {
    if (currentStep === 1) {
      setCurrentStep(2);
      // Do not force navigation here! Let the user select folders and click the actual App's "Siguiente" button.
    } else if (currentStep === 2) {
      setCurrentStep(3);
      router.push('/(tabs)/files');
    } else if (currentStep === 3) {
      setCurrentStep(4);
      router.push('/(tabs)/search');
    } else if (currentStep === 4) {
      setCurrentStep(5);
      router.push('/(tabs)/updates');
    } else if (currentStep === 5) {
      setCurrentStep(6);
    } else if (currentStep >= 6) {
      skipTour();
    }
  };

  const skipTour = async () => {
    setCurrentStep(0);
    setHasCompletedTour(true);
    await AsyncStorage.setItem('@tour_completed', 'true');
  };

  return (
    <TourContext.Provider value={{ currentStep, hasCompletedTour, startTour, nextStep, skipTour }}>
      {children}
    </TourContext.Provider>
  );
};

export const useTour = () => useContext(TourContext);

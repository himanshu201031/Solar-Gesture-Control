import React, { useState, useCallback } from 'react';
import { Scene } from './components/Scene';
import { GestureCam } from './components/GestureCam';
import { UI } from './components/UI';
import { AppState, PlanetType } from './types';

const INITIAL_STATE: AppState = {
  currentPlanetIndex: 0, // Starts at Sun (or Earth, depending on config)
  isZoomed: false,
  isFastSpin: false,
  gestureName: 'None'
};

// We will skip the Sun (index -1 effectively) for navigation, starting navigation at index 0 (Earth)
// Let's define the planet order for navigation: Earth, Mars, Jupiter, Saturn.
// Sun is just there visually.

export default function App() {
  const [state, setState] = useState<AppState>(INITIAL_STATE);

  // Constants for Planet Navigation
  // 0: Earth, 1: Mars, 2: Jupiter, 3: Saturn
  const TOTAL_NAVIGABLE_PLANETS = 4;

  const handleNextPlanet = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentPlanetIndex: (prev.currentPlanetIndex + 1) % TOTAL_NAVIGABLE_PLANETS
    }));
  }, []);

  const handleZoomIn = useCallback(() => {
    setState(prev => {
      if (prev.isZoomed && prev.isFastSpin) return prev; // No change
      return { ...prev, isZoomed: true, isFastSpin: true };
    });
  }, []);

  const handleReset = useCallback(() => {
    setState(prev => {
      if (!prev.isZoomed && !prev.isFastSpin) return prev; // No change
      return { ...prev, isZoomed: false, isFastSpin: false };
    });
  }, []);

  const handleGestureDetected = useCallback((gesture: string) => {
    setState(prev => ({ ...prev, gestureName: gesture }));

    if (gesture === 'Open Palm') {
      handleNextPlanet();
    } else if (gesture === 'Closed Fist') {
      handleZoomIn();
    } else if (gesture === 'Peace Sign') {
      handleReset();
    }
  }, [handleNextPlanet, handleZoomIn, handleReset]);

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden">
      {/* 3D Scene Layer */}
      <div className="absolute inset-0 z-0">
        <Scene 
          currentPlanetIndex={state.currentPlanetIndex}
          isZoomed={state.isZoomed}
          isFastSpin={state.isFastSpin}
        />
      </div>

      {/* UI Overlay Layer */}
      <div className="absolute inset-0 z-10 pointer-events-none">
        <UI 
          currentPlanetIndex={state.currentPlanetIndex}
          gestureName={state.gestureName}
        />
      </div>

      {/* Camera/Gesture Input Layer (Hidden or Miniaturized) */}
      <div className="absolute bottom-4 right-4 z-20 w-32 h-24 rounded-lg overflow-hidden border border-white/20 shadow-lg bg-black/50 backdrop-blur-sm">
        <GestureCam onGestureDetected={handleGestureDetected} />
      </div>
    </div>
  );
}
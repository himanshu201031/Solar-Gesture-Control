
import React, { useState, useCallback } from 'react';
import { Scene } from './components/Scene';
import { GestureCam } from './components/GestureCam';
import { UI } from './components/UI';
import { AppState, PLANETS } from './types';

const INITIAL_STATE: AppState = {
  currentPlanetIndex: 1, // Starts at Earth (Index 1) usually, but 0 is Sun now
  isZoomed: false,
  isFastSpin: false,
  gestureName: 'None'
};

export default function App() {
  const [state, setState] = useState<AppState>(INITIAL_STATE);
  const [isCameraActive, setIsCameraActive] = useState(false);

  const TOTAL_NAVIGABLE_PLANETS = PLANETS.length;

  const handleNextPlanet = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentPlanetIndex: (prev.currentPlanetIndex + 1) % TOTAL_NAVIGABLE_PLANETS
    }));
  }, [TOTAL_NAVIGABLE_PLANETS]);

  const handlePrevPlanet = useCallback(() => {
    setState(prev => ({
      ...prev,
      currentPlanetIndex: (prev.currentPlanetIndex - 1 + TOTAL_NAVIGABLE_PLANETS) % TOTAL_NAVIGABLE_PLANETS
    }));
  }, [TOTAL_NAVIGABLE_PLANETS]);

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
    } else if (gesture === 'Thumbs Up') {
      handlePrevPlanet();
    } else if (gesture === 'Closed Fist') {
      handleZoomIn();
    } else if (gesture === 'Peace Sign') {
      handleReset();
    }
  }, [handleNextPlanet, handlePrevPlanet, handleZoomIn, handleReset]);

  const toggleCamera = () => {
    setIsCameraActive(prev => {
      const newState = !prev;
      // If turning off, reset gesture state
      if (!newState) {
        setState(s => ({ ...s, gestureName: 'None' }));
      }
      return newState;
    });
  };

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
          isCameraActive={isCameraActive}
          onToggleCamera={toggleCamera}
        />
      </div>

      {/* Camera/Gesture Input Layer */}
      {/* Only render container if camera is active to avoid empty box */}
      {isCameraActive && (
        <div className="absolute bottom-4 right-4 z-20 w-32 h-24 rounded-lg overflow-hidden border border-white/20 shadow-lg bg-black/50 backdrop-blur-sm transition-all duration-500">
          <GestureCam onGestureDetected={handleGestureDetected} />
        </div>
      )}
    </div>
  );
}

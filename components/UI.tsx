import React from 'react';
import { PLANETS } from '../types';

interface UIProps {
  currentPlanetIndex: number;
  gestureName: string;
}

export const UI: React.FC<UIProps> = ({ currentPlanetIndex, gestureName }) => {
  const currentPlanet = PLANETS[currentPlanetIndex];

  return (
    <div className="w-full h-full flex flex-col justify-between p-8">
      {/* Header / Planet Name */}
      <div className="flex flex-col items-center justify-center mt-8">
        <h2 className="text-blue-400 text-sm tracking-[0.3em] font-bold uppercase mb-2 animate-pulse">
          Target Lock
        </h2>
        <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 font-['Orbitron'] tracking-wider drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
          {currentPlanet.name}
        </h1>
        <div className="flex gap-8 mt-4 text-gray-400 font-mono text-sm bg-black/40 px-6 py-2 rounded-full border border-white/10 backdrop-blur-md">
          <span>DIST: {currentPlanet.distance} AU</span>
          <span>SIZE: {currentPlanet.size}x</span>
          <span>TEMP: -{currentPlanet.distance * 2}°C</span>
        </div>
      </div>

      {/* Debug/Status of Gesture */}
      <div className="absolute top-8 right-8 flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${gestureName !== 'None' ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500'}`} />
        <span className="font-mono text-xs uppercase text-gray-400">
          Sensor: {gestureName}
        </span>
      </div>

      {/* Gesture Guide Footer */}
      <div className="flex justify-center mb-8">
        <div className="bg-black/60 backdrop-blur-lg border border-white/20 rounded-2xl p-6 flex flex-col md:flex-row gap-8 shadow-2xl">
          
          <GestureItem 
            active={gestureName === 'Open Palm'}
            icon="🖐️" 
            title="Next Planet" 
            desc="Open Hand"
          />
          
          <div className="w-px bg-white/10 hidden md:block"></div>

          <GestureItem 
            active={gestureName === 'Closed Fist'}
            icon="✊" 
            title="Hyper Speed" 
            desc="Closed Fist"
          />

          <div className="w-px bg-white/10 hidden md:block"></div>

          <GestureItem 
            active={gestureName === 'Peace Sign'}
            icon="✌️" 
            title="Stabilize" 
            desc="Two Fingers"
          />

        </div>
      </div>
    </div>
  );
};

const GestureItem: React.FC<{ active: boolean; icon: string; title: string; desc: string }> = ({ active, icon, title, desc }) => (
  <div className={`flex items-center gap-4 transition-all duration-300 ${active ? 'scale-110 opacity-100' : 'opacity-60'}`}>
    <div className={`text-3xl p-3 rounded-xl ${active ? 'bg-blue-600/50' : 'bg-white/5'}`}>
      {icon}
    </div>
    <div>
      <h3 className={`font-bold text-lg font-['Orbitron'] ${active ? 'text-blue-400' : 'text-white'}`}>{title}</h3>
      <p className="text-xs text-gray-400 uppercase tracking-wider">{desc}</p>
    </div>
  </div>
);

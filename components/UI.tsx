
import React, { useState } from 'react';
import { PLANETS } from '../types';

interface UIProps {
  currentPlanetIndex: number;
  gestureName: string;
  isCameraActive: boolean;
  onToggleCamera: () => void;
}

export const UI: React.FC<UIProps> = ({ currentPlanetIndex, gestureName, isCameraActive, onToggleCamera }) => {
  const currentPlanet = PLANETS[currentPlanetIndex];
  const [showInfoModal, setShowInfoModal] = useState(false);

  return (
    <div className="w-full h-full flex flex-col justify-between p-8 relative">
      {/* Header / Planet Name */}
      <div className="flex flex-col items-center justify-center mt-8 space-y-6">
        {/* Main Title Group */}
        <div className="text-center">
          <h2 className={`text-sm tracking-[0.3em] font-bold uppercase mb-2 transition-colors duration-500 ${isCameraActive ? 'text-green-400 animate-pulse' : 'text-blue-400'}`}>
            {isCameraActive ? 'SYSTEM ONLINE // TRACKING' : 'OBSERVATION MODE'}
          </h2>
          <h1 className="text-6xl md:text-8xl font-black text-transparent bg-clip-text bg-gradient-to-b from-white to-gray-500 font-['Orbitron'] tracking-wider drop-shadow-[0_0_15px_rgba(255,255,255,0.5)]">
            {currentPlanet.name}
          </h1>
        </div>

        {/* Basic Stats Bar */}
        <div className="flex gap-4 md:gap-8 text-gray-400 font-mono text-xs md:text-sm bg-black/40 px-6 py-2 rounded-full border border-white/10 backdrop-blur-md">
          <span>DIST: {currentPlanet.distance} AU</span>
          <span className="text-white/20">|</span>
          <span>SIZE: {currentPlanet.size}x</span>
          <span className="text-white/20">|</span>
          <span>TEMP: {currentPlanet.name === 'Sun' ? '5778°K' : `-${Math.round(currentPlanet.distance * 1.5)}°C`}</span>
        </div>

        {/* More Info Button */}
        <button 
          onClick={() => setShowInfoModal(true)}
          className="group relative px-6 py-2 bg-blue-500/10 border border-blue-400/30 rounded text-blue-300 font-['Rajdhani'] font-bold tracking-widest hover:bg-blue-500/20 hover:border-blue-400/60 transition-all text-sm flex items-center gap-2"
        >
          <span className="w-2 h-2 bg-blue-400 rounded-full animate-pulse"></span>
          SYSTEM ANALYSIS
        </button>
      </div>

      {/* Info Modal Overlay */}
      {showInfoModal && (
        <div className="absolute inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/80 backdrop-blur-md" onClick={() => setShowInfoModal(false)}></div>
          <div className="relative bg-black/90 border border-white/20 p-8 rounded-2xl max-w-2xl w-full shadow-[0_0_50px_rgba(0,100,255,0.2)] transform animate-in fade-in zoom-in duration-300">
            {/* Modal Header */}
            <div className="flex justify-between items-start mb-6 border-b border-white/10 pb-4">
              <div>
                <h3 className="text-3xl font-['Orbitron'] font-bold text-white">{currentPlanet.name}</h3>
                <p className="text-blue-400 text-xs tracking-[0.2em] uppercase">Detailed Planetary Scan</p>
              </div>
              <button 
                onClick={() => setShowInfoModal(false)}
                className="text-gray-500 hover:text-white transition-colors p-2"
              >
                ✕
              </button>
            </div>

            {/* Modal Content Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
               <div className="bg-white/5 p-4 rounded border border-white/5">
                 <h4 className="text-[10px] uppercase text-gray-400 mb-1">Orbital Period</h4>
                 <p className="text-xl font-['Rajdhani'] font-bold text-white">{currentPlanet.orbitalPeriod}</p>
               </div>
               <div className="bg-white/5 p-4 rounded border border-white/5">
                 <h4 className="text-[10px] uppercase text-gray-400 mb-1">Atmosphere</h4>
                 <p className="text-xl font-['Rajdhani'] font-bold text-white">{currentPlanet.atmosphere}</p>
               </div>
               <div className="bg-white/5 p-4 rounded border border-white/5">
                 <h4 className="text-[10px] uppercase text-gray-400 mb-1">Satellites</h4>
                 <p className="text-xl font-['Rajdhani'] font-bold text-white">{currentPlanet.moons}</p>
               </div>
            </div>

            <div className="bg-blue-900/10 p-6 rounded border-l-2 border-blue-500">
               <h4 className="text-xs uppercase text-blue-400 mb-2 font-bold tracking-wider">Description</h4>
               <p className="text-gray-300 font-light leading-relaxed">
                 "{currentPlanet.description}"
               </p>
            </div>
            
            <div className="mt-6 text-center">
              <button 
                onClick={() => setShowInfoModal(false)}
                className="text-xs text-gray-500 hover:text-white transition-colors uppercase tracking-widest"
              >
                Close Data Stream
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Debug/Status of Gesture - Only when Camera Active */}
      {isCameraActive && (
        <div className="absolute top-8 right-8 flex items-center gap-3 animate-in fade-in slide-in-from-right-4 duration-500 z-40">
          <div className={`w-3 h-3 rounded-full ${gestureName !== 'None' ? 'bg-green-500 shadow-[0_0_10px_#22c55e]' : 'bg-red-500'}`} />
          <span className="font-mono text-xs uppercase text-gray-400">
            Sensor: {gestureName}
          </span>
        </div>
      )}

      {/* Footer Area: Gesture Guide OR Control Button */}
      <div className="flex flex-col items-center justify-end mb-8 pointer-events-auto gap-6 z-40">
        
        {/* Toggle Button */}
        <button 
          onClick={onToggleCamera}
          className={`px-8 py-3 rounded-full font-['Orbitron'] font-bold tracking-widest text-sm transition-all duration-300 border backdrop-blur-md shadow-[0_0_20px_rgba(0,0,0,0.5)] 
            ${isCameraActive 
              ? 'bg-red-500/20 border-red-500/50 text-red-200 hover:bg-red-500/40 hover:shadow-[0_0_30px_rgba(220,38,38,0.4)]' 
              : 'bg-blue-500/20 border-blue-500/50 text-blue-200 hover:bg-blue-500/40 hover:shadow-[0_0_30px_rgba(37,99,235,0.4)]'
            }`}
        >
          {isCameraActive ? 'TERMINATE LINK' : 'INITIALIZE NAVIGATION'}
        </button>

        {/* Gesture Guide - Only visible when camera is active */}
        <div className={`transition-all duration-700 ease-in-out overflow-hidden w-full flex justify-center ${isCameraActive ? 'max-h-40 opacity-100 translate-y-0' : 'max-h-0 opacity-0 translate-y-10'}`}>
          <div className="bg-black/60 backdrop-blur-lg border border-white/20 rounded-2xl p-4 md:p-6 flex flex-wrap justify-center gap-4 md:gap-8 shadow-2xl max-w-4xl">
             <GestureItem 
              active={gestureName === 'Thumbs Up'}
              icon="👍" 
              title="Prev" 
              desc="Thumb Up"
            />
            <div className="w-px bg-white/10 hidden md:block"></div>
            <GestureItem 
              active={gestureName === 'Open Palm'}
              icon="🖐️" 
              title="Next" 
              desc="Open Hand"
            />
            <div className="w-px bg-white/10 hidden md:block"></div>
            <GestureItem 
              active={gestureName === 'Closed Fist'}
              icon="✊" 
              title="Zoom" 
              desc="Closed Fist"
            />
            <div className="w-px bg-white/10 hidden md:block"></div>
            <GestureItem 
              active={gestureName === 'Peace Sign'}
              icon="✌️" 
              title="Reset" 
              desc="Two Fingers"
            />
          </div>
        </div>

      </div>
    </div>
  );
};

const GestureItem: React.FC<{ active: boolean; icon: string; title: string; desc: string }> = ({ active, icon, title, desc }) => (
  <div className={`flex items-center gap-3 transition-all duration-300 ${active ? 'scale-110 opacity-100' : 'opacity-60'}`}>
    <div className={`text-2xl md:text-3xl p-2 md:p-3 rounded-xl ${active ? 'bg-blue-600/50' : 'bg-white/5'}`}>
      {icon}
    </div>
    <div>
      <h3 className={`font-bold text-sm md:text-lg font-['Orbitron'] ${active ? 'text-blue-400' : 'text-white'}`}>{title}</h3>
      <p className="text-[10px] md:text-xs text-gray-400 uppercase tracking-wider">{desc}</p>
    </div>
  </div>
);

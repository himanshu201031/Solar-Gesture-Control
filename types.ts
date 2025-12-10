export enum PlanetType {
  Earth = 'Earth',
  Mars = 'Mars',
  Jupiter = 'Jupiter',
  Saturn = 'Saturn'
}

export interface AppState {
  currentPlanetIndex: number;
  isZoomed: boolean;
  isFastSpin: boolean;
  gestureName: string;
}

export interface PlanetConfig {
  name: PlanetType;
  color: string;
  size: number;
  distance: number; // Distance from Sun
  speed: number; // Orbit speed
  rotationSpeed: number; // Self rotation
  texture?: string; // Optional texture URL (using colors for robustness)
  hasRings?: boolean;
}

export const PLANETS: PlanetConfig[] = [
  {
    name: PlanetType.Earth,
    color: '#2b32b2', // Deep Blue
    size: 1,
    distance: 15,
    speed: 0.5,
    rotationSpeed: 0.01
  },
  {
    name: PlanetType.Mars,
    color: '#c0392b', // Red
    size: 0.8,
    distance: 25,
    speed: 0.3,
    rotationSpeed: 0.008
  },
  {
    name: PlanetType.Jupiter,
    color: '#d35400', // Orange/Brown
    size: 3.5,
    distance: 40,
    speed: 0.1,
    rotationSpeed: 0.04
  },
  {
    name: PlanetType.Saturn,
    color: '#f1c40f', // Yellowish
    size: 3,
    distance: 60,
    speed: 0.05,
    rotationSpeed: 0.03,
    hasRings: true
  }
];

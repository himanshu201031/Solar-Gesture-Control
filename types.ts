
export enum PlanetType {
  Sun = 'Sun',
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
  hasRings?: boolean;
  hasClouds?: boolean; // New visual feature
  orbitalPeriod: string;
  atmosphere: string;
  moons: number;
  description: string;
  emissive?: boolean; // For the Sun
}

export const PLANETS: PlanetConfig[] = [
  {
    name: PlanetType.Sun,
    color: '#FDB813',
    size: 15, // Much bigger
    distance: 0,
    speed: 0,
    rotationSpeed: 0.005,
    emissive: true,
    orbitalPeriod: "N/A",
    atmosphere: "Hydrogen / Helium",
    moons: 0,
    description: "The star at the center of our Solar System."
  },
  {
    name: PlanetType.Earth,
    color: '#2E8BC0', // Ocean Blue
    size: 2,
    distance: 30, // Pushed out slightly since Sun is bigger
    speed: 0.5,
    rotationSpeed: 0.01,
    hasClouds: true,
    orbitalPeriod: "365.25 Days",
    atmosphere: "Nitrogen / Oxygen",
    moons: 1,
    description: "The cradle of humanity and the only known world to harbor life."
  },
  {
    name: PlanetType.Mars,
    color: '#E27B58', // Mars Dust Red
    size: 1.6,
    distance: 45,
    speed: 0.3,
    rotationSpeed: 0.008,
    orbitalPeriod: "687 Days",
    atmosphere: "Carbon Dioxide",
    moons: 2,
    description: "The Red Planet, home to the largest volcano in the solar system."
  },
  {
    name: PlanetType.Jupiter,
    color: '#C88B3A', // Gas Giant Striped Brown
    size: 7,
    distance: 70,
    speed: 0.1,
    rotationSpeed: 0.04,
    orbitalPeriod: "11.86 Years",
    atmosphere: "Hydrogen / Helium",
    moons: 95,
    description: "A gas giant with a mass one-thousandth that of the Sun."
  },
  {
    name: PlanetType.Saturn,
    color: '#E4D5B6', // Pale Gold
    size: 6,
    distance: 100,
    speed: 0.05,
    rotationSpeed: 0.03,
    hasRings: true,
    orbitalPeriod: "29.45 Years",
    atmosphere: "Hydrogen / Helium",
    moons: 146,
    description: "Famous for its prominent ring system composed of ice and rock."
  }
];

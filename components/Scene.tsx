import React, { useRef, useMemo, useLayoutEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';
import { PLANETS } from '../types';

interface SceneProps {
  currentPlanetIndex: number;
  isZoomed: boolean;
  isFastSpin: boolean;
}

// Sub-component for rendering a dashed orbit line
const Orbit = ({ radius }: { radius: number }) => {
  const lineRef = useRef<THREE.Line>(null);

  const geometry = useMemo(() => {
    const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, 2 * Math.PI, false, 0);
    const points = curve.getPoints(128);
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [radius]);

  useLayoutEffect(() => {
    if (lineRef.current) {
      lineRef.current.computeLineDistances();
    }
  }, [geometry]);

  return (
    <line ref={lineRef} geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      <lineDashedMaterial 
        color="#ffffff" 
        opacity={0.1} 
        transparent 
        dashSize={0.8} 
        gapSize={0.8} 
      />
    </line>
  );
};

// Internal component to handle camera movement and planet rendering logic
const SolarSystem: React.FC<SceneProps> = ({ currentPlanetIndex, isZoomed, isFastSpin }) => {
  const planetRefs = useRef<(THREE.Mesh | null)[]>([]);
  // Ref to store the current look-at target vector for smooth rotation transitions
  const lookAtTarget = useRef(new THREE.Vector3(0, 0, 0));
  
  useFrame((state, delta) => {
    // Clamp delta to prevent wild jumps on frame drops (e.g. tab switching)
    const dt = Math.min(delta, 0.1);
    const time = state.clock.getElapsedTime();
    
    // 1. Animate Planets
    PLANETS.forEach((planet, index) => {
      const mesh = planetRefs.current[index];
      if (mesh) {
        // Orbit Logic
        const isSelected = index === currentPlanetIndex;
        
        // Base angle calculation
        const angle = time * planet.speed * (isSelected && isFastSpin ? 2.0 : 0.5) + (index * 1337); 
        
        mesh.position.x = Math.cos(angle) * planet.distance;
        mesh.position.z = Math.sin(angle) * planet.distance;

        // Self Rotation Logic
        const rotationSpeedMultiplier = isSelected && isFastSpin ? 5 : 1;
        mesh.rotation.y += planet.rotationSpeed * rotationSpeedMultiplier;
      }
    });

    // 2. Animate Camera
    const targetPlanet = planetRefs.current[currentPlanetIndex];
    if (targetPlanet) {
      const planetConfig = PLANETS[currentPlanetIndex];
      const worldPos = new THREE.Vector3();
      targetPlanet.getWorldPosition(worldPos);

      // Camera Offset Calculation
      // We adjust the offset based on the planet's size so large planets don't fill the entire screen
      // and small planets aren't too tiny.
      const size = planetConfig.size;
      
      let targetOffset: THREE.Vector3;

      if (isZoomed) {
         // Cinematic Close-up "Action" View
         // Lower angle, closer to surface for a dramatic effect
         targetOffset = new THREE.Vector3(0, size * 0.8, size * 2.5);
      } else {
         // Standard "Orbit" View
         // Higher up, further back to see orbit path and surrounding stars
         targetOffset = new THREE.Vector3(0, size * 4.0 + 5.0, size * 8.0 + 10.0);
      }

      const cameraTargetPos = worldPos.clone().add(targetOffset);

      // Smooth Damping Configuration
      // Using exponential decay for frame-rate independent smoothing
      // Formula: value += (target - value) * (1 - exp(-speed * delta))
      
      // Lower damping = heavier/smoother movement (more inertia)
      const positionDamping = 1.8; 
      // Higher damping = snappier tracking (keeps target in center)
      const lookAtDamping = 3.0;

      const posAlpha = 1 - Math.exp(-positionDamping * dt);
      const rotAlpha = 1 - Math.exp(-lookAtDamping * dt);

      // Apply Position Interpolation
      state.camera.position.lerp(cameraTargetPos, posAlpha);
      
      // Apply LookAt Interpolation
      // We interpolate the "look at" point separately. This allows the camera 
      // to turn towards the planet slightly faster than it physically travels there,
      // keeping the subject in frame during the transition.
      lookAtTarget.current.lerp(worldPos, rotAlpha);
      state.camera.lookAt(lookAtTarget.current);
    }
  });

  return (
    <group>
      {/* Sun Light Source */}
      {/* Increased intensity and range to ensure planets are lit even at distance */}
      <pointLight intensity={2} decay={0} distance={0} color="#ffaa00" position={[0,0,0]} />
      <ambientLight intensity={0.05} />

      {/* Sun Mesh */}
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[8, 64, 64]} />
        <meshBasicMaterial color="#FDB813" />
      </mesh>
      
      {/* Sun Glow/Corona Effect */}
      <mesh position={[0,0,0]}>
        <sphereGeometry args={[9, 32, 32]} />
        <meshBasicMaterial color="#ff6600" transparent opacity={0.2} side={THREE.BackSide} />
      </mesh>

      {/* Planets */}
      {PLANETS.map((planet, i) => (
        <group key={planet.name}>
          {/* Orbit Path Visual (Dashed Line) */}
          <Orbit radius={planet.distance} />

          {/* The Planet Mesh */}
          <mesh 
            ref={(el) => (planetRefs.current[i] = el)}
            position={[planet.distance, 0, 0]} 
          >
            <sphereGeometry args={[planet.size, 64, 64]} />
            <meshStandardMaterial 
              color={planet.color} 
              roughness={0.7} 
              metalness={0.2} 
            />
            
            {/* Saturn Rings (Conditional) */}
            {planet.hasRings && (
               <mesh rotation={[-Math.PI / 2.5, 0, 0]}>
                <ringGeometry args={[planet.size * 1.4, planet.size * 2.2, 64]} />
                <meshStandardMaterial color="#C7B478" side={THREE.DoubleSide} opacity={0.8} transparent />
               </mesh>
            )}
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const Scene: React.FC<SceneProps> = (props) => {
  return (
    <Canvas 
      camera={{ position: [0, 30, 60], fov: 60 }} 
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#020205']} />
      <Stars radius={200} depth={50} count={7000} factor={4} saturation={0} fade speed={0.5} />
      <SolarSystem {...props} />
    </Canvas>
  );
};
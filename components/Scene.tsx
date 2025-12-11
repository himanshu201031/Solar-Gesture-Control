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

const Orbit = ({ radius }: { radius: number }) => {
  const lineRef = useRef<THREE.LineLoop>(null);

  const geometry = useMemo(() => {
    if (radius === 0) return null; // Sun has no orbit
    const segments = Math.max(128, Math.floor(radius * 12));
    const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, 2 * Math.PI, false, 0);
    const points = curve.getPoints(segments);
    return new THREE.BufferGeometry().setFromPoints(points);
  }, [radius]);

  useLayoutEffect(() => {
    if (lineRef.current && geometry) {
      lineRef.current.computeLineDistances();
    }
  }, [geometry]);

  if (!geometry) return null;

  return (
    <lineLoop ref={lineRef} geometry={geometry} rotation={[-Math.PI / 2, 0, 0]}>
      <lineDashedMaterial 
        color="#ffffff" 
        opacity={0.15} 
        transparent 
        dashSize={1.0} 
        gapSize={2.0} 
      />
    </lineLoop>
  );
};

const Moons = ({ count, planetSize }: { count: number; planetSize: number }) => {
  const moonRefs = useRef<THREE.Mesh[]>([]);
  
  // Generate static moon config
  const moons = useMemo(() => {
    // Limit visual moons to avoid clutter (e.g. Jupiter has 95, we show 6)
    const visualCount = Math.min(count, 6);
    return Array.from({ length: visualCount }).map((_, i) => ({
      distance: planetSize * 1.5 + (Math.random() * planetSize * 2) + (i * planetSize * 0.5),
      size: planetSize * 0.15 * (0.8 + Math.random() * 0.4),
      speed: 0.5 + Math.random() * 1.5,
      offset: Math.random() * Math.PI * 2,
      inclination: (Math.random() - 0.5) * 0.5 // Slight tilt
    }));
  }, [count, planetSize]);

  useFrame((state) => {
    const time = state.clock.getElapsedTime();
    moonRefs.current.forEach((mesh, i) => {
      if (mesh) {
        const moon = moons[i];
        const angle = time * moon.speed + moon.offset;
        mesh.position.x = Math.cos(angle) * moon.distance;
        mesh.position.z = Math.sin(angle) * moon.distance;
        mesh.position.y = Math.sin(angle) * moon.distance * Math.sin(moon.inclination);
      }
    });
  });

  if (count === 0) return null;

  return (
    <group>
      {moons.map((moon, i) => (
        <mesh 
          key={i} 
          ref={(el) => { if (el) moonRefs.current[i] = el; }}
        >
          <sphereGeometry args={[moon.size, 16, 16]} />
          <meshStandardMaterial color="#cccccc" roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

const SolarSystem: React.FC<SceneProps> = ({ currentPlanetIndex, isZoomed, isFastSpin }) => {
  // We split refs: Group handles Orbit Position, Mesh handles Self Rotation
  const planetGroupRefs = useRef<(THREE.Group | null)[]>([]);
  const planetMeshRefs = useRef<(THREE.Mesh | null)[]>([]);
  const cloudRefs = useRef<(THREE.Mesh | null)[]>([]); 
  const lookAtTarget = useRef(new THREE.Vector3(0, 0, 0));
  
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const time = state.clock.getElapsedTime();
    
    // 1. Animate Planets
    PLANETS.forEach((planet, index) => {
      const group = planetGroupRefs.current[index];
      const mesh = planetMeshRefs.current[index];
      const cloudMesh = cloudRefs.current[index];

      // A. Orbit Logic (Move the Group)
      if (group) {
        const isSelected = index === currentPlanetIndex;
        // Sun (speed 0) stays at 0
        const angle = time * planet.speed * (isSelected && isFastSpin ? 2.0 : 0.5) + (index * 1337); 
        
        if (planet.distance > 0) {
          group.position.x = Math.cos(angle) * planet.distance;
          group.position.z = Math.sin(angle) * planet.distance;
        }
      }

      // B. Rotation Logic (Rotate the Mesh inside the group)
      if (mesh) {
        const rotationSpeedMultiplier = (index === currentPlanetIndex && isFastSpin) ? 5 : 1;
        mesh.rotation.y += planet.rotationSpeed * rotationSpeedMultiplier;
      }

      // C. Cloud Logic (Rotate clouds independent of planet mesh)
      if (cloudMesh && planet.hasClouds) {
        const rotationSpeedMultiplier = (index === currentPlanetIndex && isFastSpin) ? 5 : 1;
        cloudMesh.rotation.y += (planet.rotationSpeed * 1.2) * rotationSpeedMultiplier + 0.002;
      }
    });

    // 2. Animate Camera
    const targetGroup = planetGroupRefs.current[currentPlanetIndex];
    if (targetGroup) {
      const planetConfig = PLANETS[currentPlanetIndex];
      const worldPos = new THREE.Vector3();
      targetGroup.getWorldPosition(worldPos);

      const size = planetConfig.size;
      let targetOffset: THREE.Vector3;

      if (planetConfig.distance === 0) {
        // SUN VIEW
        targetOffset = new THREE.Vector3(0, size * 1.5, size * 3.5);
      } else if (isZoomed) {
         // Cinematic Close-up
         targetOffset = new THREE.Vector3(0, size * 0.8, size * 2.5);
      } else {
         // Standard Orbit View
         targetOffset = new THREE.Vector3(0, size * 4.0 + 5.0, size * 8.0 + 10.0);
      }

      const cameraTargetPos = worldPos.clone().add(targetOffset);

      // Decreased damping for slower, heavier cinematic feel
      const positionDamping = 0.5; // Was 1.8
      const lookAtDamping = 1.2;   // Was 3.0
      
      const posAlpha = 1 - Math.exp(-positionDamping * dt);
      const rotAlpha = 1 - Math.exp(-lookAtDamping * dt);

      state.camera.position.lerp(cameraTargetPos, posAlpha);
      lookAtTarget.current.lerp(worldPos, rotAlpha);
      state.camera.lookAt(lookAtTarget.current);
    }
  });

  return (
    <group>
      <pointLight intensity={2.5} decay={0} distance={0} color="#ffaa00" position={[0,0,0]} />
      <ambientLight intensity={0.1} />

      {PLANETS.map((planet, i) => (
        <group key={planet.name}>
          <Orbit radius={planet.distance} />

          {/* Planet System Group: Handles Orbital Position */}
          <group 
            ref={(el) => (planetGroupRefs.current[i] = el)}
            position={[planet.distance, 0, 0]}
          >
            {/* Planet Body: Handles Self Rotation */}
            <mesh 
              ref={(el) => (planetMeshRefs.current[i] = el)}
            >
              <sphereGeometry args={[planet.size, 64, 64]} />
              {planet.emissive ? (
                <meshBasicMaterial color={planet.color} />
              ) : (
                <meshStandardMaterial 
                  color={planet.color} 
                  roughness={0.7} 
                  metalness={0.2} 
                />
              )}
              
              {/* Saturn Rings (Attached to Planet Body to rotate with tilt/spin if needed, though usually rings are separate. keeping here for simplicity) */}
              {planet.hasRings && (
                <mesh rotation={[-Math.PI / 2.5, 0, 0]}>
                  <ringGeometry args={[planet.size * 1.4, planet.size * 2.2, 128]} />
                  <meshStandardMaterial color="#C7B478" side={THREE.DoubleSide} opacity={0.6} transparent roughness={0.8} />
                </mesh>
              )}
            </mesh>

            {/* Clouds (Independent Rotation) */}
            {planet.hasClouds && (
              <mesh ref={(el) => (cloudRefs.current[i] = el)}>
                <sphereGeometry args={[planet.size * 1.02, 64, 64]} />
                <meshStandardMaterial 
                  color="#ffffff" 
                  transparent 
                  opacity={0.4} 
                  side={THREE.DoubleSide}
                />
              </mesh>
            )}

            {/* Atmosphere Glow */}
            {!planet.emissive && (
              <mesh scale={[1.15, 1.15, 1.15]}>
                  <sphereGeometry args={[planet.size, 32, 32]} />
                  <meshBasicMaterial color={planet.color} transparent opacity={0.15} side={THREE.BackSide} />
              </mesh>
            )}

            {/* Sun Glow */}
            {planet.emissive && (
              <mesh position={[0,0,0]}>
                <sphereGeometry args={[planet.size * 1.2, 32, 32]} />
                <meshBasicMaterial color="#ff6600" transparent opacity={0.3} side={THREE.BackSide} />
              </mesh>
            )}

            {/* Moons System (Orbits around the Planet Group) */}
            <Moons count={planet.moons} planetSize={planet.size} />
          </group>
        </group>
      ))}
    </group>
  );
};

export const Scene: React.FC<SceneProps> = (props) => {
  return (
    <Canvas 
      camera={{ position: [0, 50, 100], fov: 60 }} 
      gl={{ antialias: true }}
    >
      <color attach="background" args={['#020205']} />
      <Stars radius={200} depth={50} count={8000} factor={4} saturation={0} fade speed={0.5} />
      <SolarSystem {...props} />
    </Canvas>
  );
};
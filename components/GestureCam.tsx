import React, { useEffect, useRef, useState } from 'react';

// Define minimal types locally since we aren't importing the module
interface Results {
  multiHandLandmarks: Array<Array<{ x: number; y: number; z: number }>>;
  image: any;
}

declare global {
  interface Window {
    Hands: any;
  }
}

interface GestureCamProps {
  onGestureDetected: (gesture: string) => void;
}

export const GestureCam: React.FC<GestureCamProps> = ({ onGestureDetected }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const lastGestureTimeRef = useRef<number>(0);
  const gestureCooldown = 1000; // 1 second cooldown for "trigger" gestures
  const requestRef = useRef<number>(0);
  const handsRef = useRef<any>(null); // Use any for the Hands instance
  
  // Smoothing buffer
  const gestureBuffer = useRef<string[]>([]);
  const BUFFER_SIZE = 5; // Number of frames to smooth over

  useEffect(() => {
    let mounted = true;

    // 1. Initialize MediaPipe Hands
    if (!window.Hands) {
      console.error("MediaPipe Hands script not loaded");
      return;
    }

    const hands = new window.Hands({
      locateFile: (file: string) => {
        return `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`;
      },
    });

    hands.setOptions({
      maxNumHands: 1,
      modelComplexity: 1,
      minDetectionConfidence: 0.6, // Increased confidence
      minTrackingConfidence: 0.6,
    });

    hands.onResults((results: Results) => {
      if (mounted) onResults(results);
    });
    handsRef.current = hands;

    // 2. Initialize Camera
    const startCamera = async () => {
      try {
        if (!videoRef.current) return;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false
        });

        if (!mounted) {
          stream.getTracks().forEach(track => track.stop());
          return;
        }

        videoRef.current.srcObject = stream;
        
        videoRef.current.onloadeddata = () => {
          if (videoRef.current && mounted) {
            videoRef.current.play().catch(e => console.warn("Video play error:", e));
            setLoading(false);
            requestRef.current = requestAnimationFrame(predictLoop);
          }
        };
      } catch (err) {
        console.error("Error accessing webcam:", err);
        if (mounted) setLoading(false);
      }
    };

    startCamera();

    return () => {
      mounted = false;
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
      if (handsRef.current) handsRef.current.close();
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const predictLoop = async () => {
    if (videoRef.current && handsRef.current && videoRef.current.readyState >= 2) {
      try {
        await handsRef.current.send({ image: videoRef.current });
      } catch (error) {
        // Suppress errors during prediction
      }
    }
    requestRef.current = requestAnimationFrame(predictLoop);
  };

  const getSmoothedGesture = (rawGesture: string): string => {
    // Add new gesture to buffer
    gestureBuffer.current.push(rawGesture);
    if (gestureBuffer.current.length > BUFFER_SIZE) {
      gestureBuffer.current.shift();
    }

    // Count occurrences
    const counts: Record<string, number> = {};
    gestureBuffer.current.forEach(g => {
      counts[g] = (counts[g] || 0) + 1;
    });

    // Find most frequent
    let maxCount = 0;
    let mode = 'None';
    for (const [g, count] of Object.entries(counts)) {
      if (count > maxCount) {
        maxCount = count;
        mode = g;
      }
    }

    // Require majority agreement
    return maxCount >= Math.ceil(BUFFER_SIZE / 2) ? mode : 'None';
  };

  const onResults = (results: Results) => {
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      gestureBuffer.current = []; // Clear buffer on no hands
      onGestureDetected('None');
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    const rawGesture = detectGesture(landmarks);
    const finalGesture = getSmoothedGesture(rawGesture);
    
    const now = Date.now();

    if (finalGesture === 'Open Palm') {
      if (now - lastGestureTimeRef.current > gestureCooldown) {
        onGestureDetected(finalGesture);
        lastGestureTimeRef.current = now;
      }
    } else {
      onGestureDetected(finalGesture);
    }
  };

  const detectGesture = (landmarks: any[]): string => {
    // Landmarks: 0=Wrist
    // Thumb: 1-4
    // Index: 5-8
    // Middle: 9-12
    // Ring: 13-16
    // Pinky: 17-20

    // Helper: Is finger extended?
    // Using simple Y check works well for upright hand
    // Tip (idx 4,8,12,16,20) < PIP (idx 2,6,10,14,18)
    const isFingerExtended = (tipIdx: number, pipIdx: number) => {
      return landmarks[tipIdx].y < landmarks[pipIdx].y;
    };

    const indexUp = isFingerExtended(8, 6);
    const middleUp = isFingerExtended(12, 10);
    const ringUp = isFingerExtended(16, 14);
    const pinkyUp = isFingerExtended(20, 18);
    
    // Thumb is trickier. Check if tip is far from index MCP (5)
    // or if tip.x is "outside" compared to IP.
    // Simple heuristic: Distance from Tip(4) to Pinky MCP(17) > Distance from IP(3) to Pinky MCP(17)
    // This implies extension away from palm.
    const dist = (p1: any, p2: any) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    const thumbUp = dist(landmarks[4], landmarks[17]) > dist(landmarks[3], landmarks[17]);

    const extendedFingersCount = [indexUp, middleUp, ringUp, pinkyUp].filter(Boolean).length;
    const totalExtended = extendedFingersCount + (thumbUp ? 1 : 0);

    // 1. Closed Fist
    // All fingers curled. Thumb can be tucked or close to index.
    if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
      // Check if fingers are truly curled tight (Tip close to wrist or MCP)
      // We accept it as fist if 4 main fingers are down.
      return 'Closed Fist';
    }

    // 2. Peace Sign (Victory)
    // Index and Middle UP. Ring and Pinky DOWN.
    if (indexUp && middleUp && !ringUp && !pinkyUp) {
      return 'Peace Sign';
    }

    // 3. Open Palm
    // All 5 fingers extended.
    // We allow 4 fingers if thumb is questionable, but usually 5.
    if (totalExtended === 5) {
      return 'Open Palm';
    }
    
    // Fallback for "Almost Open" (4 fingers up, thumb maybe hiding)
    if (indexUp && middleUp && ringUp && pinkyUp) {
      return 'Open Palm';
    }

    return 'Unknown';
  };

  return (
    <div className="relative w-full h-full bg-gray-900 flex items-center justify-center">
      {loading && <span className="text-xs text-white absolute animate-pulse">Init Cam...</span>}
      <video 
        ref={videoRef}
        className="w-full h-full object-cover transform -scale-x-100 opacity-60 hover:opacity-100 transition-opacity"
        playsInline
        muted
      />
    </div>
  );
};
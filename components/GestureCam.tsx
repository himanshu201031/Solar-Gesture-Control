import React, { useEffect, useRef, useState } from 'react';

// Define minimal types locally since we aren't importing the module
interface Results {
  multiHandLandmarks: Array<Array<{ x: number; y: number; z: number }>>;
  image: any;
}

declare global {
  interface Window {
    Hands: any;
    drawConnectors: any;
    drawLandmarks: any;
    HAND_CONNECTIONS: any;
  }
}

interface GestureCamProps {
  onGestureDetected: (gesture: string) => void;
}

export const GestureCam: React.FC<GestureCamProps> = ({ onGestureDetected }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const lastGestureTimeRef = useRef<number>(0);
  const gestureCooldown = 1000; 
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
      minDetectionConfidence: 0.7, // High confidence for better precision
      minTrackingConfidence: 0.7,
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
            // Wait a tick to ensure dimensions are ready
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
    // 1. Draw Visual Feedback
    const canvas = canvasRef.current;
    const video = videoRef.current;
    
    if (canvas && video) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        
        ctx.save();
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Note: The video and canvas are both flipped via CSS transform. 
        // We draw normally here, and CSS handles the mirror effect for the user.
        
        if (results.multiHandLandmarks && results.multiHandLandmarks.length > 0) {
          for (const landmarks of results.multiHandLandmarks) {
            // Draw connectors
            if (window.drawConnectors && window.HAND_CONNECTIONS) {
              window.drawConnectors(ctx, landmarks, window.HAND_CONNECTIONS, {
                color: '#00FF00',
                lineWidth: 5
              });
            }
            // Draw landmarks
            if (window.drawLandmarks) {
              window.drawLandmarks(ctx, landmarks, {
                color: '#FF0000',
                lineWidth: 2,
                radius: 4 // Slightly larger radius for visibility
              });
            }
          }
        }
        ctx.restore();
      }
    }

    // 2. Logic Detection
    if (!results.multiHandLandmarks || results.multiHandLandmarks.length === 0) {
      gestureBuffer.current = []; // Clear buffer on no hands
      onGestureDetected('None');
      return;
    }

    const landmarks = results.multiHandLandmarks[0];
    const rawGesture = detectGesture(landmarks);
    const finalGesture = getSmoothedGesture(rawGesture);
    
    const now = Date.now();

    // Debounce state-changing gestures
    if (finalGesture !== 'None' && finalGesture !== 'Unknown') {
      if (now - lastGestureTimeRef.current > gestureCooldown) {
        onGestureDetected(finalGesture);
        lastGestureTimeRef.current = now;
      } else if (finalGesture === 'Closed Fist' || finalGesture === 'Peace Sign') {
         onGestureDetected(finalGesture);
      }
    } else {
       onGestureDetected(finalGesture);
    }
  };

  const detectGesture = (landmarks: any[]): string => {
    const isFingerExtended = (tipIdx: number, pipIdx: number) => {
      return landmarks[tipIdx].y < landmarks[pipIdx].y;
    };

    const indexUp = isFingerExtended(8, 6);
    const middleUp = isFingerExtended(12, 10);
    const ringUp = isFingerExtended(16, 14);
    const pinkyUp = isFingerExtended(20, 18);
    
    const thumbTip = landmarks[4];
    const thumbIP = landmarks[3];
    const thumbMCP = landmarks[2];
    const indexMCP = landmarks[5]; 

    const thumbIsVertical = thumbTip.y < thumbIP.y && thumbIP.y < thumbMCP.y;
    
    const dist = (p1: any, p2: any) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));
    const handScale = dist(landmarks[0], indexMCP); 
    const thumbIndexDist = dist(thumbTip, indexMCP);
    const isThumbExtendedOut = thumbIndexDist > (handScale * 0.4); 

    // 1. Thumbs Up (Previous Planet)
    if (thumbIsVertical && isThumbExtendedOut && !indexUp && !middleUp && !ringUp && !pinkyUp) {
      return 'Thumbs Up';
    }

    // 2. Closed Fist (Zoom)
    if (!indexUp && !middleUp && !ringUp && !pinkyUp) {
       if (!thumbIsVertical || !isThumbExtendedOut) {
         return 'Closed Fist';
       }
    }

    // 3. Peace Sign (Reset)
    if (indexUp && middleUp && !ringUp && !pinkyUp) {
      return 'Peace Sign';
    }

    // 4. Open Palm (Next Planet)
    if (indexUp && middleUp && ringUp && pinkyUp) {
      return 'Open Palm';
    }

    return 'None';
  };

  return (
    <div className="relative w-full h-full bg-gray-900 flex items-center justify-center rounded-lg overflow-hidden border border-white/20">
      {loading && <span className="text-xs text-white absolute animate-pulse z-20">Init Cam...</span>}
      <video 
        ref={videoRef}
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 opacity-60"
        playsInline
        muted
      />
      <canvas 
        ref={canvasRef}
        className="absolute inset-0 w-full h-full object-cover transform -scale-x-100 z-10"
      />
    </div>
  );
};
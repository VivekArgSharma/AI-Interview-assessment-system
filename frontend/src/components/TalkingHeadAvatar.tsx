import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { voiceEngine, VisemeFrame } from '../services/voiceEngine';

interface TalkingHeadAvatarProps {
  isSpeaking: boolean;
  isListening?: boolean;
  className?: string;
}

interface MorphMeshRef {
  mesh: THREE.Mesh;
  dict: Record<string, number>;
}

export const TalkingHeadAvatar: React.FC<TalkingHeadAvatarProps> = ({
  isSpeaking,
  isListening = false,
  className = '',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const visemeRef = useRef<VisemeFrame>({
    amplitude: 0,
    viseme: 'rest',
    isSpeaking: false,
    timestamp: Date.now(),
  });
  const isSpeakingRef = useRef<boolean>(isSpeaking);
  const isListeningRef = useRef<boolean>(isListening);

  useEffect(() => {
    isSpeakingRef.current = isSpeaking;
  }, [isSpeaking]);

  useEffect(() => {
    isListeningRef.current = isListening;
  }, [isListening]);

  useEffect(() => {
    const unsub = voiceEngine.subscribeViseme((frame) => {
      visemeRef.current = frame;
    });
    return () => {
      unsub();
    };
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 240;
    const height = container.clientHeight || 135;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(28, width / height, 0.05, 50);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // Realistic studio environment lighting for PBR skin, eyes, and hair
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const ambientLight = new THREE.AmbientLight(0xffffff, 0.45);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(1.2, 1.8, 2.2);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe0e7ff, 0.65);
    fillLight.position.set(-1.5, 0.9, 1.6);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x818cf8, 0.95);
    rimLight.position.set(0, 1.4, -2.0);
    scene.add(rimLight);

    const morphMeshes: MorphMeshRef[] = [];
    let headBone: THREE.Object3D | null = null;
    let neckBone: THREE.Object3D | null = null;
    let spineBone: THREE.Object3D | null = null;

    // Default framing before model loads
    camera.position.set(0, 1.56, 0.68);
    camera.lookAt(0, 1.54, 0);

    const loader = new GLTFLoader();
    let disposed = false;

    loader.load(
      '/models/interviewer.glb',
      (gltf) => {
        if (disposed) return;
        const model = gltf.scene;
        scene.add(model);

        model.traverse((obj: any) => {
          if (obj.isMesh && obj.morphTargetDictionary && obj.morphTargetInfluences) {
            morphMeshes.push({
              mesh: obj,
              dict: obj.morphTargetDictionary,
            });
          }
          if (obj.isBone) {
            const n = (obj.name || '').toLowerCase();
            if (!headBone && (n === 'head' || n.endsWith('head'))) {
              headBone = obj;
            } else if (!neckBone && (n === 'neck' || n.endsWith('neck'))) {
              neckBone = obj;
            } else if (!spineBone && (n === 'spine2' || n === 'spine1' || n === 'spine')) {
              spineBone = obj;
            }
          }
        });

        // Auto-frame camera directly on the head & upper shoulders
        model.updateMatrixWorld(true);
        if (headBone) {
          const headPos = new THREE.Vector3();
          (headBone as THREE.Object3D).getWorldPosition(headPos);
          camera.position.set(headPos.x, headPos.y + 0.03, headPos.z + 0.62);
          camera.lookAt(headPos.x, headPos.y + 0.01, headPos.z);
        } else {
          const box = new THREE.Box3().setFromObject(model);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          const eyeY = box.max.y - size.y * 0.14;
          camera.position.set(center.x, eyeY, center.z + 0.65);
          camera.lookAt(center.x, eyeY - 0.02, center.z);
        }

        setIsLoaded(true);
      },
      undefined,
      (err) => {
        console.warn('Failed to load /models/interviewer.glb:', err);
      }
    );

    const setMorph = (name: string, value: number) => {
      for (const { mesh, dict } of morphMeshes) {
        const idx = dict[name];
        if (idx !== undefined && mesh.morphTargetInfluences) {
          mesh.morphTargetInfluences[idx] = value;
        }
      }
    };

    const lerpMorph = (name: string, target: number, alpha: number) => {
      for (const { mesh, dict } of morphMeshes) {
        const idx = dict[name];
        if (idx !== undefined && mesh.morphTargetInfluences) {
          mesh.morphTargetInfluences[idx] = THREE.MathUtils.lerp(
            mesh.morphTargetInfluences[idx],
            target,
            alpha
          );
        }
      }
    };

    let animId: number | null = null;
    let nextBlinkTime = 1.8;
    let blinkProgress = 0;
    const clock = new THREE.Clock();

    const baseHeadRot = new THREE.Euler();
    let capturedBaseRot = false;

    const animate = () => {
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      const v = visemeRef.current;
      const speakingActive = v.isSpeaking || isSpeakingRef.current;
      // Allow amplitude to drop all the way to 0 so lips close naturally between syllables!
      const amp = speakingActive ? Math.max(0, Math.min(1, v.amplitude)) : 0;

      // Viseme targets (avoid stacking viseme_aa + jawOpen too high; keep openings natural)
      let sil = 0;
      let pp = 0;
      let aa = 0;
      let ee = 0;
      let oh = 0;
      let oo = 0;
      let th = 0;
      let jaw = 0;
      let funnel = 0;

      if (speakingActive && amp > 0.04) {
        switch (v.viseme) {
          case 'aa':
            aa = amp * 0.62;
            jaw = amp * 0.18;
            break;
          case 'ee':
            ee = amp * 0.65;
            jaw = amp * 0.08;
            break;
          case 'oh':
            oh = amp * 0.62;
            jaw = amp * 0.14;
            funnel = amp * 0.32;
            break;
          case 'oo':
            oo = amp * 0.65;
            jaw = amp * 0.06;
            funnel = amp * 0.45;
            break;
          case 'th':
            th = amp * 0.55;
            jaw = amp * 0.08;
            break;
          case 'pp':
            pp = 0.75;
            jaw = 0;
            break;
          default:
            sil = 0.6;
            jaw = 0;
        }
      } else {
        sil = 0.8;
        pp = v.viseme === 'pp' ? 0.55 : 0;
      }

      const lipAlpha = Math.min(1, dt * 24);
      lerpMorph('viseme_sil', sil, lipAlpha);
      lerpMorph('viseme_PP', pp, lipAlpha);
      lerpMorph('viseme_aa', aa, lipAlpha);
      lerpMorph('viseme_E', ee, lipAlpha);
      lerpMorph('viseme_O', oh, lipAlpha);
      lerpMorph('viseme_U', oo, lipAlpha);
      lerpMorph('viseme_TH', th, lipAlpha);
      lerpMorph('jawOpen', jaw, lipAlpha);
      lerpMorph('mouthOpen', jaw * 0.5, lipAlpha);
      lerpMorph('mouthClose', pp * 0.65, lipAlpha);
      lerpMorph('mouthFunnel', funnel, lipAlpha);
      lerpMorph('mouthPucker', oo * 0.45, lipAlpha);

      // Subtle warm professional smile
      const smileTarget = speakingActive ? 0.16 : 0.24;
      lerpMorph('mouthSmileLeft', smileTarget, dt * 4);
      lerpMorph('mouthSmileRight', smileTarget, dt * 4);
      lerpMorph('browInnerUp', speakingActive ? amp * 0.25 : 0.04, dt * 6);

      // Natural eye blinking
      if (elapsed > nextBlinkTime) {
        blinkProgress += dt * 10.5;
        if (blinkProgress >= Math.PI) {
          blinkProgress = 0;
          nextBlinkTime = elapsed + 2.6 + Math.random() * 2.8;
        }
      }
      const blinkVal = Math.sin(blinkProgress);
      setMorph('eyeBlinkLeft', blinkVal);
      setMorph('eyeBlinkRight', blinkVal);

      // Natural head micro-motion & attentive listening nod
      if (headBone) {
        if (!capturedBaseRot) {
          baseHeadRot.copy(headBone.rotation);
          capturedBaseRot = true;
        }
        const swayY = Math.sin(elapsed * 0.8) * 0.045;
        const tiltZ = Math.sin(elapsed * 0.55) * 0.025;
        const nodX = speakingActive
          ? Math.sin(elapsed * 3.4) * 0.03 * amp
          : isListeningRef.current
          ? Math.sin(elapsed * 1.3) * 0.035
          : Math.sin(elapsed * 0.7) * 0.015;

        headBone.rotation.y = THREE.MathUtils.lerp(headBone.rotation.y, baseHeadRot.y + swayY, dt * 4);
        headBone.rotation.z = THREE.MathUtils.lerp(headBone.rotation.z, baseHeadRot.z + tiltZ, dt * 4);
        headBone.rotation.x = THREE.MathUtils.lerp(headBone.rotation.x, baseHeadRot.x + nodX, dt * 5);
      }

      if (spineBone) {
        spineBone.rotation.x = Math.sin(elapsed * 1.4) * 0.012;
      }

      renderer.render(scene, camera);
      animId = requestAnimationFrame(animate);
    };

    animId = requestAnimationFrame(animate);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width: w, height: h } = entry.contentRect;
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    ro.observe(container);

    return () => {
      disposed = true;
      if (animId) cancelAnimationFrame(animId);
      ro.disconnect();
      pmrem.dispose();
      envTex.dispose();
      renderer.dispose();
    };
  }, []);

  return (
    <div className={`w-full h-full relative overflow-hidden ${className}`}>
      <div
        ref={containerRef}
        className="w-full h-full"
        aria-label="3D Female AI Interviewer"
      />
      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-slate-900/60 text-[10px] font-medium text-indigo-200">
          Loading 3D Avatar...
        </div>
      )}
    </div>
  );
};

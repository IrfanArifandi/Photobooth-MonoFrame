import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { getFrameById } from '../lib/templates';
import { buildPlaceholderTexture, buildTemplateTexture } from '../lib/stripTextures';
import type { StripTemplate } from '../types';

export interface VortexCardItem {
  instanceId: string;
  template: StripTemplate;
}

interface VortexSceneProps {
  items: VortexCardItem[];
  scrollProgress: number;
  selectedInstanceId: string | null;
  hoveredInstanceId: string | null;
  isVisible: boolean;
  isMobile: boolean;
  onHover: (instanceId: string | null) => void;
  onSelect: (instanceId: string) => void;
  onContextLost: () => void;
}

function easeDetach(t: number): number {
  const x = THREE.MathUtils.clamp(t, 0, 1);
  return 1 - Math.pow(1 - x, 3.2);
}

function createCurvedStripGeometry(
  width: number,
  height: number,
  curveRadius: number,
): THREE.BufferGeometry {
  const geom = new THREE.PlaneGeometry(width, height, 18, 4);
  const pos = geom.attributes.position as THREE.BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const angle = x / curveRadius;
    const curvedX = Math.sin(angle) * curveRadius;
    const curvedZ = (Math.cos(angle) - 1) * curveRadius;
    pos.setX(i, curvedX);
    pos.setZ(i, curvedZ);
  }
  geom.computeVertexNormals();
  return geom;
}

interface CardSlotData {
  item: VortexCardItem;
  baseAngle: number;
  radius: number;
  baseZ: number;
  tiltZ: number;
}

function SpiralCard({
  data,
  index,
  total,
  scrollRef,
  selectedInstanceId,
  hoveredInstanceId,
  textureMap,
  onHover,
  onSelect,
}: {
  data: CardSlotData;
  index: number;
  total: number;
  scrollRef: React.MutableRefObject<number>;
  selectedInstanceId: string | null;
  hoveredInstanceId: string | null;
  textureMap: Record<string, THREE.CanvasTexture>;
  onHover: (instanceId: string | null) => void;
  onSelect: (instanceId: string) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.MeshStandardMaterial>(null);
  const detachProgressRef = useRef(0);
  const hoverAmountRef = useRef(0);

  const frame = useMemo(
    () => getFrameById(data.item.template.defaultFrameId),
    [data.item.template.defaultFrameId],
  );

  const fallbackTex = useMemo(
    () => buildPlaceholderTexture(frame.bg, frame.border),
    [frame.bg, frame.border],
  );

  useEffect(() => () => fallbackTex.dispose(), [fallbackTex]);

  const texture = textureMap[data.item.template.id] ?? fallbackTex;

  // Exact 9:16 portrait proportion matching all 3 folder templates
  const width = 1.92;
  const height = width * (16 / 9);
  const geometry = useMemo(() => createCurvedStripGeometry(width, height, 3.8), [width, height]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  const targetPos = useMemo(() => new THREE.Vector3(), []);
  const targetRot = useMemo(() => new THREE.Euler(), []);

  useFrame((state, delta) => {
    const mesh = meshRef.current;
    const mat = materialRef.current;
    if (!mesh || !mat) return;

    const dt = Math.min(delta, 0.05);
    const t = state.clock.getElapsedTime();
    const scroll = scrollRef.current;

    const isSelected = selectedInstanceId === data.item.instanceId;
    const hasSelection = selectedInstanceId !== null;
    const isHovered = hoveredInstanceId === data.item.instanceId && !hasSelection;

    const detachSpeed = dt / 0.7;
    detachProgressRef.current = THREE.MathUtils.clamp(
      detachProgressRef.current + (isSelected ? detachSpeed : -detachSpeed * 1.15),
      0,
      1,
    );
    const detachEased = easeDetach(detachProgressRef.current);

    hoverAmountRef.current = THREE.MathUtils.lerp(
      hoverAmountRef.current,
      isHovered ? 1 : 0,
      Math.min(1, dt * 10),
    );

    const depthSpan = 15.5;
    const wrapped = (data.baseZ + scroll * 11.5 + t * 0.24) % depthSpan;
    const z = -14.2 + (wrapped < 0 ? wrapped + depthSpan : wrapped);
    const normDepth = THREE.MathUtils.clamp((z + 14.2) / depthSpan, 0, 1);

    const spiralSpin = data.baseAngle + scroll * 1.9 + t * 0.085;
    const radialScale = THREE.MathUtils.lerp(0.32, 1.15, Math.pow(normDepth, 0.88));
    const liftOffset = hoverAmountRef.current * 0.55;
    const effectiveRadius = data.radius * radialScale - liftOffset * 0.28;

    const spiralX = Math.cos(spiralSpin) * effectiveRadius;
    const spiralY = Math.sin(spiralSpin) * effectiveRadius * 0.72 + 0.42 + liftOffset * 0.16;
    const spiralScale =
      THREE.MathUtils.lerp(0.42, 0.98, normDepth) * (1 + hoverAmountRef.current * 0.09);

    const detachedX = state.viewport.width > 6 ? -1.35 : 0;
    const detachedY = 0.25;
    const detachedZ = 2.85;

    targetPos.set(
      THREE.MathUtils.lerp(spiralX, detachedX, detachEased),
      THREE.MathUtils.lerp(spiralY, detachedY, detachEased),
      THREE.MathUtils.lerp(z, detachedZ, detachEased),
    );
    mesh.position.copy(targetPos);

    const faceInwardY = -Math.cos(spiralSpin) * 0.48;
    const faceInwardX = Math.sin(spiralSpin) * 0.24;
    targetRot.set(
      THREE.MathUtils.lerp(faceInwardX, 0, detachEased),
      THREE.MathUtils.lerp(faceInwardY, 0.04, detachEased),
      THREE.MathUtils.lerp(data.tiltZ + Math.sin(t * 0.6 + index) * 0.025, 0, detachEased),
    );
    mesh.rotation.copy(targetRot);

    const finalScale = THREE.MathUtils.lerp(spiralScale, 1.05, detachEased);
    mesh.scale.setScalar(finalScale);

    const baseOpacity =
      THREE.MathUtils.smoothstep(normDepth, 0.02, 0.18) *
      THREE.MathUtils.lerp(0.62, 1, Math.pow(normDepth, 0.75));
    const dimFactor = hasSelection && !isSelected ? 0.2 : 1;
    const targetOpacity = THREE.MathUtils.lerp(baseOpacity * dimFactor, 1, detachEased);

    const nearFade = z > 0.2 ? THREE.MathUtils.clamp((1.6 - z) / 1.4, 0, 1) : 1;
    mat.opacity = targetOpacity * (isSelected ? 1 : nearFade);

    const emissiveStrength = isSelected
      ? 0.34
      : isHovered
        ? 0.38
        : THREE.MathUtils.lerp(0.14, 0.26, normDepth) + (index / total) * 0.02;
    mat.emissiveIntensity = emissiveStrength;
  });

  return (
    <mesh
      ref={meshRef}
      geometry={geometry}
      onPointerOver={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'pointer';
        onHover(data.item.instanceId);
      }}
      onPointerOut={(e) => {
        e.stopPropagation();
        document.body.style.cursor = 'auto';
        onHover(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(data.item.instanceId);
      }}
    >
      <meshStandardMaterial
        ref={materialRef}
        map={texture}
        roughness={0.48}
        metalness={0.04}
        transparent
        side={THREE.DoubleSide}
        emissive="#FFFFFF"
        emissiveMap={texture}
        emissiveIntensity={0.2}
      />
    </mesh>
  );
}

function FlashLightCore() {
  const outerHaloRef = useRef<THREE.Sprite>(null);
  const innerHaloRef = useRef<THREE.Sprite>(null);

  const glowTexture = useMemo(() => {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
      g.addColorStop(0, 'rgba(255, 250, 232, 1)');
      g.addColorStop(0.16, 'rgba(255, 241, 201, 0.85)');
      g.addColorStop(0.4, 'rgba(255, 241, 201, 0.26)');
      g.addColorStop(0.72, 'rgba(255, 241, 201, 0.06)');
      g.addColorStop(1, 'rgba(255, 241, 201, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }, []);

  useEffect(() => () => glowTexture.dispose(), [glowTexture]);

  useFrame((state) => {
    const pulse = 1 + Math.sin(state.clock.getElapsedTime() * 1.35) * 0.06;
    if (outerHaloRef.current) {
      outerHaloRef.current.scale.set(12.5 * pulse, 12.5 * pulse, 1);
    }
    if (innerHaloRef.current) {
      innerHaloRef.current.scale.set(2.4 * pulse, 2.4 * pulse, 1);
    }
  });

  return (
    <group position={[0, 0.42, -14.8]}>
      <sprite ref={outerHaloRef} renderOrder={-2}>
        <spriteMaterial
          map={glowTexture}
          transparent
          opacity={0.62}
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <sprite ref={innerHaloRef} renderOrder={-1}>
        <spriteMaterial
          map={glowTexture}
          transparent
          opacity={0.95}
          depthWrite={false}
          fog={false}
          blending={THREE.AdditiveBlending}
        />
      </sprite>
      <pointLight color="#FFF1C9" intensity={68} distance={32} decay={1.4} />
    </group>
  );
}

function CameraRig({
  scrollRef,
  selectedInstanceId,
  isMobile,
}: {
  scrollRef: React.MutableRefObject<number>;
  selectedInstanceId: string | null;
  isMobile: boolean;
}) {
  const { camera, pointer } = useThree();

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05);
    const restZ = isMobile ? 8.8 : 7.8;
    const targetZ = selectedInstanceId ? restZ : restZ - scrollRef.current * 2.5;
    const targetX = selectedInstanceId ? 0 : pointer.x * 0.45;
    const targetY = selectedInstanceId ? 0.25 : pointer.y * 0.28 + 0.3;

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, targetX, dt * 3.5);
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, targetY, dt * 3.5);
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, targetZ, dt * 3.2);
    camera.lookAt(0, 0.38, -10);
  });

  return null;
}

export function VortexScene({
  items,
  scrollProgress,
  selectedInstanceId,
  hoveredInstanceId,
  isVisible,
  isMobile,
  onHover,
  onSelect,
  onContextLost,
}: VortexSceneProps) {
  const scrollRef = useRef(scrollProgress);
  const [textureMap, setTextureMap] = useState<Record<string, THREE.CanvasTexture>>({});

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  // Build each unique template texture ONCE and share it across spiral copies
  useEffect(() => {
    let active = true;
    const uniqueTemplates = Array.from(
      new Map(items.map((item) => [item.template.id, item.template])).values(),
    );
    const created: THREE.CanvasTexture[] = [];

    Promise.all(
      uniqueTemplates.map(async (tpl) => {
        try {
          const tex = await buildTemplateTexture(tpl);
          return [tpl.id, tex] as const;
        } catch {
          return null;
        }
      }),
    ).then((pairs) => {
      if (!active) {
        pairs.forEach((p) => p?.[1].dispose());
        return;
      }
      const next: Record<string, THREE.CanvasTexture> = {};
      pairs.forEach((p) => {
        if (p) {
          next[p[0]] = p[1];
          created.push(p[1]);
        }
      });
      setTextureMap(next);
    });

    return () => {
      active = false;
      created.forEach((tex) => tex.dispose());
    };
  }, [items]);

  useEffect(() => {
    return () => {
      document.body.style.cursor = 'auto';
    };
  }, []);

  const cards = useMemo<CardSlotData[]>(() => {
    const count = items.length;
    const baseRadius = isMobile ? 2.85 : 4.25;
    const goldenAngle = 2.399963229728653;

    return items.map((item, idx) => ({
      item,
      baseAngle: idx * goldenAngle + 0.55,
      radius: baseRadius + (idx % 3) * (isMobile ? 0.25 : 0.48),
      baseZ: (((idx + Math.round(count * 0.65)) % count) / count) * 15.5,
      tiltZ: ((idx % 5) - 2) * 0.045,
    }));
  }, [items, isMobile]);

  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={isVisible ? 'always' : 'never'}
      camera={{ position: [0, 0.3, isMobile ? 8.8 : 7.8], fov: isMobile ? 54 : 46, near: 0.1, far: 55 }}
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      }}
      onCreated={({ gl }) => {
        gl.toneMapping = THREE.ACESFilmicToneMapping;
        gl.toneMappingExposure = 1.08;
        const canvas = gl.domElement;
        const onLost = (e: Event) => {
          e.preventDefault();
          onContextLost();
        };
        canvas.addEventListener('webglcontextlost', onLost, { once: true });
      }}
    >
      <fog attach="fog" args={['#05060A', 12, 30]} />

      <ambientLight intensity={0.76} color="#E6ECFA" />
      <directionalLight position={[4, 6, 8]} intensity={1.0} color="#FFF8E8" />
      <directionalLight position={[-5, -2, 5]} intensity={0.45} color="#B8C8EB" />

      <FlashLightCore />
      <CameraRig
        scrollRef={scrollRef}
        selectedInstanceId={selectedInstanceId}
        isMobile={isMobile}
      />

      <group>
        {cards.map((card, idx) => (
          <SpiralCard
            key={card.item.instanceId}
            data={card}
            index={idx}
            total={cards.length}
            scrollRef={scrollRef}
            selectedInstanceId={selectedInstanceId}
            hoveredInstanceId={hoveredInstanceId}
            textureMap={textureMap}
            onHover={onHover}
            onSelect={onSelect}
          />
        ))}
      </group>
    </Canvas>
  );
}

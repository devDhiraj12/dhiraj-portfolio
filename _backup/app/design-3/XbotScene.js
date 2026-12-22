"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { pushStore } from "./pushStore";

// Realistic humanoid robot (Mixamo rig, motion-captured walk and idle) that walks along the
// bottom of the screen with your scroll: top of the page = left edge, end of the page = right edge.
// Scroll down and it walks right, scroll up and it walks back. Stop and it steps off the text
// into the side margin, turns to you and breathes.
const MODEL = "/models/Xbot.glb";
const smooth = (a, b, x) => {
  const t = THREE.MathUtils.clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const angleDiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));

// How fast the walk clip carries the body over the ground (model units per second at timeScale 1),
// measured from the planted foot so the feet never slide.
function measureGroundSpeed(scene, clip) {
  const mixer = new THREE.AnimationMixer(scene);
  const action = mixer.clipAction(clip);
  action.play();
  const feet = ["mixamorigLeftFoot", "mixamorigRightFoot"].map((n) => scene.getObjectByName(n)).filter(Boolean);
  const steps = 90;
  const dt = clip.duration / steps;
  const v = new THREE.Vector3();
  const samples = feet.map(() => []);
  for (let i = 0; i <= steps; i++) {
    mixer.setTime(i * dt);
    scene.updateMatrixWorld(true);
    feet.forEach((f, k) => {
      scene.worldToLocal(f.getWorldPosition(v));
      samples[k].push({ y: v.y, z: v.z });
    });
  }
  let sum = 0;
  let n = 0;
  for (const s of samples) {
    const minY = Math.min(...s.map((p) => p.y));
    for (let i = 1; i < s.length; i++) {
      if (s[i].y - minY < 0.025) {
        sum += -(s[i].z - s[i - 1].z) / dt; // planted foot slides back as fast as the body moves forward
        n++;
      }
    }
  }
  mixer.stopAllAction();
  mixer.uncacheRoot(scene);
  const speed = n ? sum / n : 0;
  return speed > 0.3 && speed < 4 ? speed : 1.25;
}

function SoftShadow({ shadowRef }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(40,30,22,0.55)");
    grd.addColorStop(0.45, "rgba(40,30,22,0.2)");
    grd.addColorStop(1, "rgba(40,30,22,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, 0]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Xbot() {
  const root = useRef();
  const body = useRef();
  const shadow = useRef();
  const { scene, animations } = useGLTF(MODEL);
  const { actions } = useAnimations(animations, body);

  const rig = useMemo(() => {
    const shell = new THREE.MeshPhysicalMaterial({
      color: "#e9e4dc", roughness: 0.28, metalness: 0.08, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.2,
    });
    const joints = new THREE.MeshPhysicalMaterial({
      color: "#24201c", roughness: 0.32, metalness: 0.75, clearcoat: 0.6, clearcoatRoughness: 0.2,
    });
    scene.traverse((o) => {
      if (o.isMesh) {
        o.material = /Joints/i.test(o.material?.name || "") ? joints : shell;
        o.frustumCulled = false;
      }
    });
    const size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
    const walkClip = animations.find((a) => a.name === "walk");
    const walkSpeed = walkClip ? measureGroundSpeed(scene, walkClip) : 1.25;
    return { height: size.y, walkSpeed, head: scene.getObjectByName("mixamorigHead") };
  }, [scene, animations]);

  useEffect(() => {
    const { idle, walk } = actions;
    if (!idle || !walk) return;
    idle.reset().play();
    walk.reset().play();
    idle.setEffectiveWeight(1);
    walk.setEffectiveWeight(0);
  }, [actions]);

  const st = useRef({ x: 0, v: 0, yaw: 0.45, facing: 1, stillFor: 0, lastY: -1, readFor: 0, init: false });
  const tmpQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpE = useMemo(() => new THREE.Euler(), []);

  useFrame((state, delta) => {
    const r = root.current;
    const { idle, walk } = actions;
    if (!r || !idle || !walk) return;
    const dt = Math.min(delta, 1 / 20);
    const s = st.current;
    const cam = state.camera;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const mobile = W < 900;
    pushStore.contact = 0; // the page itself stays still

    // ---- screen space ----
    const hh = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
    const pxPerUnit = H / 2 / hh;
    const robotPx = mobile ? Math.min(H * 0.22, 180) : Math.min(H * 0.34, 290);
    const scale = robotPx / pxPerUnit / rig.height;
    r.scale.setScalar(scale);
    const marginPx = robotPx * 0.32;

    // ---- where it should be: scroll progress mapped across the screen ----
    const max = Math.max(1, document.documentElement.scrollHeight - H);
    const p = THREE.MathUtils.clamp(window.scrollY / max, 0, 1);
    let targetPx = marginPx + p * (W - marginPx * 2);
    // once you stop to read, it steps off the text into the nearer side margin
    if (window.scrollY !== s.lastY) {
      s.lastY = window.scrollY;
      s.readFor = 0;
    } else s.readFor += dt;
    const el = document.getElementById("push-content");
    if (el && !mobile && s.readFor > 1.2) {
      const rect = el.getBoundingClientRect();
      const half = marginPx * 0.9;
      if (targetPx > rect.left - half && targetPx < rect.right + half) {
        const leftGap = rect.left / 2;
        const rightGap = (rect.right + W) / 2;
        targetPx = Math.abs(targetPx - leftGap) < Math.abs(targetPx - rightGap) ? leftGap : rightGap;
      }
    }
    const toWorld = (px) => ((px - W / 2) / (W / 2)) * hh * (W / H);
    const target = toWorld(targetPx);
    if (!s.init) {
      s.init = true;
      s.x = target;
    }

    // ---- walking: accelerate and brake like a person, never faster than its stride allows ----
    const stride = rig.walkSpeed * scale; // world units per second at normal pace
    const vMax = stride * 1.35;
    const gap = target - s.x;
    const dir = Math.sign(gap);
    let want = Math.abs(gap) > 6 / pxPerUnit ? THREE.MathUtils.clamp(gap * 2.2, -vMax, vMax) : 0;
    // turn around before setting off the other way
    const travelYaw = (dir || s.facing) * (Math.PI / 2);
    if (want !== 0) {
      const err = Math.abs(angleDiff(s.yaw, travelYaw));
      want *= Math.max(0, Math.cos(Math.min(err, Math.PI / 2)));
    }
    s.v = THREE.MathUtils.damp(s.v, want, Math.abs(want) > Math.abs(s.v) ? 2.6 : 3.4, dt);
    if (Math.abs(s.v) < 1e-4 && want === 0) s.v = 0;
    s.x += s.v * dt;
    r.position.set(s.x, -hh + 8 / pxPerUnit, 0);

    // ---- facing: side-on while walking, turns to the viewer a moment after stopping ----
    const speed = Math.abs(s.v);
    const moving = speed > stride * 0.04 || want !== 0;
    s.stillFor = moving ? 0 : s.stillFor + dt;
    if (moving && dir) s.facing = dir;
    // at rest it stands three-quarter on, looking towards the middle of the page
    const restYaw = (s.x > 0 ? -1 : 1) * 0.45 + pushStore.pointerX * 0.2;
    const yawTarget = moving || s.stillFor < 0.5 ? travelYaw : restYaw;
    s.yaw += angleDiff(s.yaw, yawTarget) * (1 - Math.exp(-(moving ? 6 : 3) * dt));
    if (body.current) body.current.rotation.y = s.yaw;

    // ---- blend the captured idle and walk, walk pace matched to real ground speed ----
    const pace = speed / stride; // 1 = clip's natural pace
    const walkW = smooth(0.02, 0.35, pace);
    walk.setEffectiveWeight(walkW);
    idle.setEffectiveWeight(1 - walkW);
    walk.setEffectiveTimeScale(THREE.MathUtils.clamp(pace, 0.35, 1.4));

    // ---- head glances at the cursor when standing ----
    if (rig.head && walkW < 0.5) {
      const k = 1 - walkW * 2;
      tmpE.set(-pushStore.pointerY * 0.15 * k, angleDiff(s.yaw, restYaw) * 0.4 * k, 0);
      rig.head.quaternion.multiply(tmpQ.setFromEuler(tmpE));
    }

    if (shadow.current) shadow.current.scale.set(0.9, 0.5, 1);
  });

  return (
    <group ref={root}>
      <group ref={body}>
        <primitive object={scene} />
      </group>
      <SoftShadow shadowRef={shadow} />
    </group>
  );
}

export default function XbotScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 14], fov: 30 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ position: "fixed", inset: 0, zIndex: 5, pointerEvents: "none" }}
    >
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.6} color="#fff6ea" position={[-4, 5, 5]} scale={[8, 5, 1]} />
        <Lightformer form="rect" intensity={1.4} color="#ffd9c7" position={[6, 1, 3]} scale={[3, 7, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffffff" position={[0, 3, -6]} scale={[8, 3, 1]} />
        <Lightformer form="circle" intensity={0.6} color="#ffffff" position={[0, -4, 4]} scale={4} />
      </Environment>
      <directionalLight position={[-4, 6, 6]} intensity={1.5} color="#fff4e6" />
      <directionalLight position={[5, 3, -4]} intensity={1.0} color="#ffb199" />
      <ambientLight intensity={0.25} />
      <Suspense fallback={null}>
        <Xbot />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(MODEL);

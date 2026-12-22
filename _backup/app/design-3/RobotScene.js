"use client";
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { useGLTF, useAnimations, Environment, Lightformer } from "@react-three/drei";
import * as THREE from "three";
import { pushStore } from "./pushStore";

const MODEL = "/models/RobotExpressive.glb";
const ONE_SHOTS = ["Wave", "ThumbsUp", "Jump", "Yes", "Punch", "Standing", "Sitting"];

// Arms raised to shoulder/head height, palms up: the "heave" pose.
// Layered on top of whatever clip is playing (found by testing bone axes).
const HEAVE_POSE = {
  UpperArmL: new THREE.Euler(1.6, 0, 0),
  UpperArmR: new THREE.Euler(1.6, 0, 0),
};
// Arms angled down and forward, palms pressing on the page below its feet.
const PRESS_POSE = {
  UpperArmL: new THREE.Euler(0, 0, -0.7),
  UpperArmR: new THREE.Euler(0, 0, 0.7),
};

const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function findBone(root, name) {
  return root.getObjectByName(name) || root.getObjectByName(name.replace(/([LR])$/, ".$1"));
}

function SoftShadow({ shadowRef }) {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 128;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, "rgba(58,42,28,0.5)");
    grd.addColorStop(0.5, "rgba(58,42,28,0.18)");
    grd.addColorStop(1, "rgba(58,42,28,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh ref={shadowRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Robot() {
  const root = useRef(); // screen position
  const lift = useRef(); // crouch / lean
  const body = useRef(); // yaw, squash
  const shadow = useRef();
  const { scene, animations } = useGLTF(MODEL);
  const { actions } = useAnimations(animations, body);
  const st = useRef({
    cur: null,
    oneShotUntil: 0,
    anchor: 1, // 1 floor (heaves page up), -1 standing on top of the page (presses it down)
    trans: null, // { from, to, t }
    heave: 0,
    yaw: 0.35,
    lastScrollAt: 0,
    sitting: false,
    lastGesture: -1e9,
    lastNod: 0,
    lastKick: 0,
    surprisedUntil: 0,
    init: false,
  });

  const parts = useMemo(() => {
    const mats = {
      Main: new THREE.MeshPhysicalMaterial({ color: "#ff4d1f", roughness: 0.32, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.12 }),
      Grey: new THREE.MeshPhysicalMaterial({ color: "#e8dfd0", roughness: 0.35, metalness: 0.55, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
      Black: new THREE.MeshPhysicalMaterial({ color: "#1a1714", roughness: 0.25, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 }),
    };
    let head = null;
    scene.traverse((o) => {
      if (o.isMesh) {
        const n = o.material?.name;
        if (mats[n]) o.material = mats[n];
        o.frustumCulled = false;
        if (o.morphTargetDictionary && o.morphTargetDictionary.Surprised !== undefined) head = o;
      }
    });
    const size = new THREE.Box3().setFromObject(scene).getSize(new THREE.Vector3());
    return {
      height: size.y,
      width: Math.max(size.x, size.z),
      head,
      bones: { UpperArmL: findBone(scene, "UpperArmL"), UpperArmR: findBone(scene, "UpperArmR"), Head: findBone(scene, "Head") },
    };
  }, [scene]);

  const play = (name, { once = false, fade = 0.3, timeScale = 1 } = {}) => {
    const s = st.current;
    const next = actions[name];
    if (!next) return;
    next.timeScale = timeScale;
    if (s.cur === name && !once) return;
    next.reset();
    if (once) {
      next.setLoop(THREE.LoopOnce, 1);
      next.clampWhenFinished = true;
    } else next.setLoop(THREE.LoopRepeat, Infinity);
    next.fadeIn(fade).play();
    if (s.cur && actions[s.cur]) actions[s.cur].fadeOut(fade);
    s.cur = name;
    s.oneShotUntil = once ? performance.now() + (next.getClip().duration / timeScale) * 1000 - fade * 600 : 0;
  };

  useEffect(() => {
    play("Idle", { fade: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [actions]);

  const tmpQ = useMemo(() => new THREE.Quaternion(), []);
  const tmpQ2 = useMemo(() => new THREE.Quaternion(), []);
  const tmpE = useMemo(() => new THREE.Euler(), []);

  useFrame((state, delta) => {
    const r = root.current;
    if (!r) return;
    const dt = Math.min(delta, 1 / 20);
    const s = st.current;
    const now = performance.now();
    const cam = state.camera;
    const W = window.innerWidth;
    const H = window.innerHeight;
    const mobile = W < 900;

    // ---- screen space helpers ----
    const hh = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * cam.position.z;
    const pxPerUnit = H / 2 / hh;
    const robotPx = mobile ? Math.min(H * 0.24, 200) : Math.min(H * 0.32, 300);
    const scale = robotPx / pxPerUnit / parts.height;
    r.scale.setScalar(scale);
    const robotH = robotPx / pxPerUnit;
    const robotWpx = parts.width * scale * pxPerUnit;

    const el = document.getElementById("push-content");
    const rect = el ? el.getBoundingClientRect() : { left: W * 0.2, right: W * 0.8 };
    const xPx = mobile ? W - robotWpx * 0.7 : THREE.MathUtils.clamp(rect.right - robotWpx * 0.15, robotWpx * 0.6, W - robotWpx * 0.6);
    const xW = ((xPx - W / 2) / (W / 2)) * hh * (W / H);
    const floorY = -hh + 14 / pxPerUnit; // feet on the bottom edge
    const topY = hh - (96 + robotPx) / pxPerUnit; // standing just under the nav, on top of the content

    const amount = pushStore.amount;
    const scrolling = amount > 0.06;
    if (scrolling) s.lastScrollAt = now;
    const idleFor = now - s.lastScrollAt;

    // ---- decide which surface to stand on ----
    let wantAnchor = s.anchor;
    if (scrolling) wantAnchor = pushStore.side; // scrolling down: floor (heave up), scrolling up: on top of the page (press down)
    else if (s.anchor === -1 && idleFor > 1600) wantAnchor = 1; // hops back down once it stops pushing
    if (!s.trans && wantAnchor !== s.anchor) {
      s.trans = { from: s.anchor, to: wantAnchor, t: 0 };
      s.anchor = wantAnchor;
      s.surprisedUntil = now + 700;
      s.sitting = false;
      play("Jump", { once: true, fade: 0.15, timeScale: 1.25 });
    }

    if (!s.init) {
      s.init = true;
      r.position.set(xW, floorY, 0);
    }

    // ---- position: upright leap between floor and the top of the page ----
    let yW;
    if (s.trans) {
      s.trans.t = Math.min(1, s.trans.t + dt / 0.8);
      const t = s.trans.t;
      const a = s.trans.from === 1 ? floorY : topY;
      const b = s.trans.to === 1 ? floorY : topY;
      // ballistic arc: rises above the higher point, then lands
      const peak = Math.max(a, b) + robotH * 0.25;
      const e = easeInOut(t);
      const base = a + (b - a) * e;
      yW = base + (peak - Math.max(a, b)) * Math.sin(t * Math.PI) * 1.0;
      r.position.x = THREE.MathUtils.damp(r.position.x, xW - Math.sin(t * Math.PI) * robotH * 0.35, 8, dt);
      if (t >= 1) s.trans = null;
    } else {
      yW = s.anchor === 1 ? floorY : topY;
      r.position.x = THREE.MathUtils.damp(r.position.x, xW, 5, dt);
    }
    // knees give a little under load
    const bob = s.heave * Math.abs(Math.sin(now * 0.012)) * robotH * 0.015;
    r.position.y = yW - bob;

    // ---- animation choice ----
    const inOneShot = s.cur && ONE_SHOTS.includes(s.cur) && now < s.oneShotUntil;
    let wantHeave = 0;
    if (s.trans) {
      // in the air
    } else if (scrolling) {
      if (s.sitting) {
        s.sitting = false;
        play("Standing", { once: true, fade: 0.2, timeScale: 1.6 });
      } else if (!inOneShot || s.cur === "Wave" || s.cur === "ThumbsUp" || s.cur === "Yes" || s.cur === "Jump") {
        if (amount > 0.8 && now - s.lastKick > 1400) {
          // a hard flick gets a shove
          s.lastKick = now;
          pushStore.kickAt = now;
          play("Punch", { once: true, fade: 0.12, timeScale: 1.3 });
        } else {
          play("Walking", { fade: 0.3, timeScale: 0.45 + amount * 0.9 });
          wantHeave = 1;
        }
      }
    } else if (!inOneShot) {
      const sec = pushStore.section;
      const atEnd = window.scrollY + H >= document.documentElement.scrollHeight - 40;
      if (now - pushStore.nodAt < 400 && now - s.lastNod > 1500) {
        s.lastNod = now;
        play("Yes", { once: true, fade: 0.2 });
      } else if (atEnd && idleFor > 900) {
        play("Dance", { fade: 0.5 });
      } else if (sec === "top" && idleFor > 600 && now - s.lastGesture > 8000 && s.anchor === 1) {
        s.lastGesture = now;
        play("Wave", { once: true, fade: 0.3 });
      } else if (sec === "contact" && idleFor > 600 && now - s.lastGesture > 8000) {
        s.lastGesture = now;
        play("ThumbsUp", { once: true, fade: 0.3 });
      } else if (idleFor > 6500 && s.anchor === 1 && !atEnd) {
        if (!s.sitting) {
          s.sitting = true;
          play("Sitting", { once: true, fade: 0.4 });
        }
      } else if (!s.sitting) {
        play("Idle", { fade: 0.4 });
      }
    }

    // ---- facing: towards camera while heaving, glance at cursor when idle ----
    const yawTarget = s.trans ? 0.6 : wantHeave ? 0.15 : 0.35 + pushStore.pointerX * 0.35;
    s.yaw = THREE.MathUtils.damp(s.yaw, yawTarget, 5, dt);
    s.heave = THREE.MathUtils.damp(s.heave, wantHeave, 8, dt);
    if (body.current) {
      body.current.rotation.y = s.yaw;
      // squash a touch under load, like real weight
      const sq = 1 - s.heave * (s.anchor === -1 ? 0.07 : 0.035) * (0.6 + amount);
      body.current.scale.set(1 + (1 - sq) * 0.5, sq, 1 + (1 - sq) * 0.5);
    }

    // ---- heave pose layered on top of the clip ----
    const POSE = s.anchor === 1 ? HEAVE_POSE : PRESS_POSE;
    if (lift.current) {
      // pressing down: crouch and lean over the page; heaving up: stand tall
      const press = s.anchor === -1 ? s.heave : 0;
      lift.current.rotation.x = THREE.MathUtils.damp(lift.current.rotation.x, press * 0.32, 7, dt);
    }
    if (s.heave > 0.001) {
      for (const k of Object.keys(POSE)) {
        const b = parts.bones[k];
        if (!b) continue;
        tmpQ.setFromEuler(POSE[k]);
        tmpQ2.copy(b.quaternion).multiply(tmpQ);
        b.quaternion.slerp(tmpQ2, s.heave);
      }
    }
    // the page only moves while the robot is actually touching it
    pushStore.contact = THREE.MathUtils.damp(pushStore.contact, s.trans ? 0 : 1, 6, dt);

    // head tilts slightly towards the cursor
    const hb = parts.bones.Head;
    if (hb && !s.trans) {
      tmpE.set(-pushStore.pointerY * 0.12 * (1 - s.heave), 0, 0);
      tmpQ.setFromEuler(tmpE);
      hb.quaternion.multiply(tmpQ);
    }

    // face: surprised on the leap, straining while heaving hard
    if (parts.head) {
      const d = parts.head.morphTargetDictionary;
      const inf = parts.head.morphTargetInfluences;
      inf[d.Surprised] = THREE.MathUtils.damp(inf[d.Surprised], now < s.surprisedUntil ? 1 : 0, 9, dt);
      if (d.Angry !== undefined) inf[d.Angry] = THREE.MathUtils.damp(inf[d.Angry], s.heave * amount * 0.8, 6, dt);
    }

    // shadow under the feet, fades while airborne
    if (shadow.current) {
      const ground = s.trans ? 1 - Math.sin(s.trans.t * Math.PI) : 1;
      const w = parts.width * 1.5 * (0.4 + 0.6 * ground);
      shadow.current.scale.set(w, w * 0.6, 1);
      shadow.current.material.opacity = ground;
    }
  });

  return (
    <group ref={root}>
      <group ref={lift}>
        <group ref={body}>
          <primitive object={scene} />
        </group>
      </group>
      <SoftShadow shadowRef={shadow} />
    </group>
  );
}

export default function RobotScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 14], fov: 30 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      style={{ position: "fixed", inset: 0, zIndex: 5, pointerEvents: "none" }}
    >
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.4} color="#fff6ea" position={[-4, 5, 5]} scale={[8, 5, 1]} />
        <Lightformer form="rect" intensity={1.3} color="#ffd9c7" position={[6, 1, 3]} scale={[3, 7, 1]} />
        <Lightformer form="circle" intensity={0.8} color="#ffffff" position={[0, -4, 4]} scale={4} />
      </Environment>
      <directionalLight position={[-4, 6, 6]} intensity={1.6} color="#fff4e6" />
      <directionalLight position={[5, 2, -4]} intensity={0.8} color="#ffb199" />
      <ambientLight intensity={0.3} />
      <Suspense fallback={null}>
        <Robot />
      </Suspense>
    </Canvas>
  );
}

useGLTF.preload(MODEL);

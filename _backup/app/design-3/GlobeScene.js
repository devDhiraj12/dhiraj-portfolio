"use client";
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, Lightformer } from "@react-three/drei";
import { feature } from "topojson-client";
import landTopo from "world-atlas/land-50m.json";
import * as THREE from "three";

const R = 1.45;
const INK = "#1a1714";
const OCEAN = "#e4d9c6";
const ACCENT = "#ff4d1f";

// Approximate AWS region locations, Pune (ap-south-1) is home
const regions = [
  [18.52, 73.85],
  [1.35, 103.82],
  [50.11, 8.68],
  [38.9, -77.03],
  [45.52, -122.67],
  [35.68, 139.69],
  [-33.86, 151.2],
  [51.5, -0.12],
  [-23.55, -46.63],
];

function toVec(lat, lon, r = R) {
  const phi = (90 - lat) * (Math.PI / 180);
  const theta = (lon + 180) * (Math.PI / 180);
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

// Where the globe should sit for each section. Values are [x, y, z] in world units,
// or a function so the globe can lock onto a DOM element (the skills orbit).
const SECTION_IDS = ["top", "about", "experience", "work", "skills", "contact"];

function screenToWorld(camera, px, py, z) {
  const dist = camera.position.z - z;
  const hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * dist;
  const W = window.innerWidth;
  const H = window.innerHeight;
  return [((px - W / 2) / (H / 2)) * hh, (-(py - H / 2) / (H / 2)) * hh];
}

function targetFor(id, camera) {
  const mobile = window.innerWidth < 900;
  if (mobile) {
    const m = { top: [0, 0.9, -0.6], about: [0, 0.2, -3], experience: [0, 0, -3.5], work: [0, 0, -4], skills: [0, 0, -4], contact: [0, 0, -3] };
    return m[id];
  }
  if (id === "skills") {
    const el = document.getElementById("orbit-anchor");
    if (el) {
      const r = el.getBoundingClientRect();
      const H = window.innerHeight;
      const wantPx = r.width * 0.27; // sit just inside the inner ring
      const fovT = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      const dist = ((H / 2) * R) / (wantPx * fovT);
      const z = camera.position.z - dist;
      const [x, y] = screenToWorld(camera, r.left + r.width / 2, r.top + r.height / 2, z);
      return [x, y, z];
    }
  }
  const m = {
    top: [2.45, -0.05, -0.6],
    about: [-2.7, 0, -0.7],
    experience: [-2.7, 0, -1],
    work: [0, 0, -3.5],
    skills: [-2.5, 0, -4],
    contact: [0, 0.2, -3.5],
  };
  return m[id];
}

function sceneTarget(camera) {
  const mid = window.scrollY + window.innerHeight * 0.5;
  const tops = SECTION_IDS.map((id) => {
    const el = document.getElementById(id);
    return el ? el.getBoundingClientRect().top + window.scrollY : 0;
  });
  let i = 0;
  while (i < tops.length - 1 && mid >= tops[i + 1]) i++;
  const a = targetFor(SECTION_IDS[i], camera);
  if (i === tops.length - 1) return a;
  const span = Math.max(1, tops[i + 1] - tops[i]);
  const t = (mid - tops[i]) / span;
  const k = THREE.MathUtils.smoothstep(t, 0.6, 1);
  const b = targetFor(SECTION_IDS[i + 1], camera);
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
}

/* Draw real coastlines into an equirectangular canvas, used as the colour and bump map */
function drawLand(ctx, W, H) {
  const land = feature(landTopo, landTopo.objects.land);
  const polys = land.geometry ? (land.geometry.type === "Polygon" ? [land.geometry.coordinates] : land.geometry.coordinates) : land.features.flatMap((f) => (f.geometry.type === "Polygon" ? [f.geometry.coordinates] : f.geometry.coordinates));
  const px = (lon) => ((lon + 180) / 360) * W;
  const py = (lat) => ((90 - lat) / 180) * H;
  for (const poly of polys) {
    ctx.beginPath();
    for (const ring of poly) {
      // unwrap longitudes so rings crossing the antimeridian stay continuous
      let prev = ring[0][0];
      let shift = 0;
      const pts = ring.map(([lon, lat]) => {
        const d = lon - prev;
        if (d > 180) shift -= 360;
        else if (d < -180) shift += 360;
        prev = lon;
        return [lon + shift, lat];
      });
      const span = Math.max(...pts.map((p) => p[0])) - Math.min(...pts.map((p) => p[0]));
      for (const off of [-360, 0, 360]) {
        pts.forEach(([lon, lat], i) => (i ? ctx.lineTo(px(lon + off), py(lat)) : ctx.moveTo(px(lon + off), py(lat))));
        if (span > 350) {
          // polar ring (Antarctica): close it down to the pole
          const last = pts[pts.length - 1];
          ctx.lineTo(px(last[0] + off), H);
          ctx.lineTo(px(pts[0][0] + off), H);
        }
        ctx.closePath();
      }
    }
    ctx.fill("evenodd");
  }
}

function useGlobeMaps() {
  return useMemo(() => {
    const W = 2048;
    const H = 1024;
    // colour
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const ctx = c.getContext("2d");
    ctx.fillStyle = OCEAN;
    ctx.fillRect(0, 0, W, H);
    // engraved graticule, like a desk globe
    ctx.strokeStyle = "rgba(26,23,20,0.12)";
    ctx.lineWidth = 1;
    for (let lon = -180; lon <= 180; lon += 15) {
      const x = ((lon + 180) / 360) * W;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, H);
      ctx.stroke();
    }
    for (let lat = -75; lat <= 75; lat += 15) {
      const y = ((90 - lat) / 180) * H;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,77,31,0.35)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, H / 2);
    ctx.lineTo(W, H / 2);
    ctx.stroke();
    ctx.fillStyle = INK;
    drawLand(ctx, W, H);

    const map = new THREE.CanvasTexture(c);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return { map };
  }, []);
}

function Arc({ from, to, delay }) {
  const pulse = useRef();
  const tubeRef = useRef();
  const { curve, geo } = useMemo(() => {
    const a = toVec(...from, R * 1.004);
    const b = toVec(...to, R * 1.004);
    const mid = a.clone().add(b).multiplyScalar(0.5);
    mid.normalize().multiplyScalar(R * (1 + a.distanceTo(b) * 0.22));
    const c = new THREE.QuadraticBezierCurve3(a, mid, b);
    return { curve: c, geo: new THREE.TubeGeometry(c, 80, 0.0045, 8, false) };
  }, [from, to]);
  useFrame(({ clock }) => {
    // ease-in-out travel with a pause, like a real request round trip
    const cycle = 3.2;
    const raw = ((clock.elapsedTime + delay * cycle) % cycle) / cycle;
    const t = Math.min(1, raw / 0.7);
    const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    if (pulse.current) {
      pulse.current.position.copy(curve.getPoint(e));
      const s = raw < 0.7 ? 1 : Math.max(0, 1 - (raw - 0.7) / 0.1);
      pulse.current.scale.setScalar(s);
    }
    if (tubeRef.current) tubeRef.current.geometry.setDrawRange(0, Math.floor(e * geo.index.count));
  });
  return (
    <group>
      <mesh geometry={geo}>
        <meshStandardMaterial color={ACCENT} transparent opacity={0.18} roughness={0.6} />
      </mesh>
      <mesh ref={tubeRef} geometry={geo}>
        <meshStandardMaterial color={ACCENT} emissive={ACCENT} emissiveIntensity={0.35} roughness={0.4} />
      </mesh>
      <mesh ref={pulse}>
        <sphereGeometry args={[0.018, 16, 16]} />
        <meshStandardMaterial color="#fff3ec" emissive={ACCENT} emissiveIntensity={0.8} />
      </mesh>
    </group>
  );
}

function Pin({ lat, lon, home }) {
  const ref = useRef();
  const p = useMemo(() => toVec(lat, lon, R), [lat, lon]);
  const q = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p.clone().normalize()), [p]);
  const h = home ? 0.16 : 0.07;
  useFrame(({ clock }) => {
    if (!ref.current) return;
    const t = (clock.elapsedTime * 0.6 + lat * 0.01) % 1;
    ref.current.scale.setScalar(1 + t * 2.2);
    ref.current.material.opacity = (1 - t) * 0.6;
  });
  return (
    <group position={p} quaternion={q}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.0035, 0.0035, h, 8]} />
        <meshStandardMaterial color={INK} roughness={0.5} />
      </mesh>
      <mesh position={[0, h, 0]}>
        <sphereGeometry args={[home ? 0.032 : 0.02, 24, 24]} />
        <meshPhysicalMaterial color={ACCENT} roughness={0.25} clearcoat={1} clearcoatRoughness={0.15} />
      </mesh>
      <mesh ref={ref} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
        <ringGeometry args={[0.025, 0.033, 40]} />
        <meshBasicMaterial color={ACCENT} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

const pointer = { x: 0, y: 0 };

// cheap, soft studio floor shadow (radial gradient on a plane)
function SoftShadow() {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, "rgba(58,42,28,0.55)");
    grd.addColorStop(0.45, "rgba(58,42,28,0.22)");
    grd.addColorStop(1, "rgba(58,42,28,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }, []);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -R * 1.2, 0]} scale={[1, 0.55, 1]}>
      <planeGeometry args={[R * 3.4, R * 3.4]} />
      <meshBasicMaterial map={tex} transparent depthWrite={false} />
    </mesh>
  );
}

function Globe() {
  const outer = useRef();
  const spin = useRef();
  const keyLight = useRef();
  const { map } = useGlobeMaps();
  const drag = useRef({ active: false, lastX: 0, lastY: 0, vx: 0.12, vy: 0, tilt: 0.35 });
  const { gl } = useThree();

  useEffect(() => {
    const up = () => {
      drag.current.active = false;
      document.body.style.cursor = "";
    };
    const move = (e) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = -(e.clientY / window.innerHeight) * 2 + 1;
      const d = drag.current;
      if (!d.active) return;
      const dx = e.clientX - d.lastX;
      const dy = e.clientY - d.lastY;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      // momentum: velocity follows the hand, then decays
      d.vx = dx * 0.0055 * 60;
      d.vy = dy * 0.0045 * 60;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [gl]);

  useEffect(() => {
    // start with Pune facing the viewer
    const v = toVec(18.52, 73.85);
    if (spin.current) spin.current.rotation.y = -Math.atan2(v.x, v.z);
    // entrance: glide in from back right
    if (outer.current) outer.current.position.set(4.5, -0.3, -5);
  }, []);

  const arcs = useMemo(() => regions.slice(1).map((r, i) => ({ from: regions[0], to: r, delay: i / 8 })), []);

  useFrame((state, delta) => {
    const g = outer.current;
    const s = spin.current;
    if (!g || !s) return;
    const dt = Math.min(delta, 1 / 30);
    const [tx, ty, tz] = sceneTarget(state.camera);
    g.position.x = THREE.MathUtils.damp(g.position.x, tx, 2.2, dt);
    g.position.y = THREE.MathUtils.damp(g.position.y, ty, 2.2, dt);
    g.position.z = THREE.MathUtils.damp(g.position.z, tz, 2.2, dt);

    // inertia: user flicks decay towards a slow idle spin
    const d = drag.current;
    if (!d.active) {
      d.vx = THREE.MathUtils.damp(d.vx, 0.12, 0.9, dt);
      d.vy = THREE.MathUtils.damp(d.vy, 0, 2.5, dt);
    }
    s.rotation.y += d.vx * dt;
    d.tilt = THREE.MathUtils.clamp(d.tilt + d.vy * dt, -0.6, 0.9);
    if (!d.active) d.tilt = THREE.MathUtils.damp(d.tilt, 0.35, 0.6, dt);
    s.rotation.x = d.tilt;
    // gentle parallax lean towards the cursor
    g.rotation.z = THREE.MathUtils.damp(g.rotation.z, -pointer.x * 0.08, 2, dt);

    // key light follows the cursor like a hand-held softbox
    if (keyLight.current) {
      keyLight.current.position.x = THREE.MathUtils.damp(keyLight.current.position.x, -3 + pointer.x * 4, 2.5, dt);
      keyLight.current.position.y = THREE.MathUtils.damp(keyLight.current.position.y, 3 + pointer.y * 2.5, 2.5, dt);
    }
    state.camera.position.x = THREE.MathUtils.damp(state.camera.position.x, pointer.x * 0.25, 1.6, dt);
    state.camera.position.y = THREE.MathUtils.damp(state.camera.position.y, pointer.y * 0.18, 1.6, dt);
    state.camera.lookAt(0, 0, 0);
  });

  const onDown = (e) => {
    if (e.nativeEvent.target.closest?.("a, button")) return;
    e.stopPropagation();
    const d = drag.current;
    d.active = true;
    d.lastX = e.nativeEvent.clientX;
    d.lastY = e.nativeEvent.clientY;
    document.body.style.cursor = "grabbing";
  };

  return (
    <>
      <directionalLight ref={keyLight} position={[-3, 3, 4]} intensity={2.4} color="#fff4e6" />
      <directionalLight position={[4, -1, -3]} intensity={0.9} color="#ffb199" />
      <ambientLight intensity={0.25} />
      <group ref={outer}>
        <group ref={spin}>
          <mesh
            onPointerDown={onDown}
            onPointerOver={() => !drag.current.active && (document.body.style.cursor = "grab")}
            onPointerOut={() => !drag.current.active && (document.body.style.cursor = "")}
          >
            <sphereGeometry args={[R, 96, 96]} />
            <meshStandardMaterial map={map} bumpMap={map} bumpScale={-1.6} roughness={0.72} metalness={0} envMapIntensity={0.9} />
          </mesh>
          {arcs.map((a, i) => (
            <Arc key={i} {...a} />
          ))}
          {regions.map(([la, lo], i) => (
            <Pin key={i} lat={la} lon={lo} home={i === 0} />
          ))}
        </group>
        {/* stand: brass ring meridian like a desk globe */}
        <mesh rotation={[0, 0, 0.41]}>
          <torusGeometry args={[R * 1.09, 0.012, 16, 160]} />
          <meshPhysicalMaterial color="#b08a5a" metalness={0.9} roughness={0.28} clearcoat={0.6} />
        </mesh>
        <SoftShadow />
      </group>
    </>
  );
}

export default function GlobeScene() {
  return (
    <Canvas
      camera={{ position: [0, 0, 6.2], fov: 42 }}
      dpr={[1, 1.75]}
      gl={{ antialias: true, alpha: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
      eventSource={typeof document !== "undefined" ? document.body : undefined}
      eventPrefix="client"
      style={{ position: "fixed", inset: 0, zIndex: 0 }}
    >
      <Environment resolution={128} frames={1}>
        <Lightformer form="rect" intensity={2.2} color="#fff6ea" position={[-4, 4, 4]} scale={[6, 4, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#ffd9c7" position={[5, 0, 2]} scale={[3, 6, 1]} />
        <Lightformer form="circle" intensity={0.8} color="#ffffff" position={[0, -5, 3]} scale={4} />
      </Environment>
      <Globe />
    </Canvas>
  );
}

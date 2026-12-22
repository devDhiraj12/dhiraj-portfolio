"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { profile } from "@/data/profile";

const designs = [
  {
    href: "/design-1",
    no: "01",
    name: "Cloud Console",
    mood: "Dark, techy, terminal driven",
    bg: "radial-gradient(120% 120% at 0% 0%, #0d3b2e 0%, #05080a 60%)",
    accent: "#3dffa8",
  },
  {
    href: "/design-2",
    no: "02",
    name: "Editorial",
    mood: "Light, premium, typographic",
    bg: "linear-gradient(160deg, #f4efe6 0%, #e9e1d3 100%)",
    accent: "#ff4d1f",
    light: true,
  },
  {
    href: "/design-3",
    no: "03",
    name: "Immersive 3D",
    mood: "Glassy, cinematic, WebGL",
    bg: "radial-gradient(120% 120% at 100% 0%, #3a1f7a 0%, #07061a 65%)",
    accent: "#9d7bff",
  },
  {
    href: "/design-4",
    no: "04",
    name: "Cinematic",
    mood: "Black, bold, product-launch scroll scenes",
    bg: "radial-gradient(120% 120% at 50% 100%, #3a1606 0%, #050505 60%)",
    accent: "#ff6a2b",
  },
  {
    href: "/design-5",
    no: "05",
    name: "Bento Grid",
    mood: "Cream cards, tilt, expand to details",
    bg: "linear-gradient(160deg, #fffaf2 0%, #efe6d7 100%)",
    accent: "#ff4d1f",
    light: true,
  },
  {
    href: "/design-6",
    no: "06",
    name: "Blueprint",
    mood: "Your career drawn as cloud architecture",
    bg: "linear-gradient(rgba(150,190,255,0.12) 1px, transparent 1px) 0 0 / 28px 28px, linear-gradient(90deg, rgba(150,190,255,0.12) 1px, transparent 1px) 0 0 / 28px 28px, #0a1d38",
    accent: "#ff7a3d",
  },
  {
    href: "/design-7",
    no: "07",
    name: "Data Centre",
    mood: "A 3D walk down a server aisle at night",
    bg: "radial-gradient(120% 100% at 50% 100%, #1b2a4a 0%, #04060a 65%)",
    accent: "#ff6a2b",
  },
];

const ease = [0.22, 1, 0.36, 1];

export default function Home() {
  return (
    <main style={{ minHeight: "100vh", background: "#0b0b0d", color: "#f2f2f2", padding: "8vh 6vw", fontFamily: "var(--font-grotesk)" }}>
      <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }}
        style={{ fontFamily: "var(--font-mono)", fontSize: 13, color: "#8a8a92", letterSpacing: 1 }}>
        PORTFOLIO PROTOTYPES / {profile.name.toUpperCase()}
      </motion.p>
      <h1 style={{ fontSize: "clamp(40px, 7vw, 104px)", lineHeight: 0.95, fontWeight: 600, margin: "20px 0 56px", letterSpacing: "-0.03em" }}>
        {"Pick a direction.".split(" ").map((w, i) => (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", marginRight: "0.25em", verticalAlign: "top" }}>
            <motion.span style={{ display: "inline-block" }} initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1, delay: 0.15 + i * 0.1, ease }}>
              {w}
            </motion.span>
          </span>
        ))}
      </h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 20 }}>
        {designs.map((d, i) => (
          <motion.div key={d.href} initial={{ opacity: 0, y: 60 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 1, delay: 0.4 + i * 0.12, ease }}>
            <Link href={d.href}>
              <motion.div whileHover="hover" initial="rest" animate="rest"
                style={{ position: "relative", height: 420, borderRadius: 24, overflow: "hidden", background: d.bg, color: d.light ? "#151515" : "#fff", padding: 28, display: "flex", flexDirection: "column", justifyContent: "space-between", border: "1px solid rgba(255,255,255,0.08)" }}>
                <motion.div variants={{ rest: { scale: 1, rotate: 0 }, hover: { scale: 1.25, rotate: 25 } }} transition={{ duration: 1.2, ease }}
                  style={{ position: "absolute", right: -80, top: -80, width: 280, height: 280, borderRadius: "50%", background: d.accent, filter: "blur(70px)", opacity: 0.45 }} />
                <div style={{ display: "flex", justifyContent: "space-between", fontFamily: "var(--font-mono)", fontSize: 13, opacity: 0.7, position: "relative" }}>
                  <span>{d.no}</span>
                  <motion.span variants={{ rest: { x: 0 }, hover: { x: 6 } }}>Open →</motion.span>
                </div>
                <div style={{ position: "relative" }}>
                  <motion.h2 variants={{ rest: { y: 0 }, hover: { y: -6 } }} transition={{ duration: 0.6, ease }}
                    style={{ fontSize: 40, fontWeight: 600, letterSpacing: "-0.02em", fontFamily: d.light ? "var(--font-serif)" : "var(--font-grotesk)" }}>
                    {d.name}
                  </motion.h2>
                  <p style={{ opacity: 0.7, marginTop: 8 }}>{d.mood}</p>
                  <motion.div variants={{ rest: { scaleX: 0.15 }, hover: { scaleX: 1 } }} transition={{ duration: 0.8, ease }}
                    style={{ height: 2, background: d.accent, marginTop: 20, transformOrigin: "left" }} />
                </div>
              </motion.div>
            </Link>
          </motion.div>
        ))}
      </div>
    </main>
  );
}

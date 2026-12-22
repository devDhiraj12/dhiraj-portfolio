"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";

const items = [
  { href: "/design-1", no: "1", label: "Console" },
  { href: "/design-2", no: "2", label: "Editorial" },
  { href: "/design-3", no: "3", label: "Immersive" },
  { href: "/design-4", no: "4", label: "Cinematic" },
  { href: "/design-5", no: "5", label: "Bento" },
  { href: "/design-6", no: "6", label: "Blueprint" },
  { href: "/design-7", no: "7", label: "Data centre" },
];

export default function DesignSwitcher() {
  const path = usePathname();
  return (
    <motion.nav
      initial={{ y: 80, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ delay: 1.6, type: "spring", stiffness: 140, damping: 18 }}
      style={{
        position: "fixed", bottom: 20, left: "50%", translate: "-50% 0", zIndex: 999,
        display: "flex", gap: 4, padding: 5, borderRadius: 999,
        background: "rgba(20,20,24,0.72)", backdropFilter: "blur(14px)", WebkitBackdropFilter: "blur(14px)",
        border: "1px solid rgba(255,255,255,0.12)", boxShadow: "0 10px 40px rgba(0,0,0,0.35)",
        fontFamily: "var(--font-inter)", fontSize: 12.5, maxWidth: "calc(100vw - 24px)",
      }}
    >
      <Link href="/" style={{ padding: "8px 12px", color: "rgba(255,255,255,0.6)" }}>All</Link>
      {items.map((it) => {
        const active = path === it.href;
        return (
          <Link key={it.href} href={it.href} style={{ position: "relative", padding: "8px 13px", whiteSpace: "nowrap", color: active ? "#111" : "rgba(255,255,255,0.85)", zIndex: 1 }}>
            {active && (
              <motion.span layoutId="switch-pill" transition={{ type: "spring", stiffness: 380, damping: 32 }}
                style={{ position: "absolute", inset: 0, background: "#fff", borderRadius: 999, zIndex: -1 }} />
            )}
            {it.no}
            <span className="sw-name"> {it.label}</span>
          </Link>
        );
      })}
    </motion.nav>
  );
}

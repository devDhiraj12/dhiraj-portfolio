"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, useScroll, useTransform, useSpring, useInView, useMotionValue, useAnimationFrame, animate } from "framer-motion";
import { pushStore } from "./pushStore";
import SmoothScroll from "@/components/SmoothScroll";
import DesignSwitcher from "@/components/DesignSwitcher";
import { profile } from "@/data/profile";
import s from "./immersive.module.css";

// RobotScene.js (the cartoon robot) is kept as a backup
const RobotScene = dynamic(() => import("./XbotScene"), { ssr: false });
const ease = [0.22, 1, 0.36, 1];
const easeInOut = [0.76, 0, 0.24, 1];
// physically based springs: a touch of mass so things settle like real objects
const soft = { type: "spring", stiffness: 70, damping: 18, mass: 1 };
const snappy = { type: "spring", stiffness: 260, damping: 24, mass: 0.6 };

/* ---------- helpers ---------- */

function Reveal({ children, delay = 0, className, style, x = 0, y = 50 }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, x, y }}
      whileInView={{ opacity: 1, x: 0, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ ...soft, delay, opacity: { duration: 0.8, delay, ease } }}
    >
      {children}
    </motion.div>
  );
}

function LineReveal({ children, delay = 0 }) {
  return (
    <motion.span style={{ display: "block", overflow: "hidden", paddingBottom: "0.08em" }} initial="h" whileInView="v" viewport={{ once: true, margin: "-40px" }}>
      <motion.span style={{ display: "inline-block" }} variants={{ h: { y: "110%", rotate: 4 }, v: { y: 0, rotate: 0 } }} transition={{ duration: 1.1, delay, ease }}>
        {children}
      </motion.span>
    </motion.span>
  );
}

function Counter({ value, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 2, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {v}
      <em>{suffix}</em>
    </span>
  );
}

function Magnetic({ children, strength = 0.3 }) {
  const ref = useRef(null);
  const x = useSpring(0, { stiffness: 170, damping: 14, mass: 0.5 });
  const y = useSpring(0, { stiffness: 170, damping: 14, mass: 0.5 });
  return (
    <motion.div
      ref={ref}
      style={{ x, y, display: "inline-block" }}
      onMouseMove={(e) => {
        const r = ref.current.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * strength);
        y.set((e.clientY - r.top - r.height / 2) * strength);
      }}
      onMouseLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.div>
  );
}

function FillButton({ href, children, variant = "primary" }) {
  const cls = variant === "primary" ? s.ctaPrimary : variant === "light" ? s.ctaLight : variant === "ghost" ? s.ctaGhost : s.glass;
  return (
    <Magnetic>
      <motion.a
        href={href}
        target={href.startsWith("http") ? "_blank" : undefined}
        rel="noreferrer"
        className={`${s.cta} ${cls}`}
        initial="rest"
        whileHover="hover"
        animate="rest"
        whileTap={{ scale: 0.96 }}
      >
        <motion.span className={s.ctaFill} variants={{ rest: { y: "102%", borderRadius: "50% 50% 0 0" }, hover: { y: "0%", borderRadius: "999px" } }} transition={{ duration: 0.55, ease }} />
        <motion.span style={{ position: "relative" }} variants={{ rest: { color: "inherit" }, hover: { color: "#fff" } }}>
          {children}
        </motion.span>
      </motion.a>
    </Magnetic>
  );
}

/* ---------- intro ---------- */

function Intro({ onDone }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const c = animate(0, 100, { duration: 1.8, ease: [0.65, 0, 0.35, 1], onUpdate: (v) => setN(Math.round(v)), onComplete: () => setTimeout(onDone, 200) });
    return () => c.stop();
  }, [onDone]);
  return (
    <>
      <motion.div className={s.intro} initial="init" exit="exit">
        {[0, 1, 2, 3].map((i) => (
          <motion.div key={i} className={s.introPanel} variants={{ init: { y: 0 }, exit: { y: "-100%", transition: { duration: 1.05, delay: i * 0.06, ease: easeInOut } } }} />
        ))}
      </motion.div>
      <motion.div className={s.introMeta} exit={{ opacity: 0, y: -40, transition: { duration: 0.5, ease } }}>
        <div className={s.introCoords} style={{ display: "flex", justifyContent: "space-between" }}>
          <span>18.52° N, 73.85° E</span>
          <span>ap-south-1 · Pune</span>
        </div>
        <div className={s.introBig}>
          {n}
          <em>%</em>
        </div>
      </motion.div>
    </>
  );
}

/* ---------- nav ---------- */

const sections = [
  ["top", "Home"],
  ["about", "About"],
  ["experience", "Journey"],
  ["work", "Work"],
  ["skills", "Skills"],
  ["contact", "Contact"],
];

function Nav({ show }) {
  const [active, setActive] = useState("top");
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => entries.forEach((e) => { if (e.isIntersecting) { setActive(e.target.id); pushStore.section = e.target.id; } }), { rootMargin: "-45% 0px -50% 0px" });
    sections.forEach(([id]) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);
  return (
    <>
      <motion.a href="#top" className={`${s.brand} ${s.glass}`} initial={{ opacity: 0, y: -16 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ ...soft, delay: 0.3 }}>
        Dhiraj<span>.cloud</span>
      </motion.a>
      <motion.nav className={`${s.nav} ${s.glass}`} initial={{ opacity: 0, y: -30 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ ...soft, delay: 0.4 }}>
        {sections.map(([id, label]) => (
          <a key={id} href={`#${id}`} className={`${s.navItem} ${active === id ? s.navActive : ""}`}>
            {active === id && <motion.span layoutId="nav-bg" className={s.navBg} transition={snappy} />}
            {label}
          </a>
        ))}
      </motion.nav>
    </>
  );
}

/* ---------- sections ---------- */

function Hero({ show }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const opacity = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const words = [
    ["Engineering", false],
    ["the", false],
    ["cloud", true],
    ["you", false],
    ["can", false],
    ["trust.", true],
  ];
  return (
    <section ref={ref} className={s.hero} id="top">
      <motion.div className={s.heroInner} style={{ y, opacity }}>
        <motion.div className={`${s.pillTag} ${s.glass}`} initial={{ opacity: 0, y: 20, scale: 0.92 }} animate={show ? { opacity: 1, y: 0, scale: 1 } : {}} transition={{ ...soft, delay: 0.15 }}>
          <img src={profile.photo} alt="" />
          <span className={s.live} />
          {profile.name} · {profile.role}
        </motion.div>
        <h1 className={s.heroTitle}>
          {words.map(([w, accent], i) => (
            <span key={i} className={s.w}>
              <motion.span
                style={{ display: "inline-block", transformOrigin: "50% 100%" }}
                className={accent ? s.gradText : undefined}
                initial={{ y: "115%", rotateX: -50 }}
                animate={show ? { y: "0%", rotateX: 0 } : {}}
                transition={{ duration: 1.25, delay: 0.3 + i * 0.07, ease }}
              >
                {w}
              </motion.span>
            </span>
          ))}
        </h1>
        <motion.p className={s.heroSub} initial={{ opacity: 0, y: 24 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ ...soft, delay: 0.9 }}>
          I&apos;m <b>Dhiraj</b>, a Cloud DevOps Engineer from {profile.location}. I design <b>multi-tenant AWS platforms</b>, run them on <b>Kubernetes</b>, codify them in <b>Terraform</b> and ship them through <b>GitOps</b>.
        </motion.p>
        <motion.div className={s.ctaRow} initial={{ opacity: 0, y: 24 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ ...soft, delay: 1.05 }}>
          <FillButton href="#work">Explore my work →</FillButton>
          <FillButton href={`mailto:${profile.email}`} variant="glass">
            Say hello
          </FillButton>
        </motion.div>
      </motion.div>
      <motion.div className={s.dragHint} initial={{ opacity: 0, x: 20 }} animate={show ? { opacity: 1, x: 0 } : {}} transition={{ ...soft, delay: 1.6 }}>
        <i /> scroll · my bot walks along with you
      </motion.div>
      <motion.div className={s.scrollCue} initial={{ opacity: 0 }} animate={show ? { opacity: 1 } : {}} transition={{ delay: 1.6 }}>
        <span className={s.mouse}>
          <motion.span className={s.wheel} animate={{ y: [0, 10, 0], opacity: [1, 0, 1] }} transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }} />
        </span>
        scroll
      </motion.div>
    </section>
  );
}

function About() {
  return (
    <section className={s.section} id="about">
      <div className={s.right}>
        <Reveal className={s.eyebrow}>About</Reveal>
        <h2 className={s.h2}>
          <LineReveal>Calm systems,</LineReveal>
          <LineReveal delay={0.1}>
            <span className={s.gradText}>even at 3 AM.</span>
          </LineReveal>
        </h2>
        <Reveal className={`${s.aboutCard} ${s.glass}`} delay={0.1}>
          <div className={s.photoRow}>
            <div className={s.ringWrap}>
              <motion.div className={s.ring} animate={{ rotate: 360 }} transition={{ duration: 20, repeat: Infinity, ease: "linear" }} />
              <motion.img src={profile.photo} alt={profile.name} whileHover={{ scale: 1.06 }} transition={snappy} />
            </div>
            <div>
              <div style={{ fontSize: 24, fontWeight: 600, fontFamily: "var(--font-grotesk)" }}>{profile.name}</div>
              <div style={{ color: "#6d665c", marginTop: 4 }}>{profile.role} @ QuickInfra Cloud</div>
            </div>
          </div>
          <p>{profile.summary}</p>
          <div className={s.statGrid}>
            {profile.stats.map((st, i) => (
              <motion.div
                key={st.label}
                className={`${s.statBox} ${s.glass}`}
                initial={{ opacity: 0, y: 30, scale: 0.92 }}
                whileInView={{ opacity: 1, y: 0, scale: 1 }}
                viewport={{ once: true }}
                transition={{ ...soft, delay: 0.15 + i * 0.07 }}
                whileHover={{ y: -6, transition: snappy }}
              >
                <div className={s.statNum}>
                  <Counter value={st.value} suffix={st.suffix} />
                </div>
                <div className={s.statLbl}>{st.label}</div>
              </motion.div>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Timeline() {
  const job = profile.experience[0];
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.7", "end 0.6"] });
  const fill = useSpring(scrollYProgress, { stiffness: 90, damping: 24 });
  return (
    <section className={s.section} id="experience">
      <div className={s.right}>
        <Reveal className={s.eyebrow}>Journey</Reveal>
        <h2 className={s.h2}>
          <LineReveal>
            Where I <span className={s.gradText}>build.</span>
          </LineReveal>
        </h2>
        <Reveal className={s.jobHead}>
          <h3>
            {job.role} · <span className={s.gradText} style={{ fontSize: 30 }}>{job.company}</span>
          </h3>
          <span>
            {job.period} · {job.place}
          </span>
        </Reveal>
        <div ref={ref} className={s.timeline}>
          <div className={s.tLine}>
            <motion.div className={s.tFill} style={{ scaleY: fill }} />
          </div>
          {job.groups.map((g) => (
            <Reveal key={g.title} className={`${s.tItem} ${s.glass}`} x={60} y={0} delay={0.05}>
              <motion.span className={s.tDot} initial={{ scale: 0 }} whileInView={{ scale: 1 }} viewport={{ once: true, margin: "-120px" }} transition={{ type: "spring", stiffness: 400, damping: 12, delay: 0.2 }} />
              <h3>{g.title}</h3>
              <ul>
                {g.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

const palettes = [
  { bg: "#ff4d1f", fg: "#141210", blob: "#ffb199" },
  { bg: "#d9cdb8", fg: "#141210", blob: "#f3eee5" },
  { bg: "#1d1a17", fg: "#f3eee5", blob: "#ff4d1f" },
];

function StackCard({ p, i, n, progress }) {
  const target = 1 - (n - i - 1) * 0.05;
  const scale = useTransform(progress, [i / n, 1], [1, target]);
  const rotateX = useTransform(progress, [i / n, 1], [0, i < n - 1 ? 6 : 0]);
  const blobRot = useTransform(progress, [0, 1], [i * 60, i * 60 + 120]);
  const c = palettes[i % palettes.length];
  return (
    <div className={s.stackItem}>
      <motion.div className={s.pCard} style={{ scale, rotateX, transformPerspective: 1400, top: `${i * 28}px`, background: c.bg, color: c.fg }}>
        <motion.div className={s.pGlow} style={{ background: c.blob, right: -140, top: -180, rotate: blobRot }} />
        <div style={{ position: "relative" }}>
          <div className={s.pIndex}>
            0{i + 1} / 0{n} · {p.kind.toUpperCase()} · {p.year}
          </div>
          <div className={s.pTitle}>
            {i === 0 ? (
              <>
                Infra<span className={s.gradText} style={{ color: "inherit" }}>Lens</span>
              </>
            ) : (
              p.name
            )}
          </div>
          <p className={s.pDesc}>{p.description}</p>
          <div className={s.pTags}>
            {p.stack.map((t) => (
              <span key={t} className={s.pTag}>
                {t}
              </span>
            ))}
          </div>
          {p.link && (
            <a className={s.pLink} href={p.link} target="_blank" rel="noreferrer">
              View on GitHub ↗
            </a>
          )}
        </div>
        <motion.ul className={s.pList} initial="h" whileInView="v" viewport={{ once: true, margin: "-100px" }} variants={{ v: { transition: { staggerChildren: 0.09, delayChildren: 0.2 } } }}>
          {p.highlights.map((h, j) => (
            <motion.li key={h} variants={{ h: { opacity: 0, x: 40 }, v: { opacity: 1, x: 0, transition: soft } }} whileHover={{ x: -6, transition: snappy }}>
              <b>0{j + 1}</b>
              {h}
            </motion.li>
          ))}
        </motion.ul>
      </motion.div>
    </div>
  );
}

function Work() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 22 });
  const n = profile.projects.length;
  return (
    <section className={s.section} id="work" style={{ paddingBottom: 60 }}>
      <Reveal className={s.eyebrow}>Selected work</Reveal>
      <h2 className={s.h2}>
        <LineReveal>
          Things I&apos;ve <span className={s.gradText}>shipped.</span>
        </LineReveal>
      </h2>
      <div ref={ref} className={s.stack}>
        {profile.projects.map((p, i) => (
          <StackCard key={p.name} p={p} i={i} n={n} progress={smooth} />
        ))}
      </div>
    </section>
  );
}

function Orbit() {
  const rings = [
    { r: 30, dur: 40, items: ["Terraform", "Helm", "ArgoCD", "Docker"] },
    { r: 41, dur: 60, items: ["AWS", "EKS", "Prometheus", "Jenkins", "Vault", "RDS"] },
    { r: 50, dur: 85, items: ["Grafana", "GitHub Actions", "CloudFront", "Ansible", "Spring Boot", "Redis", "Next.js"] },
  ];
  return (
    <motion.div id="orbit-anchor" className={s.orbit} initial={{ opacity: 0, scale: 0.85, rotate: -20 }} whileInView={{ opacity: 1, scale: 1, rotate: 0 }} viewport={{ once: true }} transition={{ ...soft, opacity: { duration: 1 } }}>
      {rings.map((ring, ri) => (
        <div key={ri}>
          <div className={s.orbitRing} style={{ inset: `${50 - ring.r}%` }} />
          <motion.div style={{ position: "absolute", inset: 0 }} animate={{ rotate: ri % 2 ? -360 : 360 }} transition={{ duration: ring.dur, repeat: Infinity, ease: "linear" }}>
            {ring.items.map((it, k) => {
              const ang = (k / ring.items.length) * Math.PI * 2;
              return (
                <div key={it} style={{ position: "absolute", left: `${50 + Math.cos(ang) * ring.r}%`, top: `${50 + Math.sin(ang) * ring.r}%`, width: 0, height: 0 }}>
                  <motion.div animate={{ rotate: ri % 2 ? 360 : -360 }} transition={{ duration: ring.dur, repeat: Infinity, ease: "linear" }} style={{ position: "absolute", left: 0, top: 0 }}>
                    <motion.span className={s.orbitChip} style={{ translate: "-50% -50%" }} whileHover={{ scale: 1.15, backgroundColor: "#ff4d1f", color: "#fff", transition: snappy }}>
                      {it}
                    </motion.span>
                  </motion.div>
                </div>
              );
            })}
          </motion.div>
        </div>
      ))}
    </motion.div>
  );
}

function Skills() {
  return (
    <section className={s.section} id="skills">
      <Reveal className={s.eyebrow}>Skills</Reveal>
      <h2 className={s.h2}>
        <LineReveal>
          My <span className={s.gradText}>orbit.</span>
        </LineReveal>
      </h2>
      <div className={s.orbitWrap}>
        <Orbit />
        <div className={s.skillList}>
          {profile.skills.map((g, i) => (
            <Reveal key={g.group} className={`${s.skillRow} ${s.glass}`} x={40} y={0} delay={i * 0.04}>
              <b>{g.group}</b>
              <span>{g.items.join(" · ")}</span>
            </Reveal>
          ))}
        </div>
      </div>
      <div className={s.credGrid} style={{ marginTop: 80 }}>
        <Reveal className={`${s.credCard} ${s.glass}`}>
          <span className={s.eyebrow} style={{ marginBottom: 0 }}>
            Certified
          </span>
          <h3>{profile.certifications[0].name}</h3>
          <p>Amazon Web Services · {profile.certifications[0].year}</p>
        </Reveal>
        <Reveal className={`${s.credCard} ${s.glass}`} delay={0.1}>
          <span className={s.eyebrow} style={{ marginBottom: 0 }}>
            Education
          </span>
          <h3>{profile.education.degree}</h3>
          <p>{profile.education.school}</p>
        </Reveal>
      </div>
    </section>
  );
}

function Contact() {
  const ref = useRef(null);
  const rx = useSpring(0, { stiffness: 120, damping: 16 });
  const ry = useSpring(0, { stiffness: 120, damping: 16 });
  return (
    <section className={s.contact} id="contact">
      <motion.div
        ref={ref}
        className={s.contactCard}
        style={{ rotateX: rx, rotateY: ry, transformPerspective: 1200 }}
        onMouseMove={(e) => {
          const r = ref.current.getBoundingClientRect();
          ry.set(((e.clientX - r.left) / r.width - 0.5) * 7);
          rx.set(-((e.clientY - r.top) / r.height - 0.5) * 7);
        }}
        onMouseLeave={() => {
          rx.set(0);
          ry.set(0);
        }}
        initial={{ opacity: 0, y: 90, scale: 0.94 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ ...soft, opacity: { duration: 0.8 } }}
      >
        <motion.span className={s.borderSpin} animate={{ "--a": "360deg" }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }} />
        <div className={s.eyebrow} style={{ justifyContent: "center", color: "rgba(243,238,229,0.6)" }}>
          Contact
        </div>
        <h2 className={s.contactTitle}>
          <LineReveal>Let&apos;s launch</LineReveal>
          <LineReveal delay={0.1}>
            <span className={s.gradText}>something great.</span>
          </LineReveal>
        </h2>
        <p className={s.contactSub}>Open to Cloud, DevOps and Platform roles. Based in Pune, happy to relocate. Notice period 30 days.</p>
        <div className={s.contactLinks}>
          <FillButton href={`mailto:${profile.email}`} variant="light">
            {profile.email}
          </FillButton>
          <FillButton href={profile.linkedin} variant="ghost">
            LinkedIn ↗
          </FillButton>
          <FillButton href={profile.github} variant="ghost">
            GitHub ↗
          </FillButton>
        </div>
      </motion.div>
    </section>
  );
}

/* ---------- scroll push ---------- */

// Tracks scroll speed and the cursor for the robot. The robot now walks instead of pushing,
// so it keeps contact at 0 and the page itself does not move.
function usePushShift() {
  const shift = useMotionValue(0);
  const st = useRef({ y: 0, vel: 0, amount: 0, x: 0, v: 0, kick: 0 });
  useEffect(() => {
    const move = (e) => {
      pushStore.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      pushStore.pointerY = -(e.clientY / window.innerHeight) * 2 + 1;
    };
    const over = (e) => {
      if (e.target.closest?.("#contact a")) pushStore.nodAt = performance.now();
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    st.current.y = window.scrollY;
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
    };
  }, []);
  useAnimationFrame((t, delta) => {
    const s = st.current;
    const dt = Math.min(delta, 50) / 1000;
    if (!dt) return;
    const y = window.scrollY;
    const v = (y - s.y) / dt; // px per second
    s.y = y;
    s.vel += (v - s.vel) * (1 - Math.exp(-10 * dt));
    if (s.vel > 120) pushStore.side = 1;
    else if (s.vel < -120) pushStore.side = -1;
    const target = Math.min(1, Math.abs(s.vel) / 1600);
    // rise fast when shoved, relax slowly like a heavy object
    const k = target > s.amount ? 9 : 2.2;
    s.amount += (target - s.amount) * (1 - Math.exp(-k * dt));
    pushStore.amount = s.amount;
    const mobile = window.innerWidth < 900;
    const maxY = mobile ? 40 : Math.min(120, window.innerHeight * 0.13);
    // down scroll lifts the page (negative y), up scroll presses it down
    // the page also moves with each heave / pull stroke of the robot's hands
    const want = -pushStore.side * pushStore.contact * maxY * (s.amount + 0.12 * (pushStore.pulse || 0));
    // a hard shove from the robot adds an impulse
    if (pushStore.kickAt > s.kick) {
      s.kick = pushStore.kickAt;
      s.v += -pushStore.side * 900;
    }
    // spring with mass so the content overshoots a touch and settles
    const a = 90 * (want - s.x) - 13 * s.v;
    s.v += a * dt;
    s.x += s.v * dt;
    // settle completely at rest so the page is not repainted every frame
    if (Math.abs(want - s.x) < 0.05 && Math.abs(s.v) < 0.05) {
      s.x = want;
      s.v = 0;
    }
    if (shift.get() !== s.x) shift.set(Math.round(s.x * 10) / 10);
  });
  return shift;
}

/* ---------- page ---------- */

export default function ImmersiveDesign() {
  const [ready, setReady] = useState(false);
  const shift = usePushShift();
  return (
    <SmoothScroll>
      <div className={s.root}>
        <AnimatePresence>{!ready && <Intro key="intro" onDone={() => setReady(true)} />}</AnimatePresence>
        <RobotScene />
        <Nav show={ready} />
        <motion.main id="push-content" className={`${s.content} ${s.pushWrap}`} style={{ y: shift }}>
          <Hero show={ready} />
          <About />
          <Timeline />
          <Work />
          <Skills />
          <Contact />
          <footer className={s.foot}>© 2026 {profile.name} · Crafted with Next.js, Three.js and Framer Motion</footer>
        </motion.main>
        <DesignSwitcher />
      </div>
    </SmoothScroll>
  );
}

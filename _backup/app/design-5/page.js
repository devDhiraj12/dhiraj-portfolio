"use client";
import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useTransform, useInView, animate } from "framer-motion";
import { useLenis } from "lenis/react";
import SmoothScroll from "@/components/SmoothScroll";
import DesignSwitcher from "@/components/DesignSwitcher";
import { profile, flatSkills } from "@/data/profile";
import s from "./bento.module.css";

const ease = [0.22, 1, 0.36, 1];
const spring = { type: "spring", stiffness: 260, damping: 30 };

/* ---------- a card that tilts to the cursor with a soft spotlight ---------- */

function Card({ className = "", index = 0, onOpen, id, children, tone, hide }) {
  const ref = useRef(null);
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const srx = useSpring(rx, { stiffness: 180, damping: 18 });
  const sry = useSpring(ry, { stiffness: 180, damping: 18 });
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const glow = useTransform([mx, my], ([a, b]) => `radial-gradient(420px circle at ${a}% ${b}%, var(--spot), transparent 55%)`);
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    mx.set(px * 100);
    my.set(py * 100);
    ry.set((px - 0.5) * 7);
    rx.set(-(py - 0.5) * 7);
  };
  const leave = () => {
    rx.set(0);
    ry.set(0);
  };
  return (
    <motion.div
      className={`${s.cell} ${className}`}
      initial={{ opacity: 0, y: 46, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: "spring", stiffness: 120, damping: 18, delay: 0.25 + index * 0.06 }}
    >
      <motion.div
        ref={ref}
        layoutId={id ? `card-${id}` : undefined}
        className={`${s.card} ${tone ? s[tone] : ""} ${onOpen ? s.clickable : ""}`}
        style={{ rotateX: srx, rotateY: sry, opacity: hide ? 0 : 1 }}
        onPointerMove={move}
        onPointerLeave={leave}
        onClick={onOpen}
        whileTap={onOpen ? { scale: 0.985 } : undefined}
        transition={spring}
      >
        <motion.div className={s.spot} style={{ background: glow }} />
        {children}
        {onOpen && <span className={s.expand}>↗</span>}
      </motion.div>
    </motion.div>
  );
}

/* ---------- small pieces ---------- */

function Counter({ value, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.8, delay: 0.6, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {v}
      <em>{suffix}</em>
    </span>
  );
}

function Digit({ d }) {
  return (
    <span className={s.digit}>
      <AnimatePresence initial={false}>
        <motion.span
          key={d}
          initial={{ y: "-100%", opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: "100%", opacity: 0 }}
          transition={{ type: "spring", stiffness: 300, damping: 26 }}
        >
          {d}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

function PuneClock() {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return <div className={s.clock}>--:--:--</div>;
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now);
  const hour = Number(parts.slice(0, 2));
  return (
    <>
      <div className={s.clock}>
        {parts.split("").map((c, i) => (c === ":" ? <span key={i} className={s.colon}>:</span> : <Digit key={i} d={c} />))}
      </div>
      <p className={s.clockNote}>{hour >= 9 && hour < 21 ? "Working hours in Pune, likely online" : "Night in Pune, I'll reply in the morning"}</p>
    </>
  );
}

function CopyEmail() {
  const [copied, setCopied] = useState(false);
  return (
    <button
      className={s.copyBtn}
      onClick={(e) => {
        e.stopPropagation();
        navigator.clipboard?.writeText(profile.email);
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      }}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span key={copied ? "y" : "n"} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.25 }}>
          {copied ? "Copied ✓" : "Copy email"}
        </motion.span>
      </AnimatePresence>
    </button>
  );
}

/* ---------- details shown when a card is opened ---------- */

function Details({ id }) {
  const job = profile.experience[0];
  if (id === "about")
    return (
      <>
        <p className={s.label}>About</p>
        <h2 className={s.modalTitle}>
          Hi, I&apos;m {profile.firstName}. <em>I keep clouds calm.</em>
        </h2>
        <p className={s.modalLead}>{profile.summary}</p>
        <div className={s.modalGrid}>
          {profile.stats.map((st) => (
            <div key={st.label} className={s.modalStat}>
              <strong>
                {st.value}
                {st.suffix}
              </strong>
              <span>{st.label}</span>
            </div>
          ))}
        </div>
      </>
    );
  if (id === "work")
    return (
      <>
        <p className={s.label}>
          {job.period} · {job.place}
        </p>
        <h2 className={s.modalTitle}>
          {job.role} <em>at {job.company}</em>
        </h2>
        <div className={s.groups}>
          {job.groups.map((g, i) => (
            <motion.div key={g.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + i * 0.07, duration: 0.6, ease }}>
              <h4>{g.title}</h4>
              <ul>
                {g.points.map((pt) => (
                  <li key={pt}>{pt}</li>
                ))}
              </ul>
            </motion.div>
          ))}
        </div>
      </>
    );
  if (id === "skills")
    return (
      <>
        <p className={s.label}>Toolbox</p>
        <h2 className={s.modalTitle}>
          {flatSkills.length}+ tools, <em>used in production.</em>
        </h2>
        <div className={s.skillGroups}>
          {profile.skills.map((g, i) => (
            <motion.div key={g.group} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 + i * 0.05, duration: 0.6, ease }}>
              <h4>{g.group}</h4>
              <div className={s.chips}>
                {g.items.map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </motion.div>
          ))}
        </div>
      </>
    );
  const p = profile.projects.find((x) => `p-${x.name}` === id);
  if (p)
    return (
      <>
        <p className={s.label}>
          {p.kind} · {p.year}
        </p>
        <h2 className={s.modalTitle}>{p.name}</h2>
        <p className={s.modalLead}>{p.description}</p>
        <ul className={s.highlights}>
          {p.highlights.map((h, i) => (
            <motion.li key={h} initial={{ opacity: 0, x: -14 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.25 + i * 0.07, duration: 0.5, ease }}>
              {h}
            </motion.li>
          ))}
        </ul>
        <div className={s.chips}>
          {p.stack.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        {p.link && (
          <a className={s.modalLink} href={p.link} target="_blank" rel="noreferrer">
            Open on GitHub ↗
          </a>
        )}
      </>
    );
  return null;
}

function Modal({ id, onClose }) {
  const lenis = useLenis();
  useEffect(() => {
    lenis?.stop();
    const key = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", key);
    };
  }, [lenis, onClose]);
  return (
    <div className={s.modalLayer}>
      <motion.div className={s.backdrop} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.35 }} />
      <motion.div layoutId={`card-${id}`} className={s.modal} transition={spring} data-lenis-prevent>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1, transition: { delay: 0.18, duration: 0.35 } }} exit={{ opacity: 0, transition: { duration: 0.12 } }}>
          <button className={s.close} onClick={onClose} aria-label="Close">
            ✕
          </button>
          <Details id={id} />
        </motion.div>
      </motion.div>
    </div>
  );
}

/* ---------- page ---------- */

export default function BentoDesign() {
  const [open, setOpen] = useState(null);
  const job = profile.experience[0];
  const half = Math.ceil(flatSkills.length / 2);
  return (
    <SmoothScroll>
      <div className={s.root}>
        <header className={s.top}>
          <motion.a href="#" className={s.logo} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }}>
            {profile.firstName}
            <em>.</em>
          </motion.a>
          <motion.div className={s.status} initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease }}>
            <span className={s.pulse} />
            Open to new opportunities
          </motion.div>
        </header>

        <main className={s.grid}>
          {/* intro */}
          <Card className={s.intro} index={0} hide={open === "about"} id="about" onOpen={() => setOpen("about")}>
            <p className={s.label}>{profile.role}</p>
            <h1 className={s.hello}>
              Hi, I&apos;m {profile.firstName}.
              <br />
              <em>I build clouds that scale,</em> heal and cost less.
            </h1>
            <div className={s.introFoot}>
              <a href="#contact" className={s.primary} onClick={(e) => e.stopPropagation()}>
                Let&apos;s talk
              </a>
              <span className={s.muted}>Click any card to open it</span>
            </div>
          </Card>

          {/* photo */}
          <Card className={s.photoCell} index={1} tone="flush">
            <img src={profile.photo} alt={profile.name} className={s.photo} />
            <div className={s.photoTag}>
              <span className={s.pulse} /> {profile.location}
            </div>
          </Card>

          {/* clock */}
          <Card className={s.clockCell} index={2}>
            <p className={s.label}>Local time · Pune</p>
            <PuneClock />
          </Card>

          {/* cert */}
          <Card className={s.certCell} index={3} tone="ink">
            <p className={s.label}>Certified</p>
            <div className={s.cert}>
              <div className={s.badge}>AWS</div>
              <div>
                <h3>{profile.certifications[0].name}</h3>
                <span>{profile.certifications[0].year}</span>
              </div>
            </div>
          </Card>

          {/* stats */}
          <Card className={s.statsCell} index={4}>
            <div className={s.stats}>
              {profile.stats.map((st) => (
                <div key={st.label}>
                  <strong>
                    <Counter value={st.value} suffix={st.suffix} />
                  </strong>
                  <span>{st.label}</span>
                </div>
              ))}
            </div>
          </Card>

          {/* work */}
          <Card className={s.workCell} index={5} hide={open === "work"} id="work" onOpen={() => setOpen("work")} tone="accent">
            <p className={s.label}>Now · {job.period}</p>
            <h2 className={s.workTitle}>
              {job.role}
              <em>@ {job.company}</em>
            </h2>
            <ul className={s.workList}>
              {job.groups.map((g, i) => (
                <li key={g.title}>
                  <span>0{i + 1}</span>
                  {g.title}
                </li>
              ))}
            </ul>
          </Card>

          {/* skills */}
          <Card className={s.skillsCell} index={6} hide={open === "skills"} id="skills" onOpen={() => setOpen("skills")}>
            <p className={s.label}>Toolbox · {flatSkills.length}+ tools</p>
            {[flatSkills.slice(0, half), flatSkills.slice(half)].map((row, r) => (
              <div key={r} className={s.marquee}>
                <div className={`${s.marqueeInner} ${r ? s.reverse : ""}`}>
                  {[...row, ...row].map((t, i) => (
                    <span key={i}>{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </Card>

          {/* projects */}
          {profile.projects.map((p, i) => (
            <Card key={p.name} className={s.projectCell} index={7 + i} hide={open === `p-${p.name}`} id={`p-${p.name}`} onOpen={() => setOpen(`p-${p.name}`)} tone={i === 0 ? "ink" : undefined}>
              <p className={s.label}>
                Project 0{i + 1} · {p.year}
              </p>
              <h3 className={s.projectName}>{p.name}</h3>
              <p className={s.projectDesc}>{p.description}</p>
              <div className={s.miniChips}>
                {p.stack.slice(0, 3).map((t) => (
                  <span key={t}>{t}</span>
                ))}
              </div>
            </Card>
          ))}

          {/* education */}
          <Card className={s.eduCell} index={10}>
            <p className={s.label}>Education</p>
            <h3 className={s.small}>{profile.education.degree}</h3>
            <span className={s.muted}>{profile.education.school}</span>
          </Card>

          {/* languages */}
          <Card className={s.langCell} index={11}>
            <p className={s.label}>I speak</p>
            <div className={s.langs}>
              {profile.languages.map((l) => (
                <span key={l}>{l}</span>
              ))}
            </div>
          </Card>

          {/* contact */}
          <Card className={s.contactCell} index={12} tone="ink">
            <div id="contact" className={s.contactInner}>
              <div>
                <p className={s.label}>Contact</p>
                <h2 className={s.contactTitle}>
                  Have a cloud that needs <em>taming?</em>
                </h2>
              </div>
              <div className={s.contactActions}>
                <a href={`mailto:${profile.email}`} className={s.primaryLight} onClick={(e) => e.stopPropagation()}>
                  {profile.email}
                </a>
                <CopyEmail />
                <div className={s.socials}>
                  <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
                  <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
                  <a href={`tel:${profile.phone.replace(/\s/g, "")}`}>{profile.phone}</a>
                </div>
              </div>
            </div>
          </Card>
        </main>

        <footer className={s.footer}>
          © {new Date().getFullYear()} {profile.name} · Built with Next.js
        </footer>

        <AnimatePresence>{open && <Modal key={open} id={open} onClose={() => setOpen(null)} />}</AnimatePresence>
        <DesignSwitcher />
      </div>
    </SmoothScroll>
  );
}

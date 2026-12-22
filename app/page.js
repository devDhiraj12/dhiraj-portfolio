"use client";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { motion, AnimatePresence, useAnimationFrame } from "framer-motion";
import { useLenis } from "lenis/react";
import SmoothScroll from "@/components/SmoothScroll";
import { profile, flatSkills } from "@/data/profile";
import { STOPS, STOP_VH, scrollToParam, scrollForStop, dcStore, getVH } from "@/components/datacentre/stops";
import s from "@/components/datacentre/dc.module.css";

const DataCentre = dynamic(() => import("@/components/datacentre/DataCentre"), { ssr: false });
const ease = [0.22, 1, 0.36, 1];
const pad = (n) => String(n).padStart(2, "0");

/* ---------- boot screen ---------- */

const BOOT = ["POWER ............ ON", "COOLING .......... OK", `RACKS ............ ${82} ONLINE`, "NETWORK .......... UP", `WELCOME, VISITOR`];

function Boot({ ready, onDone }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setN((v) => Math.min(BOOT.length, v + 1)), 320);
    return () => clearInterval(t);
  }, []);
  useEffect(() => {
    if (ready && n >= BOOT.length) {
      const t = setTimeout(onDone, 500);
      return () => clearTimeout(t);
    }
  }, [ready, n, onDone]);
  return (
    <motion.div className={s.boot} exit={{ opacity: 0, transition: { duration: 1.1, ease } }}>
      <div className={s.bootInner}>
        <p className={s.bootTitle}>DD · DATA CENTRE · PUNE</p>
        {BOOT.slice(0, n).map((l, i) => (
          <motion.p key={l} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} className={i === BOOT.length - 1 ? s.bootLast : undefined}>
            {l}
          </motion.p>
        ))}
        <div className={s.bootBar}>
          <motion.span initial={{ scaleX: 0 }} animate={{ scaleX: n / BOOT.length }} transition={{ duration: 0.3 }} />
        </div>
      </div>
    </motion.div>
  );
}

/* ---------- card content for each stop ---------- */

function Stagger({ children }) {
  return (
    <motion.div initial="h" animate="v" variants={{ v: { transition: { staggerChildren: 0.06, delayChildren: 0.12 } } }}>
      {children}
    </motion.div>
  );
}
const item = { h: { opacity: 0, y: 14, filter: "blur(6px)" }, v: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 0.6, ease } } };
const I = ({ children, className, as = "div" }) => {
  const C = motion[as];
  return (
    <C variants={item} className={className}>
      {children}
    </C>
  );
};

function CardBody({ id }) {
  const job = profile.experience[0];
  if (id === "hero")
    return (
      <Stagger>
        <I as="p" className={s.kicker}>{profile.name} · {profile.role} · {profile.location}</I>
        <I as="h1" className={s.heroName}>
          Welcome to my <em>data centre.</em>
        </I>
        <I as="p" className={s.lead}>{profile.tagline}</I>
        <I className={s.hint}>
          <span className={s.mouse} />
          <span className={s.onMouse}>Scroll to step inside</span>
          <span className={s.onTouch}>Swipe up to step inside</span>
        </I>
      </Stagger>
    );
  if (id === "about")
    return (
      <Stagger>
        <I className={s.aboutTop}>
          <img src={profile.photo} alt={profile.name} className={s.photo} />
          <div>
            <p className={s.kicker}>About · rack A1</p>
            <h2 className={s.title}>The engineer on call.</h2>
          </div>
        </I>
        <I as="p" className={s.body}>{profile.summary}</I>
        <I className={s.stats}>
          {profile.stats.map((st) => (
            <div key={st.label}>
              <strong>
                {st.value}
                <em>{st.suffix}</em>
              </strong>
              <span>{st.label}</span>
            </div>
          ))}
        </I>
      </Stagger>
    );
  if (id.startsWith("exp")) {
    const k = Number(id.slice(3));
    const g = job.groups[k];
    return (
      <Stagger>
        <I as="p" className={s.kicker}>
          Bay {pad(k + 1)} / 04 · {job.company}
        </I>
        <I as="h2" className={s.title}>{g.title}</I>
        <I as="p" className={s.meta}>
          {job.role} · {job.period}
        </I>
        <ul className={s.points}>
          {g.points.map((pt) => (
            <I as="li" key={pt}>
              {pt}
            </I>
          ))}
        </ul>
      </Stagger>
    );
  }
  if (id.startsWith("proj")) {
    const k = Number(id.slice(4));
    const p = profile.projects[k];
    return (
      <Stagger>
        <I as="p" className={s.kicker}>
          Screen {pad(k + 1)} · {p.kind} · {p.year}
        </I>
        <I as="h2" className={s.title}>{p.name}</I>
        <I as="p" className={s.body}>{p.description}</I>
        <ul className={s.points}>
          {p.highlights.map((h) => (
            <I as="li" key={h}>
              {h}
            </I>
          ))}
        </ul>
        <I className={s.chips}>
          {p.stack.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </I>
        {p.link && (
          <I>
            <a className={s.link} href={p.link} target="_blank" rel="noreferrer">
              Open on GitHub ↗
            </a>
          </I>
        )}
      </Stagger>
    );
  }
  if (id === "skills")
    return (
      <Stagger>
        <I className={s.skillsHead}>
          <div>
            <p className={s.kicker}>Toolkit · {flatSkills.length} modules online</p>
            <h2 className={s.title}>What runs the place.</h2>
          </div>
          <div className={s.creds}>
            <span>{profile.certifications[0].name} · {profile.certifications[0].year}</span>
            <span>{profile.education.degree} · {profile.education.school}</span>
          </div>
        </I>
        <div className={s.skillGrid}>
          {profile.skills.map((g) => (
            <I key={g.group} className={s.skillGroup}>
              <h4>{g.group}</h4>
              <p>{g.items.join(" · ")}</p>
            </I>
          ))}
        </div>
      </Stagger>
    );
  if (id === "contact")
    return (
      <Stagger>
        <I as="p" className={s.kicker}>Sunset over Pune · end of the tour</I>
        <I as="h2" className={s.contactTitle}>
          Let&apos;s build something <em>reliable.</em>
        </I>
        <I>
          <a className={s.mail} href={`mailto:${profile.email}`}>
            {profile.email}
          </a>
        </I>
        <I className={s.socials}>
          <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
          <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
          <a href={`tel:${profile.phone.replace(/\s/g, "")}`}>{profile.phone}</a>
        </I>
        <I as="p" className={s.meta}>Speaks {profile.languages.join(", ")}</I>
      </Stagger>
    );
  return null;
}

/* ---------- overlay: shows the card only while the camera rests at a stop ---------- */

function Overlay({ show }) {
  const [active, setActive] = useState(-1);
  const [near, setNear] = useState(0);
  const lenis = useLenis();
  useAnimationFrame(() => {
    const param = dcStore.alive ? dcStore.param : scrollToParam(window.scrollY, getVH());
    const k = Math.round(param);
    const a = Math.abs(param - k) < 0.06 ? k : -1;
    if (a !== active) setActive(a);
    if (k !== near) setNear(k);
  });
  const [menu, setMenu] = useState(false);
  const stop = active >= 0 ? STOPS[active] : null;
  const go = (i) => {
    setMenu(false);
    const y = scrollForStop(i, getVH());
    if (lenis) lenis.scrollTo(y, { duration: 1.6 });
    else window.scrollTo({ top: y, behavior: "smooth" });
  };
  useEffect(() => {
    if (!menu) return;
    lenis?.stop();
    const esc = (e) => e.key === "Escape" && setMenu(false);
    window.addEventListener("keydown", esc);
    return () => {
      lenis?.start();
      window.removeEventListener("keydown", esc);
    };
  }, [menu, lenis]);
  return (
    <>
      <motion.header className={s.hud} initial={{ opacity: 0, y: -10 }} animate={show ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, ease }}>
        <button className={s.brand} onClick={() => go(0)}>
          {profile.firstName}
          <span>.</span>
        </button>
        <div className={s.where}>
          <span className={s.dot} />
          <AnimatePresence mode="wait">
            <motion.span key={near} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -8, opacity: 0 }} transition={{ duration: 0.25 }}>
              {pad(near + 1)} / {pad(STOPS.length)} · {STOPS[near]?.label}
            </motion.span>
          </AnimatePresence>
        </div>
        <button className={s.cta} onClick={() => go(STOPS.length - 1)}>
          Contact
        </button>
        <button className={s.menuBtn} onClick={() => setMenu(true)} aria-label="Open stops menu" aria-expanded={menu}>
          <i />
          <i />
        </button>
      </motion.header>

      {/* phones and tablets: full-screen list of stops */}
      <AnimatePresence>
        {menu && (
          <motion.div
            className={s.menu}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.25 } }}
            role="dialog"
            aria-modal="true"
            aria-label="Stops"
            data-lenis-prevent
          >
            <button className={s.menuClose} onClick={() => setMenu(false)} aria-label="Close menu">
              ×
            </button>
            <p className={s.kicker}>Tour stops</p>
            <ol>
              {STOPS.map((st, i) => (
                <motion.li key={st.id} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.03 * i, duration: 0.5, ease }}>
                  <button onClick={() => go(i)} className={i === near ? s.menuOn : undefined}>
                    <span>{pad(i + 1)}</span>
                    {st.label}
                  </button>
                </motion.li>
              ))}
            </ol>
            <div className={s.menuFoot}>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
              <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn ↗</a>
              <a href={profile.github} target="_blank" rel="noreferrer">GitHub ↗</a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <nav className={s.rail} aria-label="Stops">
        {STOPS.map((st, i) => (
          <button key={st.id} onClick={() => go(i)} className={i === near ? s.railOn : undefined} aria-label={st.label}>
            <span className={s.railLabel}>{st.label}</span>
          </button>
        ))}
      </nav>

      <div className={s.stage}>
        <AnimatePresence mode="wait">
          {show && stop && (
            <motion.section
              key={stop.id}
              className={`${s.card} ${s[stop.side]}`}
              data-lenis-prevent
              initial={{ opacity: 0, y: 24, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -16, filter: "blur(8px)", transition: { duration: 0.35 } }}
              transition={{ duration: 0.7, ease }}
            >
              <CardBody id={stop.id} />
            </motion.section>
          )}
        </AnimatePresence>
      </div>
    </>
  );
}

/* ---------- page ---------- */

export default function DataCentreDesign() {
  const [ready, setReady] = useState(false);
  const [booted, setBooted] = useState(false);
  const [vh, setVh] = useState(0);
  useEffect(() => {
    const move = (e) => {
      if (e.pointerType !== "mouse") return; // no parallax from finger drags
      dcStore.pointerX = (e.clientX / window.innerWidth) * 2 - 1;
      dcStore.pointerY = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    setVh(getVH());
    let w = window.innerWidth;
    const resize = () => {
      if (window.innerWidth === w) return; // address bar moving, not a real resize
      w = window.innerWidth;
      // keep the visitor at the same stop after rotating the phone or resizing
      const param = dcStore.param;
      const next = getVH();
      setVh(next);
      requestAnimationFrame(() => window.scrollTo(0, scrollForStop(Math.round(param), next)));
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("resize", resize);
      dcStore.alive = false;
    };
  }, []);
  return (
    <SmoothScroll>
      <div className={s.root}>
        <DataCentre onReady={() => setReady(true)} />
        <div style={{ height: vh ? ((STOPS.length - 1) * STOP_VH + 1) * vh : `${((STOPS.length - 1) * STOP_VH + 1) * 100}vh` }} aria-hidden />
        <Overlay show={booted} />
        <AnimatePresence>{!booted && <Boot key="boot" ready={ready} onDone={() => setBooted(true)} />}</AnimatePresence>
      </div>
    </SmoothScroll>
  );
}

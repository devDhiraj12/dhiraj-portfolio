"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useVelocity,
  useAnimationFrame,
  useInView,
  animate,
  wrap,
} from "framer-motion";
import SmoothScroll from "@/components/SmoothScroll";
import DesignSwitcher from "@/components/DesignSwitcher";
import { profile, flatSkills } from "@/data/profile";
import s from "./editorial.module.css";

const ease = [0.22, 1, 0.36, 1];
const easeInOut = [0.76, 0, 0.24, 1];

/* ---------- loader ---------- */

function Loader({ onDone }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    const c = animate(0, 100, {
      duration: 2.1,
      ease: [0.65, 0, 0.35, 1],
      onUpdate: (v) => setN(Math.round(v)),
      onComplete: () => setTimeout(onDone, 250),
    });
    return () => c.stop();
  }, [onDone]);
  return (
    <>
      <motion.div className={s.loader} exit="exit" initial="init">
        {[0, 1, 2, 3, 4].map((i) => (
          <motion.div
            key={i}
            className={s.loaderCol}
            variants={{ init: { y: 0 }, exit: { y: "-100%", transition: { duration: 1, delay: i * 0.07, ease: easeInOut } } }}
          />
        ))}
      </motion.div>
      <motion.div className={s.loaderCount} exit={{ y: -80, opacity: 0, transition: { duration: 0.5, ease } }}>
        {n}
        <span style={{ fontSize: "0.3em" }}>%</span>
      </motion.div>
      <motion.div className={s.loaderName} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        Dhiraj Dagabaj · Portfolio 2026
      </motion.div>
    </>
  );
}

/* ---------- cursor ---------- */

function Cursor() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.5 });
  const [label, setLabel] = useState(null);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    const move = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
    };
    const over = (e) => {
      const el = e.target.closest("[data-cursor], a, button");
      setHover(!!el);
      setLabel(el?.dataset?.cursor || null);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerover", over);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerover", over);
    };
  }, [x, y]);
  const size = label ? 96 : hover ? 54 : 14;
  return (
    <motion.div
      className={s.cursor}
      style={{ x: sx, y: sy, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: size, height: size }}
      transition={{ type: "spring", stiffness: 300, damping: 24 }}
    >
      <AnimatePresence>
        {label && (
          <motion.span initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}>
            {label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

/* ---------- helpers ---------- */

function SplitChars({ text, start, delay = 0, className, stagger = 0.035 }) {
  return (
    <span className={`${s.line} ${className || ""}`}>
      {text.split("").map((c, i) => (
        <motion.span
          key={i}
          className={s.char}
          initial={{ y: "110%", rotate: 8 }}
          animate={start ? { y: "0%", rotate: 0 } : {}}
          transition={{ duration: 1.2, delay: delay + i * stagger, ease }}
        >
          {c === " " ? "\u00a0" : c}
        </motion.span>
      ))}
    </span>
  );
}

function Reveal({ children, delay = 0, className, style }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y: 50 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 1.1, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

function Magnetic({ children, strength = 0.4, ...rest }) {
  const ref = useRef(null);
  const x = useSpring(0, { stiffness: 180, damping: 14, mass: 0.5 });
  const y = useSpring(0, { stiffness: 180, damping: 14, mass: 0.5 });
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
      {...rest}
    >
      {children}
    </motion.div>
  );
}

function FillLink({ href, children, dark }) {
  return (
    <Magnetic strength={0.3}>
      <motion.a href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={s.pill} initial="rest" whileHover="hover" animate="rest">
        <motion.span
          className={s.pillFill}
          variants={{ rest: { y: "101%", borderRadius: "50% 50% 0 0" }, hover: { y: "0%", borderRadius: "999px" } }}
          transition={{ duration: 0.55, ease }}
          style={dark ? { background: "#141210" } : undefined}
        />
        <span className={s.pillText} style={{ color: "#fff" }}>
          {children}
        </span>
      </motion.a>
    </Magnetic>
  );
}

/* ---------- sections ---------- */

function RotatingBadge() {
  return (
    <motion.div className={s.badge} initial={{ scale: 0, rotate: -90 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: "spring", stiffness: 120, damping: 14, delay: 1.6 }}>
      <div className={s.badgeInner}>
        <motion.svg className={s.badgeText} viewBox="0 0 100 100" animate={{ rotate: 360 }} transition={{ duration: 14, repeat: Infinity, ease: "linear" }}>
          <defs>
            <path id="circ" d="M50,50 m-37,0 a37,37 0 1,1 74,0 a37,37 0 1,1 -74,0" />
          </defs>
          <text fill="#fff" fontSize="8.4" letterSpacing="1.6" fontFamily="var(--font-inter)">
            <textPath href="#circ">OPEN TO WORK • CLOUD DEVOPS • </textPath>
          </text>
        </motion.svg>
        <span style={{ fontSize: 26 }}>↓</span>
      </div>
    </motion.div>
  );
}

function Hero({ start }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const imgY = useTransform(scrollYProgress, [0, 1], ["-8%", "10%"]);
  const nameX = useTransform(scrollYProgress, [0, 1], [0, -180]);
  const nameX2 = useTransform(scrollYProgress, [0, 1], [0, 140]);
  return (
    <section ref={ref} className={s.hero} id="top">
      <div className={s.heroTop}>
        <motion.p className={s.heroIntro} initial={{ opacity: 0, y: 20 }} animate={start ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, delay: 0.9, ease }}>
          <b>{profile.role}</b> based in {profile.location}. I design and run AWS platforms on Kubernetes and Terraform, with pipelines that ship safely, every single day.
        </motion.p>
        <div style={{ position: "relative" }}>
          <motion.div
            className={s.photoArch}
            initial={{ clipPath: "inset(100% 0% 0% 0% round 999px 999px 24px 24px)" }}
            animate={start ? { clipPath: "inset(0% 0% 0% 0% round 999px 999px 24px 24px)" } : {}}
            transition={{ duration: 1.5, delay: 0.3, ease: easeInOut }}
            data-cursor="Hi!"
          >
            <motion.img src={profile.photo} alt={profile.name} style={{ y: imgY }} initial={{ scale: 1.4 }} animate={start ? { scale: 1 } : {}} transition={{ duration: 2.2, delay: 0.3, ease }} />
          </motion.div>
          {start && <RotatingBadge />}
        </div>
      </div>
      <h1 className={s.bigName}>
        <motion.div style={{ x: nameX }}>
          <SplitChars text="Dhiraj" start={start} delay={0.2} className={s.serif} />
        </motion.div>
        <motion.div style={{ x: nameX2, textAlign: "right" }}>
          <SplitChars text="Dagabaj" start={start} delay={0.4} className={s.nameSans} />
        </motion.div>
      </h1>
      <motion.div className={s.heroFoot} initial={{ opacity: 0 }} animate={start ? { opacity: 1 } : {}} transition={{ duration: 1, delay: 1.4 }}>
        <span>Cloud · DevOps · Platform</span>
        <span className={s.scrollHint}>
          Scroll
          <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}>
            ↓
          </motion.span>
        </span>
        <span>©2026</span>
      </motion.div>
    </section>
  );
}

function VelocityMarquee({ items, baseVelocity = -2.2 }) {
  const baseX = useMotionValue(0);
  const { scrollY } = useScroll();
  const vel = useVelocity(scrollY);
  const smoothVel = useSpring(vel, { damping: 50, stiffness: 400 });
  const factor = useTransform(smoothVel, [0, 1000], [0, 5], { clamp: false });
  const x = useTransform(baseX, (v) => `${wrap(-25, -50, v)}%`);
  const dir = useRef(1);
  useAnimationFrame((t, delta) => {
    let moveBy = dir.current * baseVelocity * (delta / 1000);
    if (factor.get() < 0) dir.current = -1;
    else if (factor.get() > 0) dir.current = 1;
    moveBy += dir.current * moveBy * factor.get();
    baseX.set(baseX.get() + moveBy);
  });
  const row = (
    <>
      {items.map((it) => (
        <span key={it} className={s.marqueeItem}>
          {it} <i>✺</i>
        </span>
      ))}
    </>
  );
  return (
    <div className={s.marquee}>
      <motion.div className={s.marqueeTrack} style={{ x }}>
        {row}
        {row}
        {row}
        {row}
      </motion.div>
    </div>
  );
}

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [8, 0]);
  return (
    <motion.span className={s.word} style={{ opacity, y }}>
      {children}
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

function About() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.85", "end 0.5"] });
  const words = profile.summary.split(" ");
  return (
    <section className={s.section} id="about">
      <div className={s.label}>About me</div>
      <p ref={ref} className={s.aboutText}>
        {words.map((w, i) => (
          <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
            {w}
          </Word>
        ))}
      </p>
      <div className={s.aboutGrid}>
        {profile.stats.map((st, i) => (
          <Reveal key={st.label} className={s.aboutStat} delay={i * 0.1}>
            <div className={s.aboutStatVal}>
              <Counter value={st.value} suffix={st.suffix} />
            </div>
            <div className={s.aboutStatLbl}>{st.label}</div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

function Experience() {
  const job = profile.experience[0];
  const [open, setOpen] = useState(0);
  return (
    <section className={s.section} id="experience" style={{ paddingTop: 40 }}>
      <div className={s.expHead}>
        <h2 className={s.h2}>
          <SplitOnView text="What I" />
          <LineReveal delay={0.15}><em>do daily</em></LineReveal>
        </h2>
        <Reveal className={s.expMeta}>
          <b>{job.company}</b>
          {job.role}
          <br />
          {job.period}
        </Reveal>
      </div>
      {job.groups.map((g, i) => (
        <Reveal key={g.title} className={s.expRow} delay={i * 0.05}>
          <motion.button className={s.expBtn} onClick={() => setOpen(open === i ? -1 : i)} whileHover="hover" initial="rest" animate="rest" data-cursor={open === i ? "Close" : "Open"}>
            <span className={s.expNo}>0{i + 1}</span>
            <motion.span className={s.expTitle} variants={{ rest: { x: 0 }, hover: { x: 18 } }} transition={{ duration: 0.5, ease }}>
              {g.title}
            </motion.span>
            <motion.span className={s.expPlus} animate={{ rotate: open === i ? 45 : 0, background: open === i ? "#ff4d1f" : "rgba(0,0,0,0)", color: open === i ? "#fff" : "#141210" }} transition={{ duration: 0.5, ease }}>
              +
            </motion.span>
          </motion.button>
          <AnimatePresence initial={false}>
            {open === i && (
              <motion.div className={s.expBody} initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: 0.7, ease: easeInOut }}>
                <ul className={s.expList}>
                  {g.points.map((p, j) => (
                    <motion.li key={p} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, delay: 0.15 + j * 0.06, ease }}>
                      {p}
                    </motion.li>
                  ))}
                </ul>
              </motion.div>
            )}
          </AnimatePresence>
        </Reveal>
      ))}
    </section>
  );
}

function LineReveal({ children, delay = 0 }) {
  return (
    <motion.span className={s.line} initial="h" whileInView="v" viewport={{ once: true, margin: "-40px" }}>
      <motion.span style={{ display: "inline-block" }} variants={{ h: { y: "110%" }, v: { y: 0 } }} transition={{ duration: 1.1, delay, ease }}>
        {children}
      </motion.span>
    </motion.span>
  );
}

function SplitOnView({ text }) {
  return <LineReveal>{text}</LineReveal>;
}

const palettes = [
  { bg: "#ff4d1f", fg: "#141210", blob: "#ffb199" },
  { bg: "#d9cdb8", fg: "#141210", blob: "#f3eee5" },
  { bg: "#2a2622", fg: "#f3eee5", blob: "#ff4d1f" },
];

function Projects() {
  const ref = useRef(null);
  const trackRef = useRef(null);
  const dist = useMotionValue(0);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 24, mass: 0.4 });
  const x = useTransform([smooth, dist], ([p, d]) => -p * d);
  useLayoutEffect(() => {
    const measure = () => {
      if (trackRef.current) dist.set(Math.max(0, trackRef.current.scrollWidth - window.innerWidth));
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [dist]);
  return (
    <section ref={ref} className={s.hWrap} id="work">
      <div className={s.hSticky}>
        <div className={s.hHeader}>
          <h2 className={s.h2}>
            Selected <em>work</em>
          </h2>
          <span style={{ opacity: 0.6, fontSize: 14 }}>({profile.projects.length}) projects · scroll →</span>
        </div>
        <motion.div ref={trackRef} className={s.hTrack} style={{ x }}>
          {profile.projects.map((p, i) => {
            const c = palettes[i % palettes.length];
            return (
              <ProjectCard key={p.name} p={p} c={c} i={i} progress={smooth} />
            );
          })}
        </motion.div>
        <div className={s.progress}>
          <motion.div className={s.progressFill} style={{ scaleX: smooth }} />
        </div>
      </div>
    </section>
  );
}

function ProjectCard({ p, c, i, progress }) {
  const rot = useTransform(progress, [0, 1], [i * 40, i * 40 + 160]);
  const blobX = useTransform(progress, [0, 1], ["10%", "-30%"]);
  return (
    <motion.a
      href={p.link || undefined}
      target={p.link ? "_blank" : undefined}
      rel="noreferrer"
      className={s.pCard}
      style={{ background: c.bg, color: c.fg }}
      whileHover={{ scale: 0.98 }}
      transition={{ duration: 0.6, ease }}
      data-cursor={p.link ? "GitHub" : "Work"}
    >
      <motion.div className={s.pBlob} style={{ width: 420, height: 420, right: -120, top: -140, background: c.blob, opacity: 0.55, rotate: rot, x: blobX, borderRadius: "42% 58% 63% 37% / 41% 44% 56% 59%" }} />
      <div className={s.pCardTop} style={{ position: "relative" }}>
        <span>0{i + 1} / {p.kind}</span>
        <span>{p.year}</span>
      </div>
      <div style={{ position: "relative" }}>
        <div className={s.pName}>
          {i === 0 ? (
            <>
              Infra<em>Lens</em>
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
      </div>
    </motion.a>
  );
}

function Skills() {
  return (
    <section className={s.section} id="skills">
      <div className={s.expHead}>
        <h2 className={s.h2}>
          <SplitOnView text="The" />
          <LineReveal delay={0.12}><em>toolbox</em></LineReveal>
        </h2>
      </div>
      <div className={s.skillGrid}>
        {profile.skills.map((g, i) => (
          <motion.div
            key={g.group}
            className={s.skillCell}
            initial="rest"
            whileHover="hover"
            animate="rest"
          >
            <motion.div className={s.skillHover} variants={{ rest: { scaleY: 0 }, hover: { scaleY: 1 } }} transition={{ duration: 0.6, ease }} />
            <motion.div initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.9, delay: (i % 4) * 0.08, ease }}>
              <motion.h3 variants={{ rest: { color: "#141210" }, hover: { color: "#fff" } }}>{g.group}</motion.h3>
              <ul>
                {g.items.map((it, j) => (
                  <motion.li key={it} variants={{ rest: { x: 0, color: "#6d665c" }, hover: { x: 8, color: "#fff", transition: { delay: j * 0.03 } } }}>
                    {it}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </motion.div>
        ))}
      </div>
      <div className={s.cred} style={{ marginTop: 100 }}>
        <Reveal className={s.credItem}>
          <small>Certification</small>
          <h3>{profile.certifications[0].name}</h3>
          <span style={{ color: "#6d665c" }}>Amazon Web Services · {profile.certifications[0].year}</span>
        </Reveal>
        <Reveal className={s.credItem} delay={0.1}>
          <small>Education</small>
          <h3>{profile.education.degree}</h3>
          <span style={{ color: "#6d665c" }}>{profile.education.school}</span>
        </Reveal>
      </div>
    </section>
  );
}

function PuneClock() {
  const [t, setT] = useState("");
  useEffect(() => {
    const f = () => setT(new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    f();
    const id = setInterval(f, 1000);
    return () => clearInterval(id);
  }, []);
  return <span>Pune, IN · {t} IST</span>;
}

function Contact() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "start start"] });
  const y = useTransform(scrollYProgress, [0, 1], [120, 0]);
  return (
    <section ref={ref} className={s.contact} id="contact">
      <motion.div style={{ y }}>
        <h2 className={s.contactTitle}>
          <SplitOnView text="Let's work" />
          <LineReveal delay={0.12}><em>together.</em></LineReveal>
        </h2>
        <div className={s.contactRow}>
          <div className={s.contactLinks}>
            <FillLink href={`mailto:${profile.email}`}>{profile.email}</FillLink>
            <FillLink href={`tel:${profile.phone.replace(/\s/g, "")}`}>{profile.phone}</FillLink>
            <FillLink href={profile.linkedin}>LinkedIn</FillLink>
            <FillLink href={profile.github}>GitHub</FillLink>
          </div>
          <Magnetic strength={0.5}>
            <motion.a href={`mailto:${profile.email}`} className={s.circleBtn} initial="rest" whileHover="hover" animate="rest" data-cursor="Mail">
              <motion.span className={s.circleFill} variants={{ rest: { scale: 0 }, hover: { scale: 1 } }} transition={{ duration: 0.6, ease }} />
              <motion.span style={{ position: "relative" }} variants={{ rest: { color: "#fff" }, hover: { color: "#141210" } }}>
                Get in
                <br />
                touch
              </motion.span>
            </motion.a>
          </Magnetic>
        </div>
        <div className={s.foot}>
          <PuneClock />
          <span>Speaks English · Hindi · Marathi</span>
          <span>© 2026 {profile.name}</span>
        </div>
      </motion.div>
    </section>
  );
}

/* ---------- page ---------- */

export default function EditorialDesign() {
  const [ready, setReady] = useState(false);
  return (
    <SmoothScroll>
      <div className={s.root}>
        <AnimatePresence>{!ready && <Loader key="l" onDone={() => setReady(true)} />}</AnimatePresence>
        <Cursor />
        <motion.nav className={s.nav} initial={{ opacity: 0, y: -20 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, delay: 0.6, ease }}>
          <a href="#top" style={{ fontFamily: "var(--font-serif)", fontSize: 22 }}>
            Dhiraj®
          </a>
          <div className={s.navLinks}>
            <a href="#about">About</a>
            <a href="#experience">Experience</a>
            <a href="#work">Work</a>
            <a href="#skills">Skills</a>
            <a href="#contact">Contact</a>
          </div>
        </motion.nav>
        <main>
          <Hero start={ready} />
          <VelocityMarquee items={flatSkills.slice(0, 14)} />
          <About />
          <Experience />
          <Projects />
          <Skills />
          <Contact />
        </main>
        <DesignSwitcher />
      </div>
    </SmoothScroll>
  );
}

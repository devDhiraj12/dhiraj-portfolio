"use client";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useMotionValueEvent,
  useInView,
  animate,
} from "framer-motion";
import SmoothScroll from "@/components/SmoothScroll";
import DesignSwitcher from "@/components/DesignSwitcher";
import { profile, flatSkills } from "@/data/profile";
import s from "./cinematic.module.css";

const ease = [0.22, 1, 0.36, 1];
const slow = [0.16, 1, 0.3, 1];

/* ---------- intro: a line of light opens into the name ---------- */

function Intro({ onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 2300);
    return () => clearTimeout(t);
  }, [onDone]);
  return (
    <motion.div className={s.intro} exit={{ opacity: 0, transition: { duration: 0.9, ease } }}>
      <motion.div
        className={s.introLine}
        initial={{ scaleX: 0, opacity: 0 }}
        animate={{ scaleX: 1, opacity: [0, 1, 1, 0] }}
        transition={{ duration: 1.6, ease: slow, times: [0, 0.2, 0.7, 1] }}
      />
      <motion.p
        className={s.introName}
        initial={{ opacity: 0, letterSpacing: "0.9em", filter: "blur(12px)" }}
        animate={{ opacity: 1, letterSpacing: "0.42em", filter: "blur(0px)" }}
        transition={{ duration: 1.6, delay: 0.35, ease: slow }}
      >
        {profile.name.toUpperCase()}
      </motion.p>
    </motion.div>
  );
}

/* ---------- nav: hides on scroll down, returns on scroll up ---------- */

function Nav({ show }) {
  const { scrollY, scrollYProgress } = useScroll();
  const [hidden, setHidden] = useState(false);
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });
  useMotionValueEvent(scrollY, "change", (y) => {
    const prev = scrollY.getPrevious() ?? 0;
    setHidden(y > prev && y > 160);
  });
  return (
    <>
      <motion.div className={s.progress} style={{ scaleX: bar }} />
      <motion.header
        className={s.nav}
        initial={{ y: -30, opacity: 0 }}
        animate={{ y: show && !hidden ? 0 : -90, opacity: show ? 1 : 0 }}
        transition={{ type: "spring", stiffness: 220, damping: 28 }}
      >
        <a href="#top" className={s.brand}>
          {profile.firstName}
          <span>.</span>
        </a>
        <nav className={s.links}>
          <a href="#story">Story</a>
          <a href="#work">Work</a>
          <a href="#projects">Projects</a>
          <a href="#stack">Stack</a>
        </nav>
        <a href="#contact" className={s.navCta}>
          Get in touch
        </a>
      </motion.header>
    </>
  );
}

/* ---------- hero: headline, then the photo rises out of the dark ---------- */

function Hero({ show }) {
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const headScale = useTransform(p, [0, 0.35], [1, 0.82]);
  const headOpacity = useTransform(p, [0, 0.3], [1, 0]);
  const headBlur = useTransform(p, [0, 0.3], ["blur(0px)", "blur(10px)"]);
  const photoScale = useTransform(p, [0.12, 0.7], [0.55, 1]);
  const photoBright = useTransform(p, [0.12, 0.55], ["brightness(0) contrast(1.2)", "brightness(1) contrast(1)"]);
  const photoRadius = useTransform(p, [0.12, 0.7], [220, 36]);
  const glow = useTransform(p, [0.2, 0.7], [0, 1]);
  const photoOpacity = useTransform(p, [0.1, 0.3], [0, 1]);
  const capOpacity = useTransform(p, [0.62, 0.8], [0, 1]);
  const capY = useTransform(p, [0.62, 0.8], [40, 0]);
  const words = ["Cloud", "infrastructure,", "engineered", "to", "last."];
  return (
    <section ref={ref} className={s.heroTrack} id="top">
      <div className={s.heroSticky}>
        <motion.div className={s.heroHead} style={{ scale: headScale, opacity: headOpacity, filter: headBlur }}>
          <motion.p
            className={s.eyebrow}
            initial={{ opacity: 0, y: 14 }}
            animate={show ? { opacity: 1, y: 0 } : {}}
            transition={{ duration: 1, delay: 0.1, ease }}
          >
            {profile.role} · {profile.location}
          </motion.p>
          <h1 className={s.heroTitle}>
            {words.map((w, i) => (
              <motion.span
                key={i}
                className={i === 2 ? s.accentWord : undefined}
                initial={{ opacity: 0, y: 40, filter: "blur(14px)" }}
                animate={show ? { opacity: 1, y: 0, filter: "blur(0px)" } : {}}
                transition={{ duration: 1.3, delay: 0.25 + i * 0.12, ease: slow }}
              >
                {w}
              </motion.span>
            ))}
          </h1>
          <motion.p
            className={s.heroSub}
            initial={{ opacity: 0 }}
            animate={show ? { opacity: 1 } : {}}
            transition={{ duration: 1.4, delay: 1.1 }}
          >
            {profile.tagline}
          </motion.p>
          <motion.div
            className={s.scrollCue}
            initial={{ opacity: 0 }}
            animate={show ? { opacity: 1 } : {}}
            transition={{ delay: 1.6, duration: 1 }}
          >
            <span />
            Scroll
          </motion.div>
        </motion.div>

        <motion.div className={s.photoWrap} style={{ scale: photoScale, borderRadius: photoRadius, opacity: photoOpacity }}>
          <motion.img src={profile.photo} alt={profile.name} className={s.photo} style={{ filter: photoBright }} />
          <motion.div className={s.photoGlow} style={{ opacity: glow }} />
        </motion.div>
        <motion.div className={s.photoCaption} style={{ opacity: capOpacity, y: capY }}>
          <h2>{profile.name}</h2>
          <p>{profile.role} · 3+ years on AWS</p>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------- story: words light up as you read ---------- */

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.14, 1]);
  return (
    <motion.span style={{ opacity }} className={s.word}>
      {children}{" "}
    </motion.span>
  );
}

function Story() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.8", "end 0.45"] });
  const words = profile.summary.split(" ");
  return (
    <section className={s.story} id="story">
      <p className={s.kicker}>The story</p>
      <p ref={ref} className={s.storyText}>
        {words.map((w, i) => (
          <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>
            {w}
          </Word>
        ))}
      </p>
    </section>
  );
}

/* ---------- numbers ---------- */

function Counter({ value, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-20% 0px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 2.2, ease: slow, onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {v}
      <em>{suffix}</em>
    </span>
  );
}

function Numbers() {
  return (
    <section className={s.numbers}>
      {profile.stats.map((st, i) => (
        <motion.div
          key={st.label}
          className={s.stat}
          initial={{ opacity: 0, y: 60 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-15% 0px" }}
          transition={{ duration: 1.2, delay: i * 0.12, ease: slow }}
        >
          <div className={s.statValue}>
            <Counter value={st.value} suffix={st.suffix} />
          </div>
          <motion.div
            className={s.statLine}
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 1.4, delay: 0.3 + i * 0.12, ease: slow }}
          />
          <p>{st.label}</p>
        </motion.div>
      ))}
    </section>
  );
}

/* ---------- work: pinned scene, chapters change as you scroll ---------- */

function Work() {
  const job = profile.experience[0];
  const groups = job.groups;
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const [active, setActive] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setActive(Math.min(groups.length - 1, Math.max(0, Math.floor(v * groups.length))));
  });
  const fill = useTransform(scrollYProgress, [0, 1], ["0%", "100%"]);
  return (
    <section ref={ref} className={s.workTrack} id="work" style={{ height: `${groups.length * 90 + 60}vh` }}>
      <div className={s.workSticky}>
        <div className={s.workLeft}>
          <p className={s.kicker}>Where I work</p>
          <h2 className={s.workTitle}>
            {job.company}
            <span>{job.role}</span>
          </h2>
          <p className={s.workMeta}>
            {job.period} · {job.place}
          </p>
          <ol className={s.chapters}>
            {groups.map((g, i) => (
              <li key={g.title} className={i === active ? s.chapterOn : undefined}>
                <span>{String(i + 1).padStart(2, "0")}</span>
                {g.title}
              </li>
            ))}
          </ol>
          <div className={s.workRail}>
            <motion.div style={{ height: fill }} />
          </div>
        </div>
        <div className={s.workRight}>
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              className={s.chapterCard}
              initial={{ opacity: 0, y: 50, filter: "blur(10px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -40, filter: "blur(10px)" }}
              transition={{ duration: 0.7, ease }}
            >
              <p className={s.chapterNo}>Chapter {String(active + 1).padStart(2, "0")}</p>
              <h3>{groups[active].title}</h3>
              <ul>
                {groups[active].points.map((pt, i) => (
                  <motion.li
                    key={pt}
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.7, delay: 0.15 + i * 0.08, ease }}
                  >
                    {pt}
                  </motion.li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

/* ---------- projects: product style reveals with a light sweep ---------- */

function Project({ p, i }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [120, -120]);
  const scale = useTransform(scrollYProgress, [0, 0.45], [0.86, 1]);
  const inView = useInView(ref, { once: true, margin: "-25% 0px" });
  return (
    <article ref={ref} className={s.project}>
      <motion.p
        className={s.projectKind}
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.9, ease }}
      >
        {String(i + 1).padStart(2, "0")} · {p.kind} · {p.year}
      </motion.p>
      <h3 className={`${s.projectName} ${inView ? s.sweep : ""}`}>{p.name}</h3>
      <motion.p
        className={s.projectDesc}
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 1, delay: 0.15, ease }}
      >
        {p.description}
      </motion.p>
      <motion.div className={s.projectPanel} style={{ y, scale }}>
        <div className={s.panelGlow} />
        <ul>
          {p.highlights.map((h, k) => (
            <motion.li
              key={h}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8, delay: 0.2 + k * 0.1, ease }}
            >
              <span>{String(k + 1).padStart(2, "0")}</span>
              {h}
            </motion.li>
          ))}
        </ul>
        <div className={s.stack}>
          {p.stack.map((t) => (
            <span key={t}>{t}</span>
          ))}
        </div>
        {p.link && (
          <a href={p.link} target="_blank" rel="noreferrer" className={s.projectLink}>
            View on GitHub →
          </a>
        )}
      </motion.div>
    </article>
  );
}

function Projects() {
  return (
    <section className={s.projects} id="projects">
      <p className={s.kicker}>Selected work</p>
      {profile.projects.map((p, i) => (
        <Project key={p.name} p={p} i={i} />
      ))}
    </section>
  );
}

/* ---------- stack: two rails drifting in opposite directions ---------- */

function Stack() {
  const half = Math.ceil(flatSkills.length / 2);
  const rows = [flatSkills.slice(0, half), flatSkills.slice(half)];
  return (
    <section className={s.stackSec} id="stack">
      <p className={s.kicker}>The toolkit</p>
      <h2 className={s.bigLine}>
        Forty tools. <span>One calm system.</span>
      </h2>
      {rows.map((row, r) => (
        <div key={r} className={s.rail}>
          <div className={`${s.railInner} ${r ? s.railReverse : ""}`}>
            {[...row, ...row].map((t, i) => (
              <span key={i}>{t}</span>
            ))}
          </div>
        </div>
      ))}
      <div className={s.creds}>
        <div>
          <p>Certification</p>
          <h4>{profile.certifications[0].name}</h4>
          <span>{profile.certifications[0].year}</span>
        </div>
        <div>
          <p>Education</p>
          <h4>{profile.education.degree}</h4>
          <span>{profile.education.school}</span>
        </div>
        <div>
          <p>Languages</p>
          <h4>{profile.languages.join(" · ")}</h4>
          <span>Comfortable in all three</span>
        </div>
      </div>
    </section>
  );
}

/* ---------- contact: spotlight follows the cursor, magnetic button ---------- */

function Magnetic({ children, className, href }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 200, damping: 15 });
  const sy = useSpring(y, { stiffness: 200, damping: 15 });
  return (
    <motion.a
      href={href}
      className={className}
      style={{ x: sx, y: sy }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        x.set((e.clientX - r.left - r.width / 2) * 0.3);
        y.set((e.clientY - r.top - r.height / 2) * 0.3);
      }}
      onPointerLeave={() => {
        x.set(0);
        y.set(0);
      }}
    >
      {children}
    </motion.a>
  );
}

function Contact() {
  const ref = useRef(null);
  const mx = useMotionValue(50);
  const my = useMotionValue(50);
  const bg = useTransform([mx, my], ([a, b]) => `radial-gradient(600px circle at ${a}% ${b}%, rgba(255,106,43,0.16), transparent 60%)`);
  return (
    <section
      ref={ref}
      className={s.contact}
      id="contact"
      onPointerMove={(e) => {
        const r = ref.current.getBoundingClientRect();
        mx.set(((e.clientX - r.left) / r.width) * 100);
        my.set(((e.clientY - r.top) / r.height) * 100);
      }}
    >
      <motion.div className={s.spot} style={{ background: bg }} />
      <p className={s.kicker}>Next chapter</p>
      <h2 className={s.contactTitle}>
        {["Let's", "build", "something"].map((w, i) => (
          <motion.span
            key={w}
            initial={{ opacity: 0, y: 50, filter: "blur(12px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true }}
            transition={{ duration: 1.2, delay: i * 0.1, ease: slow }}
          >
            {w}
          </motion.span>
        ))}
        <motion.span
          className={s.accentWord}
          initial={{ opacity: 0, y: 50, filter: "blur(12px)" }}
          whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          viewport={{ once: true }}
          transition={{ duration: 1.2, delay: 0.35, ease: slow }}
        >
          reliable.
        </motion.span>
      </h2>
      <Magnetic href={`mailto:${profile.email}`} className={s.mailBtn}>
        {profile.email}
      </Magnetic>
      <div className={s.socials}>
        <a href={profile.linkedin} target="_blank" rel="noreferrer">LinkedIn</a>
        <a href={profile.github} target="_blank" rel="noreferrer">GitHub</a>
        <a href={`tel:${profile.phone.replace(/\s/g, "")}`}>{profile.phone}</a>
      </div>
      <footer className={s.footer}>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>{profile.location}</span>
      </footer>
    </section>
  );
}

/* ---------- page ---------- */

export default function CinematicDesign() {
  const [ready, setReady] = useState(false);
  return (
    <SmoothScroll>
      <div className={s.root}>
        <div className={s.grain} />
        <AnimatePresence>{!ready && <Intro key="intro" onDone={() => setReady(true)} />}</AnimatePresence>
        <Nav show={ready} />
        <main>
          <Hero show={ready} />
          <Story />
          <Numbers />
          <Work />
          <Projects />
          <Stack />
          <Contact />
        </main>
        <DesignSwitcher />
      </div>
    </SmoothScroll>
  );
}

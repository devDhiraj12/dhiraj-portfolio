"use client";
import { useEffect, useRef, useState } from "react";
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useMotionValue,
  useInView,
  animate,
} from "framer-motion";
import SmoothScroll from "@/components/SmoothScroll";
import DesignSwitcher from "@/components/DesignSwitcher";
import { profile } from "@/data/profile";
import s from "./console.module.css";

const ease = [0.22, 1, 0.36, 1];
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&*<>/";

/* ---------- small building blocks ---------- */

function Scramble({ text, start, delay = 0, className }) {
  const [out, setOut] = useState(text.replace(/./g, "\u00a0"));
  useEffect(() => {
    if (!start) return;
    let frame = 0;
    let id;
    const total = 26;
    const t = setTimeout(() => {
      id = setInterval(() => {
        frame++;
        const reveal = Math.floor((frame / total) * text.length);
        setOut(
          text
            .split("")
            .map((c, i) => (c === " " ? " " : i < reveal ? c : CHARS[Math.floor(Math.random() * CHARS.length)]))
            .join("")
        );
        if (frame >= total) {
          clearInterval(id);
          setOut(text);
        }
      }, 38);
    }, delay * 1000);
    return () => {
      clearTimeout(t);
      clearInterval(id);
    };
  }, [start, text, delay]);
  return <span className={className}>{out}</span>;
}

function Counter({ value, decimals = 0, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-80px" });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 2.2, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(x) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {v.toFixed(decimals)}
      <em>{suffix}</em>
    </span>
  );
}

function Reveal({ children, delay = 0, y = 40, className, style }) {
  return (
    <motion.div
      className={className}
      style={style}
      initial={{ opacity: 0, y, filter: "blur(8px)" }}
      whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{ duration: 1, delay, ease }}
    >
      {children}
    </motion.div>
  );
}

function Magnetic({ children, className, href, strength = 0.35 }) {
  const ref = useRef(null);
  const x = useSpring(0, { stiffness: 200, damping: 15, mass: 0.4 });
  const y = useSpring(0, { stiffness: 200, damping: 15, mass: 0.4 });
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    x.set((e.clientX - (r.left + r.width / 2)) * strength);
    y.set((e.clientY - (r.top + r.height / 2)) * strength);
  };
  const reset = () => {
    x.set(0);
    y.set(0);
  };
  return (
    <motion.a
      ref={ref}
      href={href}
      target={href?.startsWith("http") ? "_blank" : undefined}
      rel="noreferrer"
      className={className}
      style={{ x, y }}
      onMouseMove={onMove}
      onMouseLeave={reset}
      whileTap={{ scale: 0.95 }}
    >
      {children}
    </motion.a>
  );
}

function TiltCard({ children, className }) {
  const ref = useRef(null);
  const rx = useSpring(0, { stiffness: 150, damping: 18 });
  const ry = useSpring(0, { stiffness: 150, damping: 18 });
  const onMove = (e) => {
    const r = ref.current.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    ref.current.style.setProperty("--cx", `${px * 100}%`);
    ref.current.style.setProperty("--cy", `${py * 100}%`);
    ry.set((px - 0.5) * 10);
    rx.set(-(py - 0.5) * 10);
  };
  return (
    <motion.div
      ref={ref}
      className={className}
      style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }}
      onMouseMove={onMove}
      onMouseLeave={() => {
        rx.set(0);
        ry.set(0);
      }}
      initial={{ opacity: 0, y: 60 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 1, ease }}
    >
      {children}
    </motion.div>
  );
}

/* ---------- boot screen ---------- */

const bootLines = [
  ["[ OK ]", "Initialising cloud runtime"],
  ["[ OK ]", "Mounting /home/dhiraj"],
  ["[ OK ]", "Provisioning VPC ap-south-1 (Pune edge)"],
  ["[ OK ]", "terraform apply -auto-approve"],
  ["[ OK ]", "kubectl rollout status deploy/portfolio"],
  ["[ OK ]", "All systems operational"],
];

function Boot({ onDone }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (n < bootLines.length) {
      const t = setTimeout(() => setN(n + 1), 170 + Math.random() * 120);
      return () => clearTimeout(t);
    }
    const t = setTimeout(onDone, 380);
    return () => clearTimeout(t);
  }, [n, onDone]);
  return (
    <motion.div
      className={s.boot}
      exit={{ clipPath: "inset(0 0 100% 0)" }}
      initial={{ clipPath: "inset(0 0 0% 0)" }}
      transition={{ duration: 0.9, ease: [0.76, 0, 0.24, 1] }}
    >
      {bootLines.slice(0, n).map(([a, b], i) => (
        <motion.p key={i} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25 }}>
          <span className={s.ok}>{a}</span> <span className={s.dim}>{b}</span>
        </motion.p>
      ))}
      <p>
        <span className={s.cursor} />
      </p>
      <motion.div
        style={{ height: 2, background: "#3dffa8", marginTop: 18, transformOrigin: "left", boxShadow: "0 0 14px #3dffa8" }}
        initial={{ scaleX: 0 }}
        animate={{ scaleX: n / bootLines.length }}
        transition={{ duration: 0.3 }}
      />
    </motion.div>
  );
}

/* ---------- hero terminal ---------- */

const CMD = "kubectl get pods -n dhiraj";
const pods = [
  ["aws-architect-7f9c", "1/1", "Running", "3y"],
  ["k8s-orchestrator-2b1d", "1/1", "Running", "3y"],
  ["terraform-modules-x9a", "1/1", "Running", "3y"],
  ["cicd-gitops-5kq2", "1/1", "Running", "3y"],
];

function HeroTerminal({ start }) {
  const [typed, setTyped] = useState("");
  const [rows, setRows] = useState(0);
  useEffect(() => {
    if (!start) return;
    let i = 0;
    let t;
    const type = () => {
      i++;
      setTyped(CMD.slice(0, i));
      if (i < CMD.length) t = setTimeout(type, 38 + Math.random() * 50);
      else t = setTimeout(() => showRows(1), 350);
    };
    const showRows = (r) => {
      setRows(r);
      if (r < pods.length + 1) t = setTimeout(() => showRows(r + 1), 140);
    };
    t = setTimeout(type, 900);
    return () => clearTimeout(t);
  }, [start]);
  return (
    <motion.div
      className={s.terminal}
      initial={{ opacity: 0, y: 30, scale: 0.97 }}
      animate={start ? { opacity: 1, y: 0, scale: 1 } : {}}
      transition={{ duration: 1, delay: 0.6, ease }}
    >
      <div className={s.termBar}>
        <i style={{ background: "#ff5f6d" }} />
        <i style={{ background: "#ffc857" }} />
        <i style={{ background: "#3dffa8" }} />
        <span style={{ marginLeft: 8 }}>dhiraj@eks-prod: ~</span>
      </div>
      <div className={s.termBody}>
        <div>
          <span className={s.prompt}>➜ ~ </span>
          {typed}
          {rows === 0 && <span className={s.cursor} />}
        </div>
        {rows > 0 && (
          <motion.div className={`${s.row} ${s.head}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <span>NAME</span>
            <span>READY</span>
            <span>STATUS</span>
            <span>AGE</span>
          </motion.div>
        )}
        {pods.slice(0, Math.max(0, rows - 1)).map((p) => (
          <motion.div key={p[0]} className={s.row} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.3 }}>
            <span>{p[0]}</span>
            <span>{p[1]}</span>
            <span className={s.running}>● {p[2]}</span>
            <span>{p[3]}</span>
          </motion.div>
        ))}
        {rows > pods.length && (
          <div>
            <span className={s.prompt}>➜ ~ </span>
            <span className={s.cursor} />
          </div>
        )}
      </div>
    </motion.div>
  );
}

/* ---------- sections ---------- */

function Hero({ start }) {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const yText = useTransform(scrollYProgress, [0, 1], [0, -120]);
  const yPhoto = useTransform(scrollYProgress, [0, 1], [0, 80]);
  const fade = useTransform(scrollYProgress, [0, 0.8], [1, 0]);
  return (
    <section ref={ref} className={s.hero} id="top">
      <motion.div style={{ y: yText, opacity: fade }}>
        <motion.div className={s.kicker} initial={{ opacity: 0, x: -20 }} animate={start ? { opacity: 1, x: 0 } : {}} transition={{ duration: 0.8, ease }}>
          {profile.role} · {profile.location}
        </motion.div>
        <h1 className={s.name}>
          <Scramble text={profile.firstName.toUpperCase()} start={start} delay={0.1} />
          <span className={s.outline}>
            <Scramble text={profile.lastName.toUpperCase()} start={start} delay={0.35} />
          </span>
        </h1>
        <motion.p className={s.lede} initial={{ opacity: 0, y: 20 }} animate={start ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, delay: 0.5, ease }}>
          {profile.tagline} AWS, Kubernetes, Terraform and CI/CD, shipped for multi-tenant SaaS in production.
        </motion.p>
        <HeroTerminal start={start} />
      </motion.div>

      <motion.div
        className={s.photoWrap}
        style={{ y: yPhoto }}
        initial={{ opacity: 0 }}
        animate={start ? { opacity: 1 } : {}}
        transition={{ duration: 0.6, delay: 0.3 }}
      >
        <motion.div
          className={s.photoFrame}
          initial={{ clipPath: "inset(100% 0 0 0)" }}
          animate={start ? { clipPath: "inset(0% 0 0 0)" } : {}}
          transition={{ duration: 1.4, delay: 0.3, ease: [0.76, 0, 0.24, 1] }}
        >
          <motion.img
            src={profile.photo}
            alt={profile.name}
            initial={{ scale: 1.3 }}
            animate={start ? { scale: 1 } : {}}
            transition={{ duration: 2, delay: 0.3, ease }}
          />
          <div className={s.scan} />
          <motion.div className={s.scanBeam} animate={{ top: ["-30%", "100%"] }} transition={{ duration: 3.2, repeat: Infinity, ease: "linear", repeatDelay: 1.2 }} />
        </motion.div>
        <span className={`${s.corner} ${s.tl}`} />
        <span className={`${s.corner} ${s.tr}`} />
        <span className={`${s.corner} ${s.bl}`} />
        <span className={`${s.corner} ${s.br}`} />
        <motion.div
          className={s.photoTag}
          initial={{ opacity: 0, x: -20 }}
          animate={start ? { opacity: 1, x: 0 } : {}}
          transition={{ duration: 0.8, delay: 1.4, ease }}
        >
          <b>●</b> AWS Certified Developer
          <br />
          <span style={{ color: "#6f8f86" }}>status: open to opportunities</span>
        </motion.div>
      </motion.div>
    </section>
  );
}

function Stats() {
  return (
    <div className={s.stats}>
      {profile.stats.map((st, i) => (
        <Reveal key={st.label} className={s.stat} delay={i * 0.08}>
          <div className={s.statVal}>
            <Counter value={st.value} decimals={st.decimals} suffix={st.suffix} />
          </div>
          <div className={s.statLbl}>{st.label}</div>
        </Reveal>
      ))}
    </div>
  );
}

const stages = [
  { icon: "⎇", name: "Commit", tool: "Git · PR review", log: "push origin feature/infra → webhook fired" },
  { icon: "▣", name: "Build", tool: "Docker multi-stage", log: "docker build --target=runtime · 142MB → 61MB" },
  { icon: "✓", name: "Test", tool: "Jenkins · Actions", log: "312 tests passed in 48s" },
  { icon: "⛨", name: "Scan", tool: "ECR · InfraLens", log: "0 HIGH · 2 MEDIUM · plan cost +$4.20/mo" },
  { icon: "⎈", name: "Deploy", tool: "ArgoCD GitOps", log: "argocd app sync portfolio · Healthy" },
  { icon: "◉", name: "Observe", tool: "Prometheus · Grafana", log: "p99 latency 84ms · error rate 0.00%" },
];

function Pipeline() {
  const ref = useRef(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 90, damping: 22 });
  const fill = useTransform(smooth, [0.05, 0.9], [0, 1]);
  const [active, setActive] = useState(-1);
  useEffect(
    () =>
      smooth.on("change", (v) => {
        const idx = Math.min(stages.length - 1, Math.floor(((v - 0.05) / 0.85) * stages.length));
        setActive(v < 0.05 ? -1 : idx);
      }),
    [smooth]
  );
  return (
    <section ref={ref} className={s.pipeWrap} id="pipeline">
      <div className={s.pipeSticky}>
        <div className={s.secHead}>
          <span className={s.secNo}>02 /</span>
          <h2 className={s.secTitle}>How I ship to production</h2>
        </div>
        <div className={s.pipe}>
          <div className={s.pipeTrack}>
            <motion.div className={s.pipeFill} style={{ scaleX: fill }} />
          </div>
          {stages.map((st, i) => {
            const on = i <= active;
            return (
              <div key={st.name} className={s.stage}>
                <motion.div
                  className={s.stageIcon}
                  animate={{
                    borderColor: on ? "rgba(61,255,168,0.9)" : "rgba(255,255,255,0.1)",
                    color: on ? "#3dffa8" : "#6f8f86",
                    boxShadow: on ? "0 0 32px rgba(61,255,168,0.35)" : "0 0 0 rgba(0,0,0,0)",
                    scale: i === active ? 1.12 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 260, damping: 20 }}
                >
                  {st.icon}
                </motion.div>
                <motion.div className={s.stageName} animate={{ opacity: on ? 1 : 0.4 }}>
                  {st.name}
                </motion.div>
                <div className={s.stageTool}>{st.tool}</div>
              </div>
            );
          })}
        </div>
        <div className={s.pipeLog}>
          <AnimatePresence mode="wait">
            <motion.div
              key={active}
              initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
              transition={{ duration: 0.3 }}
            >
              {active < 0 ? "scroll to run the pipeline ↓" : <><span style={{ color: "#3dffa8" }}>$</span> {stages[active].log}</>}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

function Experience() {
  const job = profile.experience[0];
  const [tab, setTab] = useState(0);
  return (
    <section className={s.section} id="experience">
      <Reveal className={s.secHead}>
        <span className={s.secNo}>03 /</span>
        <h2 className={s.secTitle}>Experience log</h2>
      </Reveal>
      <div className={s.expGrid}>
        <Reveal className={s.expMeta}>
          <div className={s.expRole}>{job.role}</div>
          <div className={s.expCo}>@ {job.company}</div>
          <div className={s.expPeriod}>
            {job.period} · {job.place}
          </div>
          <div className={s.tabs}>
            {job.groups.map((g, i) => (
              <button key={g.title} className={`${s.tab} ${tab === i ? s.active : ""}`} onClick={() => setTab(i)} style={{ zIndex: 0 }}>
                {tab === i && <motion.span layoutId="exp-tab" className={s.tabBg} transition={{ type: "spring", stiffness: 400, damping: 34 }} />}
                {String(i + 1).padStart(2, "0")} {g.title}
              </button>
            ))}
          </div>
        </Reveal>
        <Reveal className={s.logPanel} delay={0.1}>
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial="hidden" animate="show" exit="exit" variants={{ show: { transition: { staggerChildren: 0.08 } } }}>
              {job.groups[tab].points.map((p, i) => (
                <motion.div
                  key={p}
                  className={s.logLine}
                  variants={{
                    hidden: { opacity: 0, x: 24 },
                    show: { opacity: 1, x: 0, transition: { duration: 0.5, ease } },
                    exit: { opacity: 0, x: -24, transition: { duration: 0.2 } },
                  }}
                >
                  <span className={s.logTime}>[INFO] 0{i + 1}</span>
                  <span>{p}</span>
                </motion.div>
              ))}
            </motion.div>
          </AnimatePresence>
        </Reveal>
      </div>
    </section>
  );
}

function Projects() {
  const [feat, ...rest] = profile.projects;
  return (
    <section className={s.section} id="projects">
      <Reveal className={s.secHead}>
        <span className={s.secNo}>04 /</span>
        <h2 className={s.secTitle}>Selected work</h2>
      </Reveal>
      <div className={s.projGrid}>
        <TiltCard className={`${s.projCard} ${s.projFeatured}`}>
          <div className={s.projKind}>★ Featured · {feat.kind}</div>
          <div className={s.projName}>{feat.name}</div>
          <p className={s.projDesc}>{feat.description}</p>
          <div className={s.prComment}>
            <div className={s.prHead}>github-actions[bot] commented on PR #42</div>
            <motion.div
              className={s.prBody}
              initial="h"
              whileInView="v"
              viewport={{ once: true }}
              variants={{ v: { transition: { staggerChildren: 0.18, delayChildren: 0.4 } } }}
            >
              {[
                <>
                  <b>InfraLens plan summary</b>
                </>,
                <>+ 4 to add · ~ 2 to change · - 0 to destroy</>,
                <>💰 Est. monthly cost: <b>+$38.40</b></>,
                <span className={s.sevHigh}>● HIGH  0 findings</span>,
                <span className={s.sevMed}>● MEDIUM  s3 bucket without versioning</span>,
                <span className={s.sevLow}>● LOW  sg allows 0.0.0.0/0 on 443</span>,
                <span style={{ color: "#3dffa8" }}>✔ Safe to merge</span>,
              ].map((l, i) => (
                <motion.div key={i} variants={{ h: { opacity: 0, x: -10 }, v: { opacity: 1, x: 0 } }}>
                  {l}
                </motion.div>
              ))}
            </motion.div>
          </div>
          <div className={s.chips}>
            {feat.stack.map((t) => (
              <span key={t} className={s.chip}>
                {t}
              </span>
            ))}
          </div>
          <a className={s.projLink} href={feat.link} target="_blank" rel="noreferrer">
            github.com/devDhiraj12/infralens ↗
          </a>
        </TiltCard>
        {rest.map((p) => (
          <TiltCard key={p.name} className={s.projCard}>
            <div className={s.projKind}>{p.kind}</div>
            <div className={s.projName} style={{ fontSize: 30 }}>
              {p.name}
            </div>
            <p className={s.projDesc}>{p.description}</p>
            <div className={s.chips}>
              {p.stack.map((t) => (
                <span key={t} className={s.chip}>
                  {t}
                </span>
              ))}
            </div>
          </TiltCard>
        ))}
      </div>
    </section>
  );
}

function Skills() {
  return (
    <section className={s.section} id="skills">
      <Reveal className={s.secHead}>
        <span className={s.secNo}>05 /</span>
        <h2 className={s.secTitle}>Cluster of skills</h2>
      </Reveal>
      <div className={s.cluster}>
        {profile.skills.map((g, gi) => (
          <motion.div
            key={g.group}
            className={s.ns}
            initial={{ opacity: 0, y: 40, scale: 0.96 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.8, delay: (gi % 4) * 0.08, ease }}
          >
            <div className={s.nsName}>
              <span>ns/{g.group.toLowerCase()}</span>
              <span>{g.items.length} pods</span>
            </div>
            <motion.div
              className={s.pods}
              initial="h"
              whileInView="v"
              viewport={{ once: true }}
              variants={{ v: { transition: { staggerChildren: 0.05, delayChildren: 0.3 + (gi % 4) * 0.08 } } }}
            >
              {g.items.map((it) => (
                <motion.span
                  key={it}
                  className={s.pod}
                  variants={{ h: { opacity: 0, scale: 0.6 }, v: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 300, damping: 20 } } }}
                  whileHover={{ y: -3, borderColor: "rgba(61,255,168,0.6)", boxShadow: "0 8px 24px rgba(61,255,168,0.15)" }}
                >
                  <span className={s.podDot} />
                  {it}
                </motion.span>
              ))}
            </motion.div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

function Certs() {
  return (
    <section className={s.section} style={{ paddingTop: 0 }}>
      <div className={s.certRow}>
        <Reveal className={s.certCard}>
          <span className={s.projKind}>Certification</span>
          <h3>{profile.certifications[0].name}</h3>
          <p>Amazon Web Services · {profile.certifications[0].year}</p>
        </Reveal>
        <Reveal className={s.certCard} delay={0.1}>
          <span className={s.projKind}>Education</span>
          <h3>{profile.education.degree}</h3>
          <p>{profile.education.school}</p>
        </Reveal>
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section className={s.contact} id="contact">
      <Reveal className={s.contactCmd}>$ ssh dhiraj@pune --hire</Reveal>
      <h2 className={s.contactBig}>
        {["Let's build", "something reliable."].map((line, i) => (
          <motion.span key={line} style={{ display: "block", overflow: "hidden" }} initial="h" whileInView="v" viewport={{ once: true }}>
            <motion.span
              style={{ display: "block" }}
              variants={{ h: { y: "105%" }, v: { y: 0 } }}
              transition={{ duration: 1.1, delay: i * 0.12, ease }}
              className={i === 1 ? s.outline : undefined}
            >
              {line}
            </motion.span>
          </motion.span>
        ))}
      </h2>
      <Reveal className={s.contactLinks} delay={0.2}>
        <Magnetic className={`${s.btn} ${s.btnPrimary}`} href={`mailto:${profile.email}`}>
          {profile.email}
        </Magnetic>
        <Magnetic className={s.btn} href={profile.linkedin}>
          LinkedIn ↗
        </Magnetic>
        <Magnetic className={s.btn} href={profile.github}>
          GitHub ↗
        </Magnetic>
      </Reveal>
    </section>
  );
}

/* ---------- page ---------- */

export default function ConsoleDesign() {
  const [booted, setBooted] = useState(false);
  const rootRef = useRef(null);
  const { scrollYProgress } = useScroll();
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 });

  useEffect(() => {
    const onMove = (e) => {
      rootRef.current?.style.setProperty("--mx", `${e.clientX}px`);
      rootRef.current?.style.setProperty("--my", `${e.clientY}px`);
    };
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);

  return (
    <SmoothScroll>
      <div ref={rootRef} className={s.root}>
        <AnimatePresence>{!booted && <Boot key="boot" onDone={() => setBooted(true)} />}</AnimatePresence>
        <div className={s.grid} />
        <div className={s.spot} />
        <div className={s.noise} />
        <motion.div style={{ position: "fixed", top: 0, left: 0, right: 0, height: 2, background: "#3dffa8", transformOrigin: "left", scaleX: bar, zIndex: 60, boxShadow: "0 0 10px #3dffa8" }} />

        <motion.nav className={s.nav} initial={{ y: -40, opacity: 0 }} animate={booted ? { y: 0, opacity: 1 } : {}} transition={{ duration: 0.8, delay: 0.2, ease }}>
          <a href="#top" className={s.logo}>
            ~/dhiraj
          </a>
          <div className={s.navLinks}>
            <a href="#pipeline">pipeline</a>
            <a href="#experience">experience</a>
            <a href="#projects">projects</a>
            <a href="#skills">skills</a>
            <a href="#contact">contact</a>
          </div>
          <div className={s.status}>
            <span className={s.dot} /> all systems operational
          </div>
        </motion.nav>

        <main className={s.content}>
          <Hero start={booted} />
          <Stats />
          <section className={s.section} id="about" style={{ paddingBottom: 40 }}>
            <Reveal className={s.secHead}>
              <span className={s.secNo}>01 /</span>
              <h2 className={s.secTitle}>About</h2>
            </Reveal>
            <Reveal>
              <p style={{ fontSize: "clamp(22px, 2.6vw, 36px)", lineHeight: 1.4, maxWidth: 1100, letterSpacing: "-0.01em", color: "#cfeee2" }}>
                {profile.summary}
              </p>
            </Reveal>
          </section>
          <Pipeline />
          <Experience />
          <Projects />
          <Skills />
          <Certs />
          <Contact />
          <footer className={s.footer}>
            <span>© 2026 {profile.name}</span>
            <span>deployed with ❤ from {profile.location}</span>
          </footer>
        </main>
        <DesignSwitcher />
      </div>
    </SmoothScroll>
  );
}

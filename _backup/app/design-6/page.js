"use client";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { motion, AnimatePresence, useMotionValue, useSpring, useInView, animate } from "framer-motion";
import SmoothScroll from "@/components/SmoothScroll";
import DesignSwitcher from "@/components/DesignSwitcher";
import { profile } from "@/data/profile";
import s from "./blueprint.module.css";

const ease = [0.22, 1, 0.36, 1];
const SHEETS = ["Title", "Overview", "Architecture", "Components", "Materials", "Revisions", "Endpoint"];
const pad = (n, l = 2) => String(n).padStart(l, "0");

/* ---------- drafting cursor: crosshair with live coordinates ---------- */

function Crosshair() {
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const [xy, setXy] = useState([0, 0]);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    setOn(true);
    let raf = 0;
    const move = (e) => {
      x.set(e.clientX);
      y.set(e.clientY);
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => setXy([e.clientX, e.clientY + Math.round(window.scrollY)]));
    };
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(raf);
    };
  }, [x, y]);
  if (!on) return null;
  return (
    <>
      <motion.div className={s.crossV} style={{ x }} />
      <motion.div className={s.crossH} style={{ y }} />
      <motion.div className={s.coords} style={{ x, y }}>
        X {pad(xy[0], 4)} · Y {pad(xy[1], 5)}
      </motion.div>
    </>
  );
}

/* ---------- title block in the corner, like a real drawing sheet ---------- */

function TitleBlock({ sheet }) {
  return (
    <div className={s.titleBlock}>
      <div>
        <span>Project</span>
        {profile.name}
      </div>
      <div>
        <span>Dwg no.</span>DD-2026
      </div>
      <div className={s.tbSheet}>
        <span>Sheet</span>
        <AnimatePresence mode="wait">
          <motion.b key={sheet} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ duration: 0.25 }}>
            {pad(sheet)} / {pad(SHEETS.length - 1)} · {SHEETS[sheet]}
          </motion.b>
        </AnimatePresence>
      </div>
      <div>
        <span>Scale</span>1 : 1
      </div>
    </div>
  );
}

/* ---------- section header with a rule that draws itself ---------- */

function Head({ no, title, note }) {
  return (
    <div className={s.head}>
      <motion.p className={s.headNo} initial={{ opacity: 0, x: -14 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, ease }}>
        {pad(no)} — {title}
      </motion.p>
      <motion.div className={s.headRule} initial={{ scaleX: 0 }} whileInView={{ scaleX: 1 }} viewport={{ once: true }} transition={{ duration: 1.4, ease }} />
      {note && (
        <motion.p className={s.headNote} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.4 }}>
          {note}
        </motion.p>
      )}
    </div>
  );
}

/* ---------- hero: the name is drafted line by line ---------- */

function Hero() {
  return (
    <section className={s.hero} data-sheet="0">
      <div className={s.heroLeft}>
        <motion.p className={s.mono} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2, duration: 1 }}>
          Drawing DD-2026 · Rev C · {profile.location}
        </motion.p>
        <svg className={s.nameSvg} viewBox="0 0 760 300" aria-label={profile.name}>
          <text x="0" y="128" className={s.drawText} textLength="560" lengthAdjust="spacing">
            {profile.firstName.toUpperCase()}
          </text>
          <text x="0" y="272" className={`${s.drawText} ${s.drawLate}`} textLength="690" lengthAdjust="spacing">
            {profile.lastName.toUpperCase()}
          </text>
        </svg>
        <svg className={s.dimSvg} viewBox="-2 0 694 40">
          <motion.line x1="0" y1="6" x2="0" y2="34" className={s.dimTick} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 2.2, duration: 0.4 }} />
          <motion.line x1="690" y1="6" x2="690" y2="34" className={s.dimTick} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 2.2, duration: 0.4 }} />
          <motion.line x1="345" y1="20" x2="0" y2="20" className={s.dimLine} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 2.4, duration: 0.9, ease }} />
          <motion.line x1="345" y1="20" x2="690" y2="20" className={s.dimLine} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 2.4, duration: 0.9, ease }} />
        </svg>
        <motion.p className={s.dimLabel} initial={{ opacity: 0, letterSpacing: "0.6em" }} animate={{ opacity: 1, letterSpacing: "0.28em" }} transition={{ delay: 2.7, duration: 1.2, ease }}>
          {profile.role}
        </motion.p>
        <motion.p className={s.tagline} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 3, duration: 1, ease }}>
          {profile.tagline}
        </motion.p>
        <motion.ul className={s.specs} initial="h" animate="v" variants={{ v: { transition: { staggerChildren: 0.12, delayChildren: 3.2 } } }}>
          {[
            ["LOC", "18.52°N 73.86°E"],
            ["EXP", "3+ YRS · AWS"],
            ["CERT", "AWS DVA-C02"],
          ].map(([k, v]) => (
            <motion.li key={k} variants={{ h: { opacity: 0, y: 10 }, v: { opacity: 1, y: 0 } }}>
              <span>{k}</span>
              {v}
            </motion.li>
          ))}
        </motion.ul>
      </div>

      <motion.div className={s.detail} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 1.2, duration: 1.4, ease }}>
        <svg className={s.detailRing} viewBox="0 0 200 200">
          <motion.circle cx="100" cy="100" r="97" className={s.ringLine} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 1.2, duration: 1.8, ease }} />
          <circle cx="100" cy="100" r="90" className={s.ringDash} />
        </svg>
        <div className={s.photoClip}>
          <img src={profile.photo} alt={profile.name} />
        </div>
        <div className={s.detailLabel}>
          <span />
          Detail A · the engineer
        </div>
      </motion.div>
    </section>
  );
}

/* ---------- overview: summary inside a VPC boundary ---------- */

function Counter({ value, suffix }) {
  const ref = useRef(null);
  const inView = useInView(ref, { once: true });
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!inView) return;
    const c = animate(0, value, { duration: 1.8, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [inView, value]);
  return (
    <span ref={ref}>
      {v}
      {suffix}
    </span>
  );
}

function Overview() {
  return (
    <section className={s.section} data-sheet="1" id="overview">
      <Head no={1} title="System overview" note="Boundary: vpc-dhiraj · ap-south-1" />
      <div className={s.vpc}>
        {["top", "right", "bottom", "left"].map((side, i) => (
          <motion.i
            key={side}
            className={`${s.edge} ${s["edge_" + side]}`}
            initial={side === "top" || side === "bottom" ? { scaleX: 0 } : { scaleY: 0 }}
            whileInView={side === "top" || side === "bottom" ? { scaleX: 1 } : { scaleY: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: i * 0.5, ease: "linear" }}
          />
        ))}
        <span className={s.vpcTag}>VPC · 10.0.0.0/16</span>
        <motion.p className={s.summary} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 1, delay: 0.5, ease }}>
          {profile.summary}
        </motion.p>
        <div className={s.statRow}>
          {profile.stats.map((st, i) => (
            <motion.div key={st.label} className={s.statBox} initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, delay: 0.7 + i * 0.1, ease }}>
              <span className={s.subnet}>subnet-{pad(i + 1)}</span>
              <strong>
                <Counter value={st.value} suffix={st.suffix} />
              </strong>
              <p>{st.label}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- architecture: career drawn as a diagram, packets flow along the links ---------- */

function Architecture() {
  const job = profile.experience[0];
  const wrap = useRef(null);
  const top = useRef(null);
  const kids = useRef([]);
  const [paths, setPaths] = useState([]);
  const [size, setSize] = useState([0, 0]);
  const [active, setActive] = useState(0);
  const inView = useInView(wrap, { once: true, margin: "-20% 0px" });

  const measure = useCallback(() => {
    const w = wrap.current;
    if (!w || !top.current) return;
    const r = w.getBoundingClientRect();
    const t = top.current.getBoundingClientRect();
    const x0 = t.left + t.width / 2 - r.left;
    const y0 = t.bottom - r.top;
    const d = kids.current.filter(Boolean).map((k) => {
      const b = k.getBoundingClientRect();
      const x = b.left + b.width / 2 - r.left;
      const y = b.top - r.top;
      const ym = y0 + (y - y0) * 0.5;
      return `M ${x0} ${y0} V ${ym} H ${x} V ${y}`;
    });
    setSize([r.width, r.height]);
    setPaths(d);
  }, []);

  useLayoutEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(wrap.current);
    return () => ro.disconnect();
  }, [measure]);

  const g = job.groups[active];
  return (
    <section className={s.section} data-sheet="2" id="architecture">
      <Head no={2} title="Architecture" note="Click a service to open its spec sheet" />
      <div ref={wrap} className={s.arch}>
        <svg className={s.archSvg} width={size[0]} height={size[1]}>
          {paths.map((d, i) => (
            <g key={i}>
              <motion.path d={d} className={`${s.link} ${i === active ? s.linkOn : ""}`} initial={{ pathLength: 0 }} animate={inView ? { pathLength: 1 } : {}} transition={{ duration: 1.2, delay: 0.3 + i * 0.15, ease }} />
              {inView && (
                <circle r="3.5" className={i === active ? s.packetOn : s.packet}>
                  <animateMotion dur={`${2.2 + i * 0.3}s`} repeatCount="indefinite" begin={`${1.6 + i * 0.35}s`} path={d} />
                </circle>
              )}
            </g>
          ))}
        </svg>
        <motion.div ref={top} className={s.rootNode} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.8, ease }}>
          <span className={s.nodeType}>Load balancer · alb-career</span>
          <h3>{job.company}</h3>
          <p>
            {job.role} · {job.period}
          </p>
        </motion.div>
        <div className={s.kids}>
          {job.groups.map((grp, i) => (
            <motion.button
              key={grp.title}
              ref={(el) => (kids.current[i] = el)}
              className={`${s.node} ${i === active ? s.nodeOn : ""}`}
              onClick={() => setActive(i)}
              initial={{ opacity: 0, y: 24 }}
              animate={inView ? { opacity: 1, y: 0 } : {}}
              transition={{ duration: 0.8, delay: 0.9 + i * 0.12, ease }}
              whileHover={{ y: -4 }}
            >
              <span className={s.nodeType}>svc-{pad(i + 1)}</span>
              <strong>{grp.title}</strong>
              <em>{grp.points.length} tasks</em>
            </motion.button>
          ))}
        </div>
      </div>
      <div className={s.sheet}>
        <div className={s.sheetHead}>
          <span>Spec sheet · svc-{pad(active + 1)}</span>
          <span>Status: running</span>
        </div>
        <AnimatePresence mode="wait">
          <motion.div key={active} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4, ease }}>
            <h3 className={s.sheetTitle}>{g.title}</h3>
            <ol className={s.sheetList}>
              {g.points.map((pt, i) => (
                <motion.li key={pt} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07, duration: 0.45 }}>
                  <span>{pad(i + 1)}</span>
                  {pt}
                </motion.li>
              ))}
            </ol>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

/* ---------- components: projects as part drawings ---------- */

function Components() {
  return (
    <section className={s.section} data-sheet="3" id="components">
      <Head no={3} title="Components" note="Projects, built and running" />
      <div className={s.parts}>
        {profile.projects.map((p, i) => (
          <motion.article key={p.name} className={s.part} initial={{ opacity: 0, y: 40 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-10% 0px" }} transition={{ duration: 0.9, delay: i * 0.12, ease }}>
            <i className={s.c1} />
            <i className={s.c2} />
            <i className={s.c3} />
            <i className={s.c4} />
            <div className={s.partTop}>
              <span>PRT-{pad(i + 1, 3)}</span>
              <span>{p.year}</span>
            </div>
            <h3>{p.name}</h3>
            <p className={s.partKind}>{p.kind}</p>
            <p className={s.partDesc}>{p.description}</p>
            <p className={s.partLabel}>Features</p>
            <ul>
              {p.highlights.map((h) => (
                <li key={h}>{h}</li>
              ))}
            </ul>
            <p className={s.partLabel}>Dependencies</p>
            <div className={s.deps}>
              {p.stack.map((t) => (
                <span key={t}>{t}</span>
              ))}
            </div>
            {p.link && (
              <a href={p.link} target="_blank" rel="noreferrer" className={s.partLink}>
                Open repository →
              </a>
            )}
          </motion.article>
        ))}
      </div>
    </section>
  );
}

/* ---------- bill of materials: the skills table ---------- */

function Materials() {
  return (
    <section className={s.section} data-sheet="4" id="materials">
      <Head no={4} title="Bill of materials" note={`${profile.skills.reduce((a, g) => a + g.items.length, 0)} parts across ${profile.skills.length} groups`} />
      <div className={s.bom}>
        <div className={`${s.bomRow} ${s.bomHead}`}>
          <span>Item</span>
          <span>Group</span>
          <span>Parts</span>
          <span>Qty</span>
        </div>
        {profile.skills.map((g, i) => (
          <motion.div key={g.group} className={s.bomRow} initial={{ opacity: 0, x: -20 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true, margin: "-5% 0px" }} transition={{ duration: 0.6, delay: i * 0.06, ease }}>
            <span className={s.mono}>{pad(i + 1, 3)}</span>
            <span className={s.bomGroup}>{g.group}</span>
            <span className={s.bomItems}>
              {g.items.map((t) => (
                <em key={t}>{t}</em>
              ))}
            </span>
            <span className={s.mono}>{pad(g.items.length)}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------- revisions: certification, education, languages ---------- */

function Revisions() {
  const rows = [
    ["C", profile.certifications[0].name, "Certification", profile.certifications[0].year],
    ["B", profile.education.degree, profile.education.school, "Degree"],
    ["A", profile.languages.join(", "), "Languages spoken", "Fluent"],
  ];
  return (
    <section className={s.section} data-sheet="5" id="revisions">
      <Head no={5} title="Revisions" note="Credentials on record" />
      <div className={s.revs}>
        {rows.map(([rev, a, b, c], i) => (
          <motion.div key={rev} className={s.rev} initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.7, delay: i * 0.1, ease }}>
            <span className={s.revTag}>{rev}</span>
            <div>
              <h4>{a}</h4>
              <p>{b}</p>
            </div>
            <span className={s.mono}>{c}</span>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

/* ---------- endpoint: contact ports on a data bus ---------- */

function Endpoint() {
  const ports = [
    ["SMTP", profile.email, `mailto:${profile.email}`],
    ["HTTPS", "LinkedIn", profile.linkedin],
    ["GIT", "GitHub", profile.github],
    ["TEL", profile.phone, `tel:${profile.phone.replace(/\s/g, "")}`],
  ];
  const ref = useRef(null);
  const inView = useInView(ref, { once: true, margin: "-15% 0px" });
  return (
    <section className={s.section} data-sheet="6" id="endpoint">
      <Head no={6} title="Endpoint" note="Open for connections" />
      <h2 className={s.endTitle}>
        Let&apos;s design your <em>next system.</em>
      </h2>
      <div ref={ref} className={s.bus}>
        <motion.div className={s.busLine} initial={{ scaleX: 0 }} animate={inView ? { scaleX: 1 } : {}} transition={{ duration: 1.6, ease }} />
        {inView && (
          <>
            <span className={`${s.busPacket} ${s.busFwd}`} />
            <span className={`${s.busPacket} ${s.busBack}`} />
          </>
        )}
        <div className={s.ports}>
          {ports.map(([k, label, href], i) => (
            <motion.a key={k} href={href} target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className={s.port} initial={{ opacity: 0, y: 20 }} animate={inView ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.7, delay: 0.6 + i * 0.12, ease }}>
              <span className={s.portStem} />
              <span className={s.nodeType}>port · {k}</span>
              <strong>{label}</strong>
            </motion.a>
          ))}
        </div>
      </div>
      <footer className={s.footer}>
        <span>© {new Date().getFullYear()} {profile.name}</span>
        <span>Drawn in Next.js · checked and approved</span>
      </footer>
    </section>
  );
}

/* ---------- page ---------- */

export default function BlueprintDesign() {
  const [sheet, setSheet] = useState(0);
  useEffect(() => {
    const els = document.querySelectorAll("[data-sheet]");
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setSheet(Number(e.target.dataset.sheet))),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <SmoothScroll>
      <div className={s.root}>
        <div className={s.frame} />
        <Crosshair />
        <main className={s.main}>
          <Hero />
          <Overview />
          <Architecture />
          <Components />
          <Materials />
          <Revisions />
          <Endpoint />
        </main>
        <TitleBlock sheet={sheet} />
        <DesignSwitcher />
      </div>
    </SmoothScroll>
  );
}

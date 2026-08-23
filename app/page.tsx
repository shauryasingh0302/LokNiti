'use client';

import { useState } from 'react';

const projects = [
  { title: 'Solar Water Purifier', place: 'Dumka · Water', team: 'BIT Mesra · Team Jal', progress: 76, stage: 'Field pilot', tone: 'green' },
  { title: 'Smart Irrigation System', place: 'Ranchi · Agriculture', team: 'IIT (ISM) · Team Neer', progress: 52, stage: 'Prototype', tone: 'orange' },
  { title: 'Accessible School Ramp', place: 'Khunti · Accessibility', team: 'NIT Jamshedpur · Team Samaan', progress: 34, stage: 'Design', tone: 'blue' },
];

export default function Home() {
  const [reportOpen, setReportOpen] = useState(false);
  const [recording, setRecording] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-mark">ल</span><span>LokNiti<small>जन से समाधान तक</small></span></div>
        <nav aria-label="Main navigation">
          <button className="nav-item active"><span>⌂</span> Overview</button>
          <button className="nav-item"><span>◎</span> Challenges <b>24</b></button>
          <button className="nav-item"><span>♢</span> Projects</button>
          <button className="nav-item"><span>◫</span> Community</button>
          <button className="nav-item"><span>▥</span> Impact</button>
        </nav>
        <div className="sidebar-bottom">
          <div className="support-card"><span>✦</span><strong>Need support?</strong><p>Our team can guide you.</p><button>Get help</button></div>
          <button className="profile"><span>AK</span><span>Arjun Kumar<small>District Coordinator</small></span><b>⋮</b></button>
        </div>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div><span className="eyebrow">JHARKHAND IMPACT NETWORK</span><h1>Namaste, Arjun <span>👋</span></h1></div>
          <div className="top-actions"><button className="icon-button" aria-label="Notifications">♧<i /></button><button className="report-button" onClick={() => setReportOpen(true)}><span>＋</span> Report an issue</button></div>
        </header>
        <div className="hero">
          <div><span className="live-pill"><i /> LIVE IMPACT</span><h2>Small ideas.<br/><em>Real change.</em></h2><p>Citizens, universities, and industry working together to solve Jharkhand&apos;s most pressing local challenges.</p><div className="hero-actions"><button onClick={() => setReportOpen(true)}>Raise a challenge <span>→</span></button><a href="#projects">Explore projects <span>↗</span></a></div></div>
          <div className="impact-visual" aria-label="Impact network illustration"><span className="sun"/><span className="hill one"/><span className="hill two"/><span className="house h1">⌂</span><span className="house h2">⌂</span><span className="person p1">●</span><span className="person p2">●</span><span className="plant">⌇</span><span className="river"/></div>
        </div>
        <section className="stats" aria-label="Impact at a glance">
          <article><span className="stat-icon green">◉</span><div><strong>1,248</strong><small>Challenges reported</small></div><b>+12.5%</b></article>
          <article><span className="stat-icon orange">✓</span><div><strong>438</strong><small>Verified solutions</small></div><b>+8.2%</b></article>
          <article><span className="stat-icon blue">♙</span><div><strong>86</strong><small>Student teams</small></div><b>+16.4%</b></article>
          <article><span className="stat-icon purple">₹</span><div><strong>₹1.8 Cr</strong><small>Impact funds unlocked</small></div><b>+6.1%</b></article>
        </section>
        <section className="content-grid" id="projects">
          <div className="projects-panel">
            <div className="section-head"><div><span className="eyebrow">FROM PROBLEM TO PROGRESS</span><h3>Projects making a difference</h3></div><button>View all <span>→</span></button></div>
            <div className="project-list">{projects.map((project) => <article className="project-card" key={project.title}><div className={`project-art ${project.tone}`}><span>{project.tone === 'green' ? '◒' : project.tone === 'orange' ? '⌁' : '▰'}</span><i>{project.progress}%</i></div><div className="project-info"><div className="stage"><i className={project.tone}/>{project.stage}</div><h4>{project.title}</h4><p>{project.place}</p><small>{project.team}</small><div className="progress"><span style={{width: `${project.progress}%`}} /></div></div></article>)}</div>
          </div>
          <aside className="activity-panel"><div className="section-head"><div><span className="eyebrow">RIGHT NOW</span><h3>Live activity</h3></div><button aria-label="More activity">•••</button></div>
            <div className="activity"><span className="avatar green">TM</span><div><p><strong>Team Mitti</strong> completed a milestone</p><small>Solar Dryer · 12 min ago</small></div><b>✓</b></div>
            <div className="activity"><span className="avatar orange">SK</span><div><p><strong>Sunrise CSR</strong> pledged ₹2.4L</p><small>Water Purifier · 38 min ago</small></div><b>₹</b></div>
            <div className="activity"><span className="avatar blue">GP</span><div><p><strong>Barwadih Panchayat</strong> verified deployment</p><small>Solar Streetlights · 1h ago</small></div><b>◎</b></div>
            <button className="feed-button">See full activity feed <span>→</span></button>
          </aside>
        </section>
      </section>
      {reportOpen && <div className="modal-backdrop" onMouseDown={() => setReportOpen(false)}><section className="report-modal" role="dialog" aria-modal="true" aria-labelledby="report-title" onMouseDown={(e) => e.stopPropagation()}><button className="close" onClick={() => setReportOpen(false)} aria-label="Close">×</button>{!submitted ? <><span className="modal-icon">◉</span><span className="eyebrow">VOICE-FIRST REPORTING</span><h2 id="report-title">Tell us what needs fixing</h2><p>Speak in your own language. We&apos;ll turn your voice into a clear report and find the right team to help.</p><button className={`record-button ${recording ? 'recording' : ''}`} onClick={() => setRecording(!recording)}><span>{recording ? '■' : '●'}</span>{recording ? 'Tap to finish recording' : 'Hold to speak'}</button><div className="or"><span/>or type your issue<span/></div><textarea placeholder="Describe the issue in a few words…" aria-label="Issue description"/><div className="upload-row"><button>▧ Add photo</button><button>⌖ Use my location</button></div><button className="submit-report" onClick={() => setSubmitted(true)}>Create my report <span>→</span></button></> : <div className="success"><span>✓</span><h2>Report received</h2><p>Your report <strong>#LN-2048</strong> is being checked and matched with nearby reports. We&apos;ll notify you soon.</p><button onClick={() => {setReportOpen(false); setSubmitted(false)}}>Back to dashboard</button></div>}</section></div>}
    </main>
  );
}

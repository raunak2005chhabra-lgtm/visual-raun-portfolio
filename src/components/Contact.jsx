import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Copy, FileDown, FileText, Mail } from 'lucide-react';
import { InstagramIcon, LinkedinIcon, WhatsappIcon } from './BrandIcons';
import { CONTACT_INFO } from '../data/experience';
import { Magnetic, ScrambleText, RevealTitle } from './fx';
import { toast } from '../hooks';
import '@fontsource/vt323/latin-400.css';

function startProject(event) {
  event.preventDefault();
  const compose = window.open(CONTACT_INFO.gmailComposeUrl, '_blank');
  if (compose) compose.opener = null;
  else window.location.href = CONTACT_INFO.mailtoUrl;
}

const istTime = () =>
  new Intl.DateTimeFormat('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date());

export function Contact() {
  const [time, setTime] = useState(istTime);

  useEffect(() => {
    const id = setInterval(() => setTime(istTime()), 15000);
    return () => clearInterval(id);
  }, []);

  const copyEmail = async (e) => {
    e.stopPropagation();
    try {
      await navigator.clipboard.writeText(CONTACT_INFO.email);
      toast('Email copied to clipboard');
    } catch {
      toast(CONTACT_INFO.email);
    }
  };

  const channels = [
    {
      label: 'Email',
      icon: Mail,
      value: CONTACT_INFO.email,
      href: CONTACT_INFO.gmailComposeUrl,
      onClick: startProject,
      extra: (
        <button className="copy-btn" onClick={copyEmail} aria-label="Copy email address" data-cursor="COPY">
          <Copy size={16} />
        </button>
      ),
    },
    { label: 'WhatsApp', icon: WhatsappIcon, value: 'Start a chat', href: CONTACT_INFO.whatsappUrl },
    { label: 'Instagram', icon: InstagramIcon, value: CONTACT_INFO.instagram, href: CONTACT_INFO.instagramUrl },
    { label: 'LinkedIn', icon: LinkedinIcon, value: CONTACT_INFO.linkedin, href: CONTACT_INFO.linkedinUrl },
  ];

  return (
    <section className="contact section" id="contact">
      <div className="container">
        <h2 className="contact-title">
          <ScrambleText text="GOT A STORY?" />
          <RevealTitle as="span" className="contact-title-2">
            Let’s <em>cut it</em> together.
          </RevealTitle>
        </h2>

        <div className="contact-grid">
          <div className="contact-rec">
            <Magnetic strength={0.25}>
              <a
                href={CONTACT_INFO.gmailComposeUrl}
                className="rec-button"
                data-cursor="ACTION!"
                aria-label="Email Raunak to start a project"
                onClick={startProject}
              >
                <svg viewBox="0 0 200 200" className="rec-ring" aria-hidden="true">
                  <defs>
                    <path id="recCircle" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
                  </defs>
                  <text>
                    <textPath href="#recCircle" textLength="486" lengthAdjust="spacing">
                      PRESS TO START A PROJECT • PRESS TO START A PROJECT •
                    </textPath>
                  </text>
                </svg>
                <span className="rec-core">
                  <span className="rec-core-dot" />
                  REC
                </span>
              </a>
            </Magnetic>
            <p className="contact-local mono">
              <span className="status-dot" /> Delhi NCR, IN — {time} IST
            </p>
          </div>

          <ul className="channels">
            {channels.map((c) => (
              <li key={c.label}>
                <a
                  className="channel"
                  href={c.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={c.onClick}
                  data-cursor="OPEN ↗"
                >
                  <span className="channel-icon" title={c.label}>
                    <c.icon size={20} />
                  </span>
                  <span className="sr-only">{c.label}: </span>
                  <span className="channel-value">{c.value}</span>
                  <ArrowUpRight className="channel-arrow" size={22} />
                </a>
                {c.extra}
              </li>
            ))}
            <li>
              <a
                className="channel"
                href={`/resume/${CONTACT_INFO.resumeFile}`}
                download="Raunak_Chhabra_Resume.pdf"
                data-cursor="GET PDF"
              >
                <span className="channel-icon" title="Resume">
                  <FileText size={20} />
                </span>
                <span className="sr-only">Resume: </span>
                <span className="channel-value">Download PDF</span>
                <FileDown className="channel-arrow" size={22} />
              </a>
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
}

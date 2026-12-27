// Centralized Experience & Credibility data

export const EXPERIENCE_ENTRIES = [
  {
    id: "exp-ace-stayz",
    start: "2026-09",
    end: null,
    company: "ACE STAYZ",
    role: "Video Editor, Videographer & Designer",
    period: "SEP 2026 — PRESENT",
    description: "I shoot and edit property videos, photograph rooms and make ads for Facebook and Instagram.",
    highlights: ["Meta Ads", "Property Videos", "Photography"],
    accentPhrases: ["property videos"]
  },
  {
    id: "exp-build-with-aditya",
    start: "2026-09",
    end: null,
    company: "BUILD WITH ADITYA",
    role: "Videographer & Video Editor",
    period: "SEP 2026 — PRESENT",
    description: "I shoot and edit videos for @buildwithaditya.x, Aditya’s Instagram page about business and Airbnb hosting. The page has 34K+ followers.",
    highlights: ["Business", "Airbnb Hosting", "Instagram Reels"],
    accentPhrases: ["@buildwithaditya.x", "34K+ followers"]
  },
  {
    id: "exp-apsyra",
    start: "2026-04",
    end: null,
    company: "APSYRA",
    role: "Freelance Video Editor",
    period: "APR 2026 — PRESENT",
    description: "I edit short video ads for healthcare clients. I work with the strategy team on the opening shot, pacing and motion graphics.",
    highlights: ["Healthcare Ads", "Editing", "Motion Graphics"],
    accentPhrases: ["healthcare clients", "motion graphics"]
  },
  {
    id: "exp-1",
    start: "2026-01",
    end: "2026-09",
    company: "MASAALCHI",
    role: "Videographer & Video Editor Intern",
    period: "JAN 2026 — SEP 2026",
    description: "I planned and shot cooking videos and product ads for Masaalchi’s spice range. I also edited the footage, graded the colour and mixed the sound.",
    highlights: ["Food Films", "Colour Grading", "Sound Design"],
    accentPhrases: ["cooking videos", "product ads"]
  },
  {
    id: "exp-2",
    start: "2023-07",
    end: null,
    company: "PHOTOGRAPHY & MEDIA CLUB, AKGEC",
    shortName: "AKGEC MEDIA CLUB",
    role: "Head / Videographer & Photographer",
    period: "JUL 2023 — PRESENT",
    description: "I lead a team of 40+ members making short films and covering campus events. I taught a hands-on editing workshop for 100+ students.",
    highlights: ["Short Films", "Event Promos", "Creative Direction"],
    accentPhrases: ["40+ members", "100+ students"]
  }
];

export const CONTACT_INFO = {
  email: "works.raun@gmail.com",
  gmailComposeUrl: "https://mail.google.com/mail/?view=cm&to=works.raun@gmail.com",
  mailtoUrl: "mailto:works.raun@gmail.com",
  whatsapp: "7668675737",
  whatsappDisplay: "Start a Chat",
  whatsappUrl: "https://wa.me/917668675737?text=Hi%20Raunak%2C%20I%20came%20across%20your%20portfolio%20and%20would%20like%20to%20discuss%20a%20project.",
  instagram: "@visual.raun",
  instagramUrl: "https://www.instagram.com/visual.raun?igsh=amsxaWF5MzRuNW80",
  linkedin: "Raunak Chhabra",
  linkedinUrl: "https://www.linkedin.com/in/raunak-chhabra-64714b283/",
  resumeFile: "raunak-chhabra-resume.pdf"
};

export function briefLinks({ monthly = false, film } = {}) {
  const subject = film ? `Project enquiry — ${film}` : monthly ? 'Monthly video retainer' : 'Video project enquiry';
  const intro = film ? `I saw your work on ${film}.` : monthly
    ? 'I’m looking for an editor for an ongoing series.'
    : 'I’d like a quote for a video project.';
  const fields = monthly
    ? ['Brand or channel', 'Videos per month', 'Footage available', 'First delivery', 'Monthly budget (USD)']
    : ['Brand or product', 'Video format and length', 'Footage available', 'Deadline', 'Budget (USD)'];
  const body = `Hi Raunak,\r\n\r\n${intro}\r\n\r\n${fields.map(label => label + ' — ').join('\r\n')}\r\n`;
  const title = encodeURIComponent(subject);
  const draft = encodeURIComponent(body);
  return {
    email: `${CONTACT_INFO.mailtoUrl}?subject=${title}&body=${draft}`,
    gmail: `${CONTACT_INFO.gmailComposeUrl}&su=${title}&body=${draft}`,
    whatsapp: `${CONTACT_INFO.whatsappUrl.split('?')[0]}?text=${draft}`,
  };
}

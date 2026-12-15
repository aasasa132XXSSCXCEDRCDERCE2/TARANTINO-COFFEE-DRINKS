document.documentElement.classList.add('js-ready');

const header = document.getElementById('header');
const floatCta = document.getElementById('floatCta');
const heroBg = document.getElementById('heroBg');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Ora di Roma ---------- */
// Lo stato "aperto/chiuso" usa sempre l'ora italiana, anche se il visitatore è all'estero.
const WEEKDAYS = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

function romeNow() {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Rome',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date());
  const get = type => parts.find(p => p.type === type).value;
  return { day: WEEKDAYS[get('weekday')], minutes: parseInt(get('hour'), 10) * 60 + parseInt(get('minute'), 10) };
}

const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- Scroll: header, CTA flottante, parallasse ---------- */
let ticking = false;

function updateOnScroll() {
  const y = window.scrollY;
  header.classList.toggle('scrolled', y > 40);
  floatCta.classList.toggle('visible', y > 420);

  if (!reduceMotion && heroBg && y < window.innerHeight * 1.2) {
    heroBg.style.transform = `translate3d(0, ${y * 0.1}px, 0) scale(1.04)`;
  }
  ticking = false;
}

window.addEventListener('scroll', () => {
  if (!ticking) {
    window.requestAnimationFrame(updateOnScroll);
    ticking = true;
  }
}, { passive: true });

updateOnScroll();

/* ---------- Menu mobile ---------- */
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

function setMenu(open) {
  burger.classList.toggle('open', open);
  navLinks.classList.toggle('open', open);
  document.body.classList.toggle('menu-open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Chiudi menu' : 'Apri menu');
}

burger.addEventListener('click', () => setMenu(!navLinks.classList.contains('open')));

navLinks.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && navLinks.classList.contains('open')) {
    setMenu(false);
    burger.focus();
  }
});

window.matchMedia('(min-width: 721px)').addEventListener('change', e => {
  if (e.matches) setMenu(false);
});

/* ---------- Tabs menu (accessibili da tastiera) ---------- */
const tabs = Array.from(document.querySelectorAll('.tab-btn'));
const panels = document.querySelectorAll('.menu-panel');

function selectTab(btn, focus = false) {
  tabs.forEach(b => {
    const active = b === btn;
    b.classList.toggle('active', active);
    b.setAttribute('aria-selected', String(active));
    b.tabIndex = active ? 0 : -1;
  });
  panels.forEach(p => {
    const active = p.id === 'tab-' + btn.dataset.tab;
    p.classList.toggle('active', active);
    p.hidden = !active;
  });
  if (focus) btn.focus();
}

tabs.forEach((btn, i) => {
  btn.addEventListener('click', () => selectTab(btn));
  btn.addEventListener('keydown', e => {
    let next = null;
    if (e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
    if (e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
    if (e.key === 'Home') next = tabs[0];
    if (e.key === 'End') next = tabs[tabs.length - 1];
    if (next) {
      e.preventDefault();
      selectTab(next, true);
    }
  });
});

// Mostra per prima la categoria più adatta all'ora del giorno
(function suggestTab() {
  const h = romeNow().minutes / 60;
  let key = 'caffe';
  let msg = 'È l\'ora della colazione: inizia da un caffè.';
  if (h >= 11.5 && h < 15) { key = 'panini'; msg = 'Pausa pranzo: ecco i nostri panini.'; }
  else if (h >= 15 && h < 18) { key = 'forno'; msg = 'Per la merenda: cornetti, muffin e pasticcini.'; }
  else if (h >= 18 || h < 5) { key = 'drinks'; msg = 'È sera: aperitivo e drink al banco.'; }
  const btn = tabs.find(b => b.dataset.tab === key);
  if (btn) {
    selectTab(btn);
    btn.classList.add('suggested');
  }
  const hint = document.getElementById('menuHint');
  if (hint) {
    hint.textContent = msg;
    hint.hidden = false;
  }
})();

/* ---------- Orari e stato aperto/chiuso ---------- */
// Minuti dalla mezzanotte; una chiusura oltre 1440 significa "dopo mezzanotte".
const schedule = {
  0: [420, 1440], // Domenica 07:00 – 00:00
  1: [420, 1440], // Lunedì
  2: [420, 1440], // Martedì
  3: [420, 1440], // Mercoledì
  4: [420, 1500], // Giovedì 07:00 – 01:00
  5: [420, 1500], // Venerdì
  6: [420, 1500]  // Sabato
};

const fmt = m => {
  const mm = ((m % 1440) + 1440) % 1440;
  return String(Math.floor(mm / 60)).padStart(2, '0') + ':' + String(mm % 60).padStart(2, '0');
};

function getStatus() {
  const { day, minutes } = romeNow();
  const [open, close] = schedule[day];
  const yesterday = schedule[(day + 6) % 7];

  // Dopo mezzanotte vale ancora l'orario della sera precedente (es. sabato all'00:30 → venerdì fino all'01:00)
  if (yesterday[1] > 1440 && minutes < yesterday[1] - 1440) {
    return { open: true, text: `Aperto ora · chiude alle ${fmt(yesterday[1])}`, closeAt: yesterday[1], day };
  }
  if (minutes >= open && minutes < close) {
    return { open: true, text: `Aperto ora · chiude alle ${fmt(close)}`, closeAt: close, day };
  }
  if (minutes < open) {
    return { open: false, text: `Chiuso ora · apre alle ${fmt(open)}`, closeAt: close, day };
  }
  const tomorrow = schedule[(day + 1) % 7];
  return { open: false, text: `Chiuso ora · riapre domani alle ${fmt(tomorrow[0])}`, closeAt: close, day };
}

function renderStatus() {
  const s = getStatus();

  document.querySelectorAll('[data-status]').forEach(el => {
    el.classList.remove('neutral', 'open', 'closed');
    el.classList.add(s.open ? 'open' : 'closed');
    const txt = el.querySelector('[data-status-text]');
    if (txt) txt.textContent = s.text;
  });

  document.querySelectorAll('.hours-row').forEach(row => {
    row.classList.toggle('today', parseInt(row.dataset.day, 10) === s.day);
  });

  const closeLbl = document.getElementById('closeLbl');
  const closeNum = document.getElementById('closeNum');
  if (closeLbl && closeNum) {
    closeLbl.textContent = 'Oggi chiude';
    closeNum.textContent = fmt(s.closeAt);
  }
}

renderStatus();
setInterval(renderStatus, 60 * 1000);

/* ---------- Mappa caricata solo su richiesta ---------- */
const loadMap = document.getElementById('loadMap');
if (loadMap) {
  loadMap.addEventListener('click', () => {
    const frame = document.getElementById('mapFrame');
    const iframe = document.createElement('iframe');
    iframe.src = 'https://www.google.com/maps?q=Circonvallazione%20Gianicolense%2062%2C%2000152%20Roma&output=embed';
    iframe.title = 'Mappa: Tarantino Coffee & Drinks, Circonvallazione Gianicolense 62, Roma';
    iframe.loading = 'lazy';
    iframe.referrerPolicy = 'no-referrer-when-downgrade';
    iframe.allowFullscreen = true;
    frame.replaceChildren(iframe);
    frame.classList.add('loaded');
  });
}

/* ---------- Animazioni di ingresso ---------- */
const revealEls = document.querySelectorAll('.reveal, .reveal-l, .reveal-r');
if (reduceMotion || !('IntersectionObserver' in window)) {
  revealEls.forEach(el => el.classList.add('in'));
} else {
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

  revealEls.forEach(el => io.observe(el));
}

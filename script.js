document.documentElement.classList.add('js-ready');
document.getElementById('year').textContent = new Date().getFullYear();

const header = document.getElementById('header');
const floatCta = document.getElementById('floatCta');
const heroBg = document.getElementById('heroBg');
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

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

// Menu mobile
const burger = document.getElementById('burger');
const navLinks = document.getElementById('navLinks');

burger.addEventListener('click', () => {
  burger.classList.toggle('open');
  navLinks.classList.toggle('open');
});

document.querySelectorAll('.nav-links a').forEach(link => {
  link.addEventListener('click', () => {
    burger.classList.remove('open');
    navLinks.classList.remove('open');
  });
});

// Tabs menu
const tabs = document.querySelectorAll('.tab-btn');
const panels = document.querySelectorAll('.menu-panel');

tabs.forEach(btn => {
  btn.addEventListener('click', () => {
    tabs.forEach(b => b.classList.remove('active'));
    panels.forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const target = document.getElementById('tab-' + btn.dataset.tab);
    if (target) target.classList.add('active');
  });
});

// Orari e stato aperto/chiuso
const schedule = {
  1: [7, 24],
  2: [7, 24],
  3: [7, 24],
  4: [7, 25],
  5: [7, 25],
  6: [7, 25],
  0: [7, 24]
};

const now = new Date();
const day = now.getDay();
const hour = now.getHours() + now.getMinutes() / 60;

document.querySelectorAll('.hours-row').forEach(row => {
  if (parseInt(row.dataset.day, 10) === day) {
    row.classList.add('today');
  }
});

const [openH, closeH] = schedule[day];
const isOpen = closeH <= 24
  ? (hour >= openH && hour < closeH)
  : (hour >= openH || hour < (closeH - 24));

const statusEl = document.getElementById('openStatus');
if (statusEl) {
  statusEl.className = isOpen ? 'status open' : 'status closed';
  statusEl.innerHTML = isOpen
    ? '<span class="dot"></span> Aperto ora'
    : '<span class="dot"></span> Chiuso ora';
}

// Animazioni di ingresso fluide
if (reduceMotion) {
  document.querySelectorAll('.reveal, .reveal-l, .reveal-r').forEach(el => el.classList.add('in'));
} else {
  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -20px 0px' });

  document.querySelectorAll('.reveal, .reveal-l, .reveal-r').forEach(el => io.observe(el));
}

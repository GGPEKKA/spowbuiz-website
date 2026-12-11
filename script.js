const siteHeader = document.querySelector('.site-header');
const navToggle = siteHeader.querySelector('.nav-toggle');
const siteNav = document.getElementById('site-nav');

function updateHeader() {
  siteHeader.classList.toggle('is-scrolled', window.scrollY > 12);
}
function setMenuOpen(open) {
  siteHeader.classList.toggle('menu-open', open);
  navToggle.setAttribute('aria-expanded', String(open));
}
updateHeader();
window.addEventListener('scroll', updateHeader, { passive: true });
navToggle.addEventListener('click', () => setMenuOpen(!siteHeader.classList.contains('menu-open')));
siteNav.querySelectorAll('a').forEach(link => link.addEventListener('click', () => setMenuOpen(false)));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && siteHeader.classList.contains('menu-open')) {
    setMenuOpen(false);
    navToggle.focus();
  }
});
document.addEventListener('click', event => {
  if (siteHeader.classList.contains('menu-open') && !siteHeader.contains(event.target)) setMenuOpen(false);
});

// Mark the navigation link of the section currently in view.
const navLinks = [...siteNav.querySelectorAll('a[href^="#"]')];
const sectionObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    navLinks.forEach(link => link.classList.toggle('is-active', link.getAttribute('href') === `#${entry.target.id}`));
  });
}, { rootMargin: '-45% 0px -50% 0px' });
document.querySelectorAll('main > section').forEach(section => sectionObserver.observe(section));

document.getElementById('year').textContent = new Date().getFullYear();

const contactForm = document.getElementById('contact-form');
const contactTopic = document.getElementById('contact-topic');
const contactStatus = contactForm.querySelector('.form-status');
const contactSubmit = contactForm.querySelector('button[type="submit"]');
contactSubmit.disabled = false;

document.querySelectorAll('[data-topic]').forEach(link => {
  link.addEventListener('click', () => {
    contactTopic.value = link.dataset.topic;
  });
});

contactForm.addEventListener('submit', async event => {
  event.preventDefault();
  contactStatus.classList.remove('is-error');
  if (location.protocol === 'file:') {
    contactStatus.classList.add('is-error');
    contactStatus.textContent = 'Das Formular funktioniert nach der Einrichtung auf der veröffentlichten Website. Bitte schreiben Sie uns direkt per E-Mail.';
    return;
  }
  const accessKey = contactForm.elements.access_key.value.trim();
  if (!accessKey || accessKey === 'WEB3FORMS_ACCESS_KEY_EINFUEGEN') {
    contactStatus.classList.add('is-error');
    contactStatus.textContent = 'Das Kontaktformular ist noch nicht eingerichtet. Bitte schreiben Sie uns direkt per E-Mail.';
    return;
  }

  contactForm.elements.subject.value = `Neue Anfrage: ${contactTopic.value}`;
  contactSubmit.disabled = true;
  contactStatus.textContent = 'Ihre Anfrage wird übermittelt …';
  try {
    const response = await fetch(contactForm.action, {
      method: 'POST',
      body: new FormData(contactForm),
      headers: { Accept: 'application/json' }
    });
    const result = await response.json();
    if (!result || typeof result.success !== 'boolean') {
      throw new Error('Ungültige Antwort vom Kontaktformular-Server.');
    }
    if (!response.ok || !result.success) {
      contactStatus.classList.add('is-error');
      contactStatus.textContent = 'Die Anfrage konnte nicht versendet werden. Bitte schreiben Sie uns direkt per E-Mail.';
      return;
    }
    contactForm.reset();
    contactStatus.textContent = 'Danke! Ihre Anfrage wurde übermittelt.';
  } catch (error) {
    console.error('Kontaktformular: Anfrage fehlgeschlagen.', error);
    contactStatus.classList.add('is-error');
    contactStatus.textContent = 'Die Anfrage konnte nicht versendet werden. Bitte schreiben Sie uns direkt per E-Mail.';
  } finally {
    contactSubmit.disabled = false;
  }
});

const chatWidget = document.getElementById('chat-widget');
const chatPanel = document.getElementById('chat-panel');
const chatToggle = chatWidget.querySelector('.chat-toggle');
const chatClose = chatWidget.querySelector('.chat-close');
const chatMessages = chatWidget.querySelector('.chat-messages');
const chatForm = chatWidget.querySelector('.chat-form');
const chatInput = document.getElementById('chat-input');

function setChatOpen(open, returnFocus = false) {
  chatPanel.hidden = !open;
  chatToggle.setAttribute('aria-expanded', String(open));
  if (open) chatClose.focus();
  else if (returnFocus) chatToggle.focus();
}

function addChatMessage(text, kind) {
  const message = document.createElement('p');
  message.className = `chat-message chat-${kind}`;
  message.textContent = text;
  chatMessages.appendChild(message);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function answerChat(question) {
  const text = question.toLocaleLowerCase('de');
  let answer;
  if (/wie lange|dauer|wann|frist|garantie|vertrag|kündig|kuendig|zahlungs|rechnung|mein projekt|meine idee/.test(text)) {
    answer = 'Zeitplan, Vertrag oder Rechnung hängen vom Projekt ab. Schreiben Sie uns kurz über das Kontaktformular, dann klären wir es konkret.';
  } else if (/kontakt|erreich|anfrage|erstgespräch|termin|e-?mail|telefon/.test(text)) {
    answer = 'Schreiben Sie uns über das Formular oder direkt an kontakt.spow.buiz@gmail.com. Das erste Gespräch dauert 30 Minuten und ist kostenlos.';
  } else if (/preis|kost|budget|teuer|günstig|guenstig|euro|€/.test(text)) {
    answer = 'Die Preise stehen im Abschnitt „Preise“ und verstehen sich netto zzgl. USt. Wenn Ihr Vorhaben nicht genau zu einem Paket passt, besprechen wir den Umfang persönlich.';
  } else if (/ablauf|prozess|zusammenarbeit|wie (funktioniert|arbeitet|läuft|laeuft|geht)/.test(text)) {
    answer = 'Wir starten mit Ihren Zielen, legen gemeinsam die Richtung fest und setzen den passenden Teil um – von Branding bis Website. Mehr dazu steht unter „Ablauf“.';
  } else if (/webdesign|website|webseite|homepage|one.?pager/.test(text)) {
    answer = 'Wir gestalten Websites, die Ihr Angebot verständlich erklären und auf dem Handy genauso gut funktionieren wie am Desktop. Die Pakete stehen unter „Preise“.';
  } else if (/logo|branding|identität|identitaet|brand identity/.test(text)) {
    answer = 'Bei Logo & Branding reicht das Angebot vom Logo-Refresh bis zum vollständigen visuellen System mit Farben und Schriften. Die Details stehen unter „Preise“.';
  } else if (/content|social media|social-media|redaktionsplan/.test(text)) {
    answer = 'Je nach Paket bekommen Sie Themen, Ideen, Texte und einen Redaktionskalender. Die Details finden Sie unter „Leistungen“ und „Preise“.';
  } else if (/analyse|audit|strategie|positionierung|roadmap/.test(text)) {
    answer = 'Wir schauen auf Marke, Zielgruppe, Wettbewerb und Ihren bisherigen Auftritt. Daraus leiten wir konkrete nächste Schritte ab.';
  } else if (/leistung|angebot|macht ihr|bietet ihr|machen sie|bieten sie|was macht|was bietet|service/.test(text)) {
    answer = 'Wir unterstützen bei Analyse, Markenstrategie, Content-Planung, Webdesign und Branding – auf Wunsch auch mit laufender Betreuung. Alle Bereiche finden Sie unter „Leistungen“.';
  } else {
    answer = 'Dazu gibt es hier keine passende Antwort. Schreiben Sie uns über das Kontaktformular, dann meldet sich unser Team persönlich.';
  }
  addChatMessage(question, 'question');
  addChatMessage(answer, 'answer');
}

chatToggle.addEventListener('click', () => setChatOpen(chatPanel.hidden, !chatPanel.hidden));
chatClose.addEventListener('click', () => setChatOpen(false, true));
chatPanel.addEventListener('keydown', event => {
  if (event.key === 'Escape') setChatOpen(false, true);
});
chatWidget.querySelector('.chat-contact').addEventListener('click', () => setChatOpen(false));
chatWidget.querySelectorAll('[data-chat-question]').forEach(button => {
  button.addEventListener('click', () => answerChat(button.dataset.chatQuestion));
});
chatForm.addEventListener('submit', event => {
  event.preventDefault();
  const question = chatInput.value.trim();
  if (!question) return;
  answerChat(question);
  chatInput.value = '';
});
chatWidget.hidden = false;

const canvas = document.getElementById('network-background');
const context = canvas.getContext('2d');
if (context) {
  const hubs = [
    [.85, -.2], [.7, -.9], [.55, -1.65], [.2, -2.05],
    [-.4, -1.05], [.35, .45], [.1, 1.05], [.55, 1.8],
    [.65, 2.35], [-.15, 2.15], [-.55, 1.6], [-.45, .35],
    [.1, -.4], [.9, 2.2]
  ];
  const connections = [
    [0, 1], [0, 5], [0, 7], [1, 2], [1, 4], [1, 5], [1, 12],
    [2, 3], [2, 7], [2, 12], [3, 4], [3, 9], [4, 11], [4, 12],
    [5, 6], [5, 7], [5, 11], [5, 13], [6, 7], [6, 9], [6, 11],
    [7, 8], [7, 9], [8, 13], [9, 10], [10, 11], [11, 12]
  ];
  const nodes = Array.from({ length: 32 }, (_, index) => ({
    x: (index * 0.61803398875) % 1,
    y: (index * 0.75487766625) % 1,
    phase: index * 1.7
  }));
  let width = 0;
  let height = 0;
  let frame = 0;

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    draw(0);
  }

  function spherePoint(latitude, longitude) {
    return {
      x: Math.cos(latitude) * Math.sin(longitude),
      y: Math.sin(latitude),
      z: Math.cos(latitude) * Math.cos(longitude)
    };
  }

  const globeLines = [];
  for (let latitude = -Math.PI / 3; latitude <= Math.PI / 3 + .01; latitude += Math.PI / 6) {
    globeLines.push(Array.from({ length: 73 }, (_, i) => spherePoint(latitude, i * Math.PI / 36)));
  }
  for (let longitude = 0; longitude < Math.PI; longitude += Math.PI / 6) {
    for (const offset of [0, Math.PI]) {
      globeLines.push(Array.from({ length: 73 }, (_, i) => spherePoint(-Math.PI / 2 + i * Math.PI / 36, longitude + offset)));
    }
  }
  const hubPoints = hubs.map(([latitude, longitude]) => spherePoint(latitude, longitude));
  const routes = connections.map(([start, end]) => {
    const a = hubPoints[start];
    const b = hubPoints[end];
    const angle = Math.acos(Math.max(-1, Math.min(1, a.x * b.x + a.y * b.y + a.z * b.z)));
    const sine = Math.sin(angle);
    return Array.from({ length: 41 }, (_, i) => {
      const progress = i / 40;
      const from = Math.sin((1 - progress) * angle) / sine;
      const to = Math.sin(progress * angle) / sine;
      return {
        x: a.x * from + b.x * to,
        y: a.y * from + b.y * to,
        z: a.z * from + b.z * to,
        altitude: 1 + .18 * Math.sin(progress * Math.PI)
      };
    });
  });

  function draw(time) {
    context.clearRect(0, 0, width, height);
    const mobile = width < 650;
    const radius = Math.min(width * (mobile ? .48 : .29), height * .38, 350);
    const centerX = width * (mobile ? .74 : .79);
    const centerY = height * (mobile ? .55 : .49);
    const rotation = time * .000045 - .4;

    function project(point, altitude = 1) {
      const x = point.x * Math.cos(rotation) + point.z * Math.sin(rotation);
      const z = point.z * Math.cos(rotation) - point.x * Math.sin(rotation);
      return { x: centerX + x * radius * altitude, y: centerY - point.y * radius * altitude, z };
    }

    function globeLine(points) {
      context.beginPath();
      let drawing = false;
      points.forEach(point => {
        const projected = project(point);
        if (projected.z < 0) {
          drawing = false;
        } else if (drawing) {
          context.lineTo(projected.x, projected.y);
        } else {
          context.moveTo(projected.x, projected.y);
          drawing = true;
        }
      });
      context.stroke();
    }

    context.lineWidth = 1;
    context.strokeStyle = 'rgba(190, 149, 255, .18)';
    globeLines.forEach(globeLine);

    context.beginPath();
    context.arc(centerX, centerY, radius, 0, Math.PI * 2);
    context.strokeStyle = 'rgba(201, 168, 255, .25)';
    context.stroke();

    routes.forEach((route, index) => {
      function routePoint(progress) {
        const position = progress * (route.length - 1);
        const lower = Math.floor(position);
        const upper = Math.min(lower + 1, route.length - 1);
        const fraction = position - lower;
        const a = route[lower];
        const b = route[upper];
        return project({
          x: a.x + (b.x - a.x) * fraction,
          y: a.y + (b.y - a.y) * fraction,
          z: a.z + (b.z - a.z) * fraction
        }, a.altitude + (b.altitude - a.altitude) * fraction);
      }

      context.beginPath();
      let drawing = false;
      for (const location of route) {
        const point = project(location, location.altitude);
        if (point.z < 0) {
          drawing = false;
        } else if (drawing) {
          context.lineTo(point.x, point.y);
        } else {
          context.moveTo(point.x, point.y);
          drawing = true;
        }
      }
      context.strokeStyle = 'rgba(199, 144, 255, .32)';
      context.stroke();

      for (let direction = 0; direction < 2; direction++) {
        const travel = (time * .00032 * (1 + index % 3 * .13) + index * .13 + direction * .45) % 1;
        const progress = direction === 0 ? travel : 1 - travel;
        const signal = routePoint(progress);
        if (signal.z < 0) continue;
        context.beginPath();
        context.arc(signal.x, signal.y, direction === 0 ? 2.4 : 1.8, 0, Math.PI * 2);
        context.fillStyle = direction === 0 ? '#f5e9ff' : '#cda3ff';
        context.shadowBlur = 10;
        context.shadowColor = '#be79ff';
        context.fill();
        context.shadowBlur = 0;
      }
    });

    hubPoints.forEach(hub => {
      const point = project(hub);
      if (point.z < 0) return;
      context.beginPath();
      context.arc(point.x, point.y, 2.5, 0, Math.PI * 2);
      context.fillStyle = 'rgba(230, 205, 255, .85)';
      context.fill();
    });

    const positions = nodes.map(node => ({
      x: (node.x * width + Math.sin(time * .00015 + node.phase) * 12),
      y: (node.y * height + Math.cos(time * .00013 + node.phase) * 12)
    }));
    context.lineWidth = .7;
    positions.forEach((point, index) => {
      for (let i = index + 1; i < positions.length; i++) {
        const other = positions[i];
        const distance = Math.hypot(point.x - other.x, point.y - other.y);
        if (distance < 150) {
          context.beginPath();
          context.moveTo(point.x, point.y);
          context.lineTo(other.x, other.y);
          context.strokeStyle = `rgba(185, 143, 255, ${(1 - distance / 150) * .22})`;
          context.stroke();
        }
      }
      context.beginPath();
      context.arc(point.x, point.y, 1.2, 0, Math.PI * 2);
      context.fillStyle = 'rgba(214, 188, 255, .55)';
      context.fill();
    });
  }

  function animate(time) {
    draw(time);
    frame = requestAnimationFrame(animate);
  }

  function updateAnimation() {
    cancelAnimationFrame(frame);
    if (!document.hidden) {
      frame = requestAnimationFrame(animate);
    }
  }

  resize();
  updateAnimation();
  window.addEventListener('resize', resize);
  document.addEventListener('visibilitychange', updateAnimation);
}

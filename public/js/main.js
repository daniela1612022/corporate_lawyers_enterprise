(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reducedMotion.matches;

  document.documentElement.classList.add('js');
  for (const id of ['#year', '#creditYear']) $(id).textContent = new Date().getFullYear();

  /* ── Efectos ligados al scroll: una sola lectura por fotograma ── */
  const header = $('#header');
  const progress = $('#scrollProgress');
  const heroPhoto = $('#heroPhoto');
  const ribbon = $('#ribbon');
  const band = $('#band');
  const bandFrame = $('#bandFrame');
  const bandPhoto = $('img', bandFrame);
  let ticking = false;

  // Teléfono: la tarjeta que queda debajo retrocede mientras la siguiente la cubre
  const phone = window.matchMedia('(max-width: 820px)');
  const stack = $$('.story__step');
  function stackCards(vh) {
    const tops = stack.map((card) => card.getBoundingClientRect().top);
    stack.slice(0, -1).forEach((card, i) => {
      const covered = Math.min(Math.max(1 - (tops[i + 1] - tops[i]) / (vh * 0.7), 0), 1);
      card.style.transform = `scale(${1 - covered * 0.06})`;
    });
  }
  phone.addEventListener('change', () => stack.forEach((card) => { card.style.transform = ''; }));

  /* ── Escritorio: escenas ligadas al scroll ──
     1. La portada se cierra en un retrato y deja leer la promesa de la firma.
     2. Quiénes somos, misión y visión pasan en horizontal.
     3. Cada valor se enciende al cruzar el centro.
     Sin .scenes (movimiento reducido, ventana baja, tableta) todo queda en flujo normal. */
  const sceneQuery = window.matchMedia('(min-width: 1025px) and (min-height: 620px) and (prefers-reduced-motion: no-preference)');
  const root = document.documentElement;
  const hero = $('.hero');
  const heroFigure = $('#heroFigure');
  const heroLayers = [heroPhoto, heroFigure];
  const heroLines = $$('.hero__title .line');
  const heroRest = $$('.hero__desc, .hero__actions, .hero__panel');
  const statement = $('#statement');
  const story = $('.story');
  const track = $('#storyTrack');
  const trackPhotos = $$('.story__inline', track);
  const year = $('.story__year');
  const values = $$('.value');
  const clamp = (n) => Math.min(Math.max(n, 0), 1);
  const smooth = (n) => n * n * (3 - 2 * n);
  let travel = 0;

  statement.replaceChildren(...statement.textContent.split(' ').flatMap((word) => {
    const span = document.createElement('span');
    span.textContent = word;
    return [span, ' '];
  }));
  const statementWords = $$('span', statement);

  const stats = $('#stats');
  const ruler = $('#ruler');
  const yearsFigure = $('#yearsFigure');
  const ticks = [];
  for (let n = 2010; n <= new Date().getFullYear(); n += 1) {
    const tick = document.createElement('i');
    if (n % 5 === 0) tick.className = 'is-major';
    ticks.push(tick);
  }
  ruler.append(...ticks);

  // El titular se mueve apenas con el puntero, entre la pared y la estatua
  hero.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || !sceneQuery.matches) return;
    const x = e.clientX / window.innerWidth - 0.5;
    const y = e.clientY / window.innerHeight - 0.5;
    heroLines.forEach((line, i) => { line.style.translate = `${x * (i ? 14 : -26)}px ${y * (i ? 8 : -14)}px`; });
  });

  function layoutScenes() {
    const on = sceneQuery.matches;
    root.classList.toggle('scenes', on);
    if (on) {
      travel = track.scrollWidth - root.clientWidth;
      story.style.height = `${travel + window.innerHeight}px`;
    } else {
      story.style.height = '';
      [...heroLayers, statement, track, year, ...heroLines, ...heroRest, ...statementWords, ...values, ...trackPhotos.map((el) => $('img', el))]
        .forEach((el) => el.removeAttribute('style'));
    }
  }

  function playScenes(vh) {
    const vw = root.clientWidth;
    const heroBox = hero.getBoundingClientRect();
    if (heroBox.bottom > 0) {
      const t = -heroBox.top / (heroBox.height - vh);
      const close = smooth(clamp(t / 0.6));
      const leave = clamp(t / 0.32);
      const clip = `inset(${close * 14}% ${close * 6.5}% ${close * 9}% ${close * 55}% round ${close * 14}px)`;
      heroLayers.forEach((el) => {
        el.style.clipPath = clip;
        el.style.transform = `scale(${1 + close * 0.04})`;
      });
      heroPhoto.style.setProperty('--shade', 1 - close * 0.85);
      heroLines.forEach((line, i) => {
        // La primera línea pasa por detrás de la estatua; las otras salen por la izquierda
        line.style.transform = `translateX(${leave * leave * [46, -52, -64][i]}vw)`;
        line.style.opacity = 1 - clamp((leave - 0.35) / 0.65);
      });
      heroRest.forEach((el) => {
        el.style.opacity = 1 - clamp(leave * 2);
        el.style.visibility = leave > 0.5 ? 'hidden' : '';
      });
      const read = clamp((t - 0.34) / 0.5) * (statementWords.length + 2);
      statement.style.visibility = read > 0 ? 'visible' : '';
      statementWords.forEach((word, i) => {
        const lit = clamp((read - i) / 2);
        word.style.opacity = lit;
        word.style.transform = `translateY(${(1 - lit) * 0.35}em)`;
      });
    }

    const storyBox = story.getBoundingClientRect();
    if (storyBox.top < vh && storyBox.bottom > 0) {
      const x = Math.min(Math.max(-storyBox.top, 0), travel);
      track.style.transform = `translate3d(${-x}px, 0, 0)`;
      year.style.transform = `translate3d(${x * 0.22}px, 0, 0)`;
      trackPhotos.forEach((el) => {
        const box = el.getBoundingClientRect();
        const off = (box.left + box.width / 2 - vw / 2) / vw;
        $('img', el).style.transform = `translate3d(${Math.min(Math.max(off, -1), 1) * -6}%, 0, 0) scale(1.14)`;
      });
    }

    values.forEach((el) => {
      const box = el.getBoundingClientRect();
      if (box.bottom < 0 || box.top > vh) return;
      const off = Math.abs(box.top + box.height / 2 - vh * 0.52) / vh;
      el.style.setProperty('--lit', clamp(1.25 - off * 4).toFixed(3));
    });
  }

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    header.classList.toggle('is-scrolled', y > 40);
    progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    if (calm()) return;
    if (phone.matches) stackCards(vh);
    if (root.classList.contains('scenes')) playScenes(vh);
    else if (y < vh) heroLayers.forEach((el) => { el.style.transform = `translateY(${y * -0.12}px)`; });
    if (y < vh * 2) ribbon.style.transform = `translateX(${y * -0.45}px)`;

    // Cifras: la regla avanza de 2010 a hoy y la foto se desplaza dentro del número
    const figures = stats.getBoundingClientRect();
    if (figures.top < vh && figures.bottom > 0) {
      const box = ruler.getBoundingClientRect();
      const done = clamp((vh * 0.98 - box.top) / (vh * 0.2)) * (ticks.length + 3);
      ticks.forEach((tick, i) => { tick.style.transform = `scaleY(${0.12 + 0.88 * smooth(clamp((done - i) / 3))})`; });
      yearsFigure.style.backgroundPositionY = `${clamp((vh - figures.top) / (vh + figures.height)) * 100}%`;
    }

    // La franja pasa de recuadro a pantalla completa mientras sube
    const top = band.getBoundingClientRect().top;
    if (top < vh && top > -band.offsetHeight) {
      const t = Math.min(Math.max((vh - top) / (vh * 0.85), 0), 1);
      const gap = 1 - t;
      bandFrame.style.clipPath = `inset(${gap * 14}% ${gap * 16}% 0 round ${gap * 12}px)`;
      bandPhoto.style.transform = `scale(${1 + gap * 0.18})`;
    }
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  function relayout() { layoutScenes(); onScroll(); }
  window.addEventListener('resize', relayout);
  sceneQuery.addEventListener('change', relayout);
  document.fonts.ready.then(relayout);
  relayout();

  /* ── Menú móvil ── */
  const toggle = $('#navToggle');
  const menu = $('#navMenu');
  const behindMenu = [$('main'), $('.footer'), $('#waFloat')];

  function setMenu(open) {
    menu.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', open);
    toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    document.body.style.overflow = open ? 'hidden' : '';
    behindMenu.forEach((el) => { el.inert = open; });
  }
  const menuIsOpen = () => toggle.getAttribute('aria-expanded') === 'true';

  toggle.addEventListener('click', () => setMenu(!menuIsOpen()));
  header.addEventListener('click', (e) => { if (menuIsOpen() && e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && menuIsOpen()) { setMenu(false); toggle.focus(); }
  });
  window.matchMedia('(min-width: 821px)').addEventListener('change', () => { if (menuIsOpen()) setMenu(false); });

  /* ── Titular: recorre las áreas una vez y se detiene ── */
  const rotator = $('#rotator');
  const words = ['laborales', 'tributarias', 'legales'];

  function nextWord() {
    const word = words.shift();
    if (!word || calm()) return;
    const current = $('em:not(.is-out)', rotator);
    const next = document.createElement('em');
    next.textContent = word;
    next.className = 'is-in';
    current.className = 'is-out';
    current.setAttribute('aria-hidden', 'true');
    current.addEventListener('animationend', () => current.remove(), { once: true });
    rotator.append(next);
    setTimeout(nextWord, 1900);
  }
  setTimeout(nextWord, document.documentElement.classList.contains('intro') ? 3300 : 2200);

  /* ── Iconos: se dibujan una vez al entrar en pantalla ── */
  const drawObserver = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry, i) => {
      entry.target.style.setProperty('--delay', `${Math.min(i, 5) * 0.09}s`);
      entry.target.classList.add('is-drawn');
      drawObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -10% 0px' });
  if (!calm()) {
    $$('.art').forEach((el) => { el.classList.add('will-draw'); drawObserver.observe(el); });
  }

  /* ── Historia: en tableta y teléfono cada foto se descubre al llegar ── */
  const seenObserver = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry) => {
      entry.target.classList.add('is-seen');
      seenObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px' });

  stack.forEach((s) => seenObserver.observe(s));

  /* ── Contadores (el HTML ya trae el valor final) ── */
  function count(el) {
    const target = Number(el.dataset.target);
    const start = performance.now();
    const duration = 1400;
    (function frame(now) {
      const t = Math.min(Math.max((now - start) / duration, 0), 1);
      el.textContent = Math.round(target * (1 - (1 - t) ** 3));
      if (t < 1) requestAnimationFrame(frame);
    })(start);
  }
  const counterObserver = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry) => {
      counterObserver.unobserve(entry.target);
      if (!calm()) count(entry.target);
    });
  }, { threshold: 0.4 });
  $$('.counter').forEach((el) => counterObserver.observe(el));

  /* ── Enlace activo del menú ── */
  const navLinks = $$('.nav__link');
  const linkFor = { inicio: 'inicio', 'quienes-somos': 'quienes-somos', mision: 'quienes-somos', vision: 'quienes-somos', servicios: 'servicios', valores: 'servicios', band: 'servicios', contacto: 'contacto' };
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry) => {
      navLinks.forEach((link) => {
        const active = link.hash === `#${linkFor[entry.target.id]}`;
        link.classList.toggle('is-active', active);
        if (active) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -55% 0px' });
  Object.keys(linkFor).forEach((id) => sectionObserver.observe(document.getElementById(id)));

  /* ── Servicios: cada foto filtra su área; pulsarla otra vez muestra todos ── */
  const cards = $$('.service-card');
  const areas = $$('.area');
  const showAll = $('#showAll');
  const filterStatus = $('#filterStatus');
  cards.forEach((card, i) => { card.style.viewTransitionName = `servicio-${i}`; });

  /* Escritorio: la lista es un índice y el escaparate muestra foto y detalle */
  const desktop = window.matchMedia('(min-width: 1025px)');
  const showcase = $('#showcase');
  const showcasePhotos = $$('#showcasePhotos img');
  const showcaseText = $('#showcaseText');
  const showcaseLink = $('#showcaseLink');
  let current = null;
  let layer = 0;

  function showService(card) {
    if (!card || card === current) return;
    const index = cards.indexOf(card);
    const down = !current || index > cards.indexOf(current);
    const first = !current;
    if (current) current.classList.remove('is-current');
    card.classList.add('is-current');
    current = card;
    const photo = showcasePhotos[index];
    photo.style.zIndex = layer += 1;
    showcaseText.textContent = $('p', card).textContent;
    const topic = $('h3', card).textContent;
    showcaseLink.dataset.subject = topic;
    showcaseLink.setAttribute('aria-label', `Consultar sobre ${topic}`);
    if (first || calm()) return;
    photo.animate(
      [{ clipPath: down ? 'inset(100% 0 0 0)' : 'inset(0 0 100% 0)', transform: 'scale(1.18)' }, { clipPath: 'inset(0)', transform: 'none' }],
      { duration: 700, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' },
    );
    showcaseText.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 450, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
  }
  showcase.hidden = false;
  showService(cards[0]);
  cards.forEach((card) => {
    card.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && desktop.matches) showService(card); });
    $('.service-card__more', card).addEventListener('focus', () => { if (desktop.matches) showService(card); });
  });

  const pressed = () => areas.find((b) => b.getAttribute('aria-pressed') === 'true');

  function applyFilter(area, animate = true) {
    areas.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === area));
    const update = () => {
      cards.forEach((card) => { card.hidden = Boolean(area) && !card.dataset.area.split(' ').includes(area); });
      showAll.hidden = !area;
      if (current.hidden) showService(cards.find((c) => !c.hidden));
      filterStatus.textContent = `${cards.filter((c) => !c.hidden).length} servicios${area ? ` en el área: ${$('strong', pressed()).textContent}` : ''}`;
    };
    if (animate && document.startViewTransition && !calm()) document.startViewTransition(update);
    else update();
  }
  areas.forEach((b) => b.addEventListener('click', () => {
    applyFilter(b.getAttribute('aria-pressed') === 'true' ? null : b.dataset.filter);
  }));
  showAll.addEventListener('click', () => {
    const current = pressed();
    applyFilter(null);
    if (current) current.focus({ preventScroll: true });
  });
  $$('[data-go-filter]').forEach((a) => a.addEventListener('click', () => applyFilter(a.dataset.goFilter, false)));

  /* ── Hoja inferior: detalle de servicios y secciones en teléfono ── */
  const sheet = $('#sheet');
  const sheetCta = $('#sheetCta');

  function openSheet(button) {
    const source = document.getElementById(button.dataset.sheet);
    const holder = button.closest('.service-card, .story__step');
    const icon = $('.art', holder);
    $('#sheetTitle').textContent = $('h2, h3', holder).textContent;
    $('#sheetIcon').replaceChildren(...(icon ? [icon.cloneNode(true)] : []));
    $('#sheetBody').replaceChildren(...(source.matches('p') ? [source] : [...source.children]).map((el) => {
      const copy = el.cloneNode(true);
      copy.removeAttribute('id');
      return copy;
    }));
    sheetCta.dataset.topic = button.dataset.topic || '';
    sheet.showModal();
    sheet.scrollTop = 0;
    document.body.style.overflow = 'hidden';
    requestAnimationFrame(() => sheet.classList.add('is-open'));
  }
  function closeSheet() {
    if (!sheet.open) return;
    sheet.classList.remove('is-open');
    document.body.style.overflow = '';
    setTimeout(() => sheet.close(), calm() ? 0 : 300);
  }
  $$('[data-sheet]').forEach((b) => b.addEventListener('click', () => {
    if (desktop.matches && b.matches('.service-card__more')) showService(b.closest('.service-card'));
    else openSheet(b);
  }));
  $('#sheetClose').addEventListener('click', closeSheet);
  sheet.addEventListener('click', (e) => { if (e.target === sheet) closeSheet(); });
  sheet.addEventListener('cancel', (e) => { e.preventDefault(); closeSheet(); });
  sheetCta.addEventListener('click', (e) => {
    e.preventDefault();
    if (sheetCta.dataset.topic) form.elements.subject.value = sheetCta.dataset.topic;
    sheet.classList.remove('is-open');
    document.body.style.overflow = '';
    sheet.close();
    $('#contacto').scrollIntoView();
  });

  /* ── WhatsApp flotante: oculto en la portada, en contacto y, en teléfono, sobre las tarjetas ── */
  const waFloat = $('#waFloat');
  const covered = new Set([$('#inicio')]);
  const waObserver = new IntersectionObserver((entries) => {
    entries.forEach((e) => covered[e.isIntersecting ? 'add' : 'delete'](e.target));
    waFloat.classList.toggle('is-visible', covered.size === 0);
  }, { rootMargin: '-25% 0px -25% 0px' });
  $$(phone.matches ? '#inicio, #contacto, .story' : '#inicio, #contacto').forEach((el) => waObserver.observe(el));

  /* ── Formulario de contacto ── */
  const form = $('#contactForm');
  const status = $('#formStatus');
  const submit = $('button[type="submit"]', form);
  const submitText = $('span', submit);
  const fields = ['firstName', 'lastName', 'email', 'subject', 'message', 'consent'].map((n) => form.elements[n]);
  const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/;
  const MESSAGES = {
    firstName: 'Escriba su nombre.',
    lastName: 'Escriba su apellido.',
    email: 'Escriba un correo válido, por ejemplo nombre@empresa.com.',
    message: 'Cuéntenos brevemente su caso.',
    consent: 'Necesitamos su autorización para responderle.',
  };
  let sending = false;

  // Cada servicio lleva al formulario con el asunto ya escrito
  $$('[data-subject]').forEach((a) => a.addEventListener('click', () => {
    form.elements.subject.value = a.dataset.subject;
  }));

  function isValid(field) {
    if (field.type === 'checkbox') return field.checked;
    const value = field.value.trim();
    if (field.type === 'email') return EMAIL_RE.test(value);
    return !field.required || value !== '';
  }
  function showError(field, invalid) {
    field.setAttribute('aria-invalid', invalid);
    document.getElementById(`${field.id}-error`).textContent = invalid ? MESSAGES[field.name] || 'Revise este campo.' : '';
  }
  fields.forEach((field) => field.addEventListener('input', () => {
    if (field.getAttribute('aria-invalid') === 'true' && isValid(field)) showError(field, false);
  }));

  function setStatus(text, type) {
    status.textContent = text;
    status.className = `form-status${type ? ` is-${type}` : ''}`;
  }

  // Si el envío falla, el texto escrito no se pierde: se ofrece mandarlo por WhatsApp
  function offerWhatsApp() {
    const { firstName, lastName, message } = form.elements;
    const text = `Hola, soy ${firstName.value.trim()} ${lastName.value.trim()}. ${message.value.trim()}`.slice(0, 1500);
    const link = document.createElement('a');
    link.href = `https://wa.me/573106255362?text=${encodeURIComponent(text)}`;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Enviarlo por WhatsApp';
    setStatus('No pudimos enviar su mensaje. Lo que escribió sigue aquí. ', 'error');
    status.append(link);
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (sending) return;
    setStatus('');

    const invalid = fields.filter((field) => {
      const bad = !isValid(field);
      showError(field, bad);
      return bad;
    });
    if (invalid.length) { invalid[0].focus(); return; }

    sending = true;
    submit.setAttribute('aria-disabled', 'true');
    submitText.textContent = 'Enviando…';

    const data = Object.fromEntries(new FormData(form));
    data.consent = form.elements.consent.checked;

    try {
      const res = await fetch('/api/contacto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const result = await res.json().catch(() => ({}));
      if (res.ok && result.ok) {
        form.reset();
        setStatus('Mensaje enviado. Nos pondremos en contacto pronto.', 'ok');
      } else if (res.status === 400 && result.fields) {
        const bad = fields.filter((f) => result.fields.includes(f.name));
        bad.forEach((f) => showError(f, true));
        if (bad[0]) bad[0].focus();
      } else {
        offerWhatsApp();
      }
    } catch {
      offerWhatsApp();
    } finally {
      sending = false;
      submit.removeAttribute('aria-disabled');
      submitText.textContent = 'Enviar mensaje';
    }
  });
})();

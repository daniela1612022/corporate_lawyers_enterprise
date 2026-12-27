(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const calm = () => reducedMotion.matches;

  document.documentElement.classList.add('js');
  $('#year').textContent = new Date().getFullYear();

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

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    const max = document.documentElement.scrollHeight - vh;
    header.classList.toggle('is-scrolled', y > 40);
    progress.style.transform = `scaleX(${max > 0 ? Math.min(y / max, 1) : 0})`;
    if (calm()) return;
    if (phone.matches) stackCards(vh);
    if (y < vh) heroPhoto.style.transform = `translateY(${y * -0.12}px)`;
    if (y < vh * 2) ribbon.style.transform = `translateX(${y * -0.45}px)`;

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
  onScroll();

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
  setTimeout(nextWord, 2200);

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

  /* ── Historia: la imagen cambia con el texto que se lee ── */
  const steps = $$('.story__step');
  const frames = $$('.story__frame');
  const dots = $$('.story__dots i');

  const stepObserver = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry) => {
      const index = Number(entry.target.dataset.step);
      frames.forEach((f, i) => {
        f.classList.toggle('is-current', i === index);
        f.classList.toggle('is-past', i < index);
      });
      dots.forEach((d, i) => d.classList.toggle('is-current', i === index));
    });
  }, { rootMargin: '-50% 0px -50% 0px' });

  const seenObserver = new IntersectionObserver((entries) => {
    entries.filter((e) => e.isIntersecting).forEach((entry) => {
      entry.target.classList.add('is-seen');
      seenObserver.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px' });

  steps.forEach((s) => { stepObserver.observe(s); seenObserver.observe(s); });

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

  const pressed = () => areas.find((b) => b.getAttribute('aria-pressed') === 'true');

  function applyFilter(area, animate = true) {
    areas.forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === area));
    const update = () => {
      cards.forEach((card) => { card.hidden = Boolean(area) && !card.dataset.area.split(' ').includes(area); });
      showAll.hidden = !area;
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
  $$('[data-sheet]').forEach((b) => b.addEventListener('click', () => openSheet(b)));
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

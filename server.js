const express = require('express');
const nodemailer = require('nodemailer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

const {
  SMTP_HOST = 'smtp.hostinger.com',
  SMTP_PORT = '465',
  SMTP_USER,
  SMTP_PASS,
  CONTACT_TO = 'juridicolaboral@corporatelawyers.info',
} = process.env;

const mailer = SMTP_USER && SMTP_PASS
  ? nodemailer.createTransport({
      host: SMTP_HOST,
      port: Number(SMTP_PORT),
      secure: Number(SMTP_PORT) === 465,
      auth: { user: SMTP_USER, pass: SMTP_PASS },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    })
  : null;

if (!mailer) {
  console.warn('Formulario de contacto sin configurar: faltan SMTP_USER y SMTP_PASS.');
}

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

/* ── Cabeceras de seguridad ── */
app.use((req, res, next) => {
  res.set({
    'Content-Security-Policy': [
      "default-src 'self'",
      "img-src 'self' https://images.unsplash.com",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'self' https://growthtechlabs.com https://www.growthtechlabs.com",
    ].join('; '),
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  });
  next();
});

/* ── Formulario de contacto ── */
const LIMITS = { firstName: 80, lastName: 80, email: 160, subject: 160, message: 5000 };
const REQUIRED = ['firstName', 'lastName', 'email', 'message'];
const EMAIL_RE = /^[^\s@<>,;]+@[^\s@<>,;]+\.[^\s@<>,;]{2,}$/;

const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 10;
const attempts = new Map();

function isRateLimited(ip) {
  const now = Date.now();
  for (const [key, entry] of attempts) {
    if (now > entry.resetAt) attempts.delete(key);
  }
  const entry = attempts.get(ip) || { count: 0, resetAt: now + WINDOW_MS };
  entry.count += 1;
  attempts.set(ip, entry);
  return entry.count > MAX_PER_WINDOW;
}

app.post('/api/contacto', express.json({ limit: '20kb' }), async (req, res) => {
  const body = req.body || {};

  // Campo trampa: las personas no lo ven, los bots suelen rellenarlo.
  if (body.website) return res.json({ ok: true });

  const data = {};
  for (const field of Object.keys(LIMITS)) {
    const value = typeof body[field] === 'string' ? body[field].trim() : '';
    data[field] = field === 'message' ? value : value.replace(/\s+/g, ' ');
  }

  const invalid = Object.keys(LIMITS).filter((field) =>
    data[field].length > LIMITS[field] || (REQUIRED.includes(field) && !data[field]));
  if (data.email && !EMAIL_RE.test(data.email) && !invalid.includes('email')) invalid.push('email');
  if (body.consent !== true) invalid.push('consent');
  if (invalid.length) return res.status(400).json({ ok: false, error: 'invalid', fields: invalid });

  if (!mailer) return res.status(503).json({ ok: false, error: 'not_configured' });
  if (isRateLimited(req.ip)) return res.status(429).json({ ok: false, error: 'rate_limited' });

  const name = `${data.firstName} ${data.lastName}`;
  try {
    await mailer.sendMail({
      from: { name: 'Formulario web', address: SMTP_USER },
      to: CONTACT_TO,
      replyTo: { name, address: data.email },
      subject: `Consulta web: ${data.subject || name}`,
      text: [
        `Nombre: ${name}`,
        `Correo: ${data.email}`,
        `Asunto: ${data.subject || '(sin asunto)'}`,
        `Autorizó el tratamiento de sus datos: sí (${new Date().toISOString()})`,
        '',
        data.message,
      ].join('\n'),
    });
    return res.json({ ok: true });
  } catch (err) {
    console.error('Error al enviar el formulario de contacto:', err.message);
    return res.status(502).json({ ok: false, error: 'send_failed' });
  }
});

/* ── Páginas ──
   Hostinger guarda CSS y JS siete días en el navegador. Cada archivo se enlaza
   con una huella de su contenido (?v=…) para que un cambio se vea de inmediato. */
function renderPage(file) {
  const html = fs.readFileSync(path.join(PUBLIC_DIR, file), 'utf8');
  return html.replace(/"(\/(?:css|js|assets\/images)\/[^"#?]+\.(?:css|js|svg|webp))/g, (match, url) => {
    const content = fs.readFileSync(path.join(PUBLIC_DIR, url));
    return `"${url}?v=${crypto.createHash('sha256').update(content).digest('hex').slice(0, 10)}`;
  });
}
const pages = { home: renderPage('index.html'), legal: renderPage('legal.html'), notFound: renderPage('404.html') };

app.get(['/', '/index.html'], (req, res) => {
  res.set('Cache-Control', 'no-cache').type('html').send(pages.home);
});

app.get(['/legal', '/legal.html'], (req, res) => {
  res.set('Cache-Control', 'no-cache').type('html').send(pages.legal);
});

/* ── Archivos estáticos (solo public/) ── */
app.use('/assets', express.static(path.join(PUBLIC_DIR, 'assets'), { maxAge: '30d' }));
app.use(express.static(PUBLIC_DIR));

app.use((req, res) => {
  res.status(404).type('html').send(pages.notFound);
});

app.use((err, req, res, next) => {
  if (res.headersSent) return next(err);
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  return res.status(status).json({ ok: false, error: 'request_error' });
});

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});

const express = require('express');
const session = require('express-session');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_DIR = path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');
const PANEL_HTML = path.join(__dirname, '..', 'prototipo', 'index.html');

// Usuários fictícios de demonstração
const SENHA_DEMO = process.env.PAINEL_SENHA || 'demo1234';
const USUARIOS = {
  ana: { nome: 'Ana', unidades: ['gyn', 'sam', 'fox', 'alx'] },
  carlos: { nome: 'Carlos', unidades: ['gyn', 'sam', 'fox', 'alx'] },
  lucas: { nome: 'Lucas', unidades: ['gyn', 'sam', 'fox', 'alx'] }
};

function anonimizarHtml(html) {
  return html
    .replace(/const LOGO=\{[^}]*\};/, 'const LOGO={};')
    .replace(/Líder Goiânia/g, 'Unidade Norte')
    .replace(/Líder Samambaia/g, 'Unidade Sul')
    .replace(/Fox Ceilândia/g, 'Unidade Oeste')
    .replace(/Alexânia/g, 'Unidade Leste')
    .replace(/Goiânia/g, 'Norte')
    .replace(/Samambaia/g, 'Sul')
    .replace(/Ceilândia/g, 'Oeste')
    .replace(/lidereletrostaticagyn\.com\.br/g, 'unidade-norte.exemplo.com')
    .replace(/lidereletrostaticasam\.com\.br/g, 'unidade-sul.exemplo.com')
    .replace(/foxeletrostatica\.com\.br/g, 'unidade-oeste.exemplo.com')
    .replace(/WhatsApp do Maurício/g, 'WhatsApp da Diretoria');
}

function lerBanco() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(DB_FILE)) return { meses: {}, fichas: {} };
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function salvarBanco(db) {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), 'utf8');
}

app.use(express.urlencoded({ extended: false }));
app.use(express.json({ limit: '5mb' }));
app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax' }
}));

app.get('/', (req, res) => {
  if (!req.session.user) {
    return res.send(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Entrar — Painel das Unidades</title>
    <style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:#F5F6FA;font:500 16px/1.5 system-ui,sans-serif}main{width:min(92vw,400px);background:#fff;padding:32px;border-radius:28px;box-shadow:0 20px 40px -24px #12151d55}h1{margin:0 0 6px;font-size:24px}p{margin:0 0 20px;color:#565E6C;font-size:14px}form{display:grid;gap:12px}input{min-height:46px;padding:8px 14px;border:1px solid #BDC4CF;border-radius:12px;font:inherit}button{min-height:46px;border:0;border-radius:99px;background:#1502CC;color:#fff;font:650 16px inherit;cursor:pointer}.err{color:#B3261E;font-size:14px;font-weight:600}</style></head>
    <body><main><h1>Painel das Unidades</h1><p>Demo Node.js — entre com Ana, Carlos ou Lucas.</p>
    ${req.query.erro ? '<p class="err">Usuário ou senha inválidos.</p>' : ''}
    <form method="post" action="/login"><input name="usuario" placeholder="Nome (ex: Ana)" required autofocus><input name="senha" type="password" placeholder="Senha" required><button type="submit">Entrar</button></form></main></body></html>`);
  }

  if (!fs.existsSync(PANEL_HTML)) {
    return res.status(500).send('Gere o prototipo/index.html com montar.py primeiro.');
  }
  const csrf = req.session.csrf;
  const inj = `<script>window.PAINEL_API={url:"/api",csrf:${JSON.stringify(csrf)}};</script>`;
  const html = anonimizarHtml(fs.readFileSync(PANEL_HTML, 'utf8')).replace('<head>', `<head>\n${inj}`);
  res.type('html').send(html);
});

app.post('/login', (req, res) => {
  const key = String(req.body.usuario || '').trim().toLowerCase();
  const senha = String(req.body.senha || '');
  const u = USUARIOS[key];
  if (!u || senha !== SENHA_DEMO) {
    return res.redirect('/?erro=1');
  }
  req.session.user = u;
  req.session.csrf = crypto.randomBytes(24).toString('hex');
  res.redirect('/');
});

app.get('/sair.php', (req, res) => {
  req.session.destroy(() => res.redirect('/'));
});

app.get('/api', (req, res) => {
  if (!req.session.user) return res.status(401).json({ erro: 'Não autenticado' });
  const doc = String(req.query.doc || '');
  const db = lerBanco();
  if (doc === 'meses' || doc === 'fichas') {
    return res.json(db[doc] || {});
  }
  res.status(400).end();
});

app.put('/api', (req, res) => {
  if (!req.session.user) return res.status(401).end();
  if (req.get('X-CSRF-Token') !== req.session.csrf) return res.status(403).end();
  const doc = String(req.query.doc || '');
  const db = lerBanco();

  const mMes = doc.match(/^meses\/([a-z]{3}_\d{4}-\d{2})$/);
  if (mMes) {
    db.meses[mMes[1]] = req.body;
    salvarBanco(db);
    return res.status(204).end();
  }
  const mFic = doc.match(/^fichas\/([a-z]{3})$/);
  if (mFic) {
    db.fichas[mFic[1]] = req.body;
    salvarBanco(db);
    return res.status(204).end();
  }
  res.status(400).end();
});

app.listen(PORT, () => console.log(`Painel rodando em http://localhost:${PORT}`));

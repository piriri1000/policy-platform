/* ═══════════════════════════════════════════════════
   PolicyVote — Shared App Utilities
   ═══════════════════════════════════════════════════ */

/* ─── API Helper ──────────────────────────────── */
const API = {
  async get(url) {
    const res = await fetch(url, { credentials: 'include' });
    return res.json();
  },
  async post(url, body) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    });
    return res.json();
  },
};

/* ─── Toast ───────────────────────────────────── */
function showToast(msg, type = 'info', duration = 3200) {
  let zone = document.querySelector('.toast-zone');
  if (!zone) { zone = document.createElement('div'); zone.className = 'toast-zone'; document.body.appendChild(zone); }
  const icons = { success: '✅', error: '❌', info: '💬', warning: '⚠️' };
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icons[type] || ''}</span><span>${msg}</span>`;
  zone.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(40px)'; t.style.transition = 'all .3s'; setTimeout(() => t.remove(), 300); }, duration);
}

/* ─── XP Pop ──────────────────────────────────── */
function showXP(amount) {
  const el = document.createElement('div');
  el.className = 'xp-pop';
  el.innerHTML = `⚡ +${amount} XP 획득!`;
  document.body.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; el.style.transform = 'translateY(-20px)'; el.style.transition = 'all .4s'; setTimeout(() => el.remove(), 400); }, 2200);
}

/* ─── Auth State ──────────────────────────────── */
let _user = null;

async function loadUser() {
  try {
    const data = await API.get('/api/auth/me');
    _user = data.logged_in ? data.user : null;
    renderNavUser();
    return _user;
  } catch { _user = null; renderNavUser(); return null; }
}

function getUser() { return _user; }

function renderNavUser() {
  const area = document.getElementById('nav-user-area');
  if (!area) return;
  if (_user) {
    area.innerHTML = `
      <div class="user-chip" onclick="location.href='/profile'">
        <span class="chip-dot"></span>
        <span>Lv.${_user.level} ${_user.username}</span>
      </div>
      <button class="btn btn-ghost btn-sm" onclick="logout()">로그아웃</button>`;
  } else {
    area.innerHTML = `
      <a href="/login"  class="btn btn-ghost btn-sm">로그인</a>
      <a href="/register" class="btn btn-primary btn-sm">회원가입</a>`;
  }
}

async function logout() {
  await API.post('/api/auth/logout', {});
  _user = null;
  showToast('로그아웃 되었습니다.', 'info');
  setTimeout(() => location.href = '/', 800);
}

/* ─── Nav Active Link ─────────────────────────── */
function setActiveNav() {
  const path = location.pathname;
  document.querySelectorAll('.navbar-links a').forEach(a => {
    a.classList.toggle('active', a.getAttribute('href') === path);
  });
}

/* ─── Vote Helper ─────────────────────────────── */
async function castVote(billId, voteType, onSuccess) {
  if (!getUser()) { showToast('투표하려면 로그인이 필요합니다.', 'error'); setTimeout(() => location.href = '/login', 1200); return; }
  try {
    const data = await API.post('/api/votes/', { bill_id: billId, vote_type: voteType });
    if (data.error) { showToast(data.error, 'error'); return; }
    const msgs = { voted: '투표가 완료되었습니다! 🗳️', changed: '투표를 변경했습니다.', cancelled: '투표가 취소되었습니다.' };
    showToast(msgs[data.action] || '처리 완료', 'success');
    if (data.xp_gained) showXP(data.xp_gained);
    if (onSuccess) onSuccess(data);
  } catch { showToast('투표 처리 중 오류가 발생했습니다.', 'error'); }
}

/* ─── Format Helpers ──────────────────────────── */
function fmtDate(str) {
  if (!str) return '';
  const d = str.replace(/-/g, ''); // YYYYMMDD or YYYY-MM-DD
  if (d.length === 8) return `${d.slice(0,4)}.${d.slice(4,6)}.${d.slice(6,8)}`;
  return str;
}

function fmtNum(n) {
  return Number(n).toLocaleString('ko-KR');
}

/* ─── Navbar HTML builder ─────────────────────── */
function buildNavbar() {
  const nav = document.getElementById('navbar');
  if (!nav) return;
  nav.innerHTML = `
    <a href="/" class="navbar-brand">
      <div class="brand-icon">⚖️</div>
      <div class="brand-name">Policy<span>Vote</span></div>
    </a>
    <nav class="navbar-links">
      <a href="/">홈</a>
      <a href="/?view=hot">🔥 인기 법안</a>
    </nav>
    <div class="navbar-right" id="nav-user-area"></div>`;
  setActiveNav();
}

/* ─── Init on every page ──────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  buildNavbar();
  await loadUser();
  initChatbot();
});

/* ─── Chatbot ─────────────────────────────────── */
function initChatbot() {
  const fab = document.getElementById('chatbot-fab');
  const panel = document.getElementById('chatbot-panel');
  if (!fab || !panel) return;

  let chatHistory = [];
  let isOpen = false;

  fab.addEventListener('click', () => {
    isOpen = !isOpen;
    panel.classList.toggle('open', isOpen);
    fab.textContent = isOpen ? '✕' : '💬';
    if (isOpen && panel.querySelector('.cb-messages').children.length === 0) {
      appendBotMsg('안녕하세요! 저는 PolicyVote AI 어시스턴트입니다. 법안이나 정책에 대해 무엇이든 물어보세요! 🗳️');
    }
  });

  document.getElementById('cb-close-btn').addEventListener('click', () => {
    isOpen = false; panel.classList.remove('open'); fab.textContent = '💬';
  });

  const input = document.getElementById('cb-input');
  const sendBtn = document.getElementById('cb-send');

  async function sendMsg() {
    const msg = input.value.trim();
    if (!msg) return;
    input.value = '';
    appendUserMsg(msg);
    const typing = appendBotMsg('…', true);
    try {
      const data = await API.post('/api/ai/chat', { message: msg, history: chatHistory });
      typing.remove();
      const reply = data.reply || data.error || '오류가 발생했습니다.';
      appendBotMsg(reply);
      chatHistory.push({ role: 'user', content: msg });
      chatHistory.push({ role: 'assistant', content: reply });
      if (chatHistory.length > 20) chatHistory = chatHistory.slice(-20);
    } catch { typing.remove(); appendBotMsg('오류가 발생했습니다. 잠시 후 다시 시도해주세요.'); }
  }

  sendBtn.addEventListener('click', sendMsg);
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMsg(); } });

  function appendUserMsg(txt) {
    const el = document.createElement('div'); el.className = 'cb-msg user'; el.textContent = txt;
    document.querySelector('.cb-messages').appendChild(el);
    scrollChatBottom();
  }
  function appendBotMsg(txt, isTyping = false) {
    const el = document.createElement('div'); el.className = 'cb-msg bot' + (isTyping ? ' typing' : ''); el.textContent = txt;
    document.querySelector('.cb-messages').appendChild(el);
    scrollChatBottom();
    return el;
  }
  function scrollChatBottom() {
    const msgs = document.querySelector('.cb-messages');
    msgs.scrollTop = msgs.scrollHeight;
  }
}

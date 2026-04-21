/* ═══════════════════════════════════════════════════
   PolicyVote — 메인 페이지 (index.js)
   ═══════════════════════════════════════════════════ */

let state = {
  bills: [],
  total: 0,
  page: 1,
  size: 9,
  keyword: '',
  loading: false,
  statsLoaded: false,
};

/* ─── 메인 초기화 ──────────────────────────────── */
document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(location.search);
  state.keyword = params.get('q') || '';
  if (params.get('view') === 'hot') {
    await loadHotBills();
  } else {
    document.getElementById('search-input').value = state.keyword;
    await loadBills();
    await loadStats();
  }
  bindSearch();
  bindFilters();
});

/* ─── 법안 목록 로드 ───────────────────────────── */
async function loadBills() {
  if (state.loading) return;
  state.loading = true;
  showSkeleton();

  const url = `/api/policies/?q=${encodeURIComponent(state.keyword)}&page=${state.page}&size=${state.size}`;
  try {
    const data = await API.get(url);
    state.bills = data.bills || [];
    state.total = data.total || 0;
    renderBills(state.bills);
    renderPagination();
    updateResultCount(data.source);
  } catch (e) {
    document.getElementById('bills-grid').innerHTML = '<div class="empty-state"><div class="icon">⚠️</div><p>데이터를 불러오는 데 실패했습니다.</p></div>';
  } finally {
    state.loading = false;
  }
}

/* ─── 인기 법안 로드 ───────────────────────────── */
async function loadHotBills() {
  showSkeleton();
  document.getElementById('section-title').textContent = '🔥 인기 법안 Top 5';
  try {
    const data = await API.get('/api/policies/hot');
    state.bills = data.bills || [];
    renderBills(state.bills);
    document.getElementById('pagination').innerHTML = '';
  } catch {
    document.getElementById('bills-grid').innerHTML = '<div class="empty-state"><div class="icon">📭</div><p>인기 법안을 불러올 수 없습니다.</p></div>';
  }
}

/* ─── 통계 로드 ────────────────────────────────── */
async function loadStats() {
  if (state.statsLoaded) return;
  try {
    const data = await API.get('/api/policies/?page=1&size=1');
    const total = data.total || 0;
    animateNum('stat-bills', total);
    animateNum('stat-count', total);
    const hot = await API.get('/api/policies/hot');
    const totalVotes = (hot.bills || []).reduce((s, b) => s + (b.vote_stats?.total || 0), 0);
    animateNum('stat-votes', totalVotes);
  } catch(e) { console.warn('stats error', e); }
  state.statsLoaded = true;
}

/* ─── 빌 카드 렌더 ─────────────────────────────── */
function renderBills(bills) {
  const grid = document.getElementById('bills-grid');
  if (!bills.length) {
    grid.innerHTML = '<div class="empty-state"><div class="icon">🔍</div><p>검색 결과가 없습니다.</p></div>';
    return;
  }
  grid.innerHTML = bills.map((b, i) => buildCard(b, i)).join('');
  // 카드 클릭 이벤트
  grid.querySelectorAll('.policy-card[data-id]').forEach(card => {
    card.addEventListener('click', e => {
      if (e.target.closest('.vbtn')) return;
      location.href = `/policy?id=${card.dataset.id}`;
    });
  });
  // 투표 버튼
  grid.querySelectorAll('.vbtn').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();
      const billId = btn.dataset.bill;
      const vtype  = btn.dataset.type;
      await castVote(billId, vtype, (res) => updateCardVote(billId, res));
    });
  });
}

function buildCard(b, idx) {
  const s   = b.vote_stats || {};
  const agPct = s.agree_pct || 0;
  const dgPct = s.disagree_pct || 0;
  const statusCls = 's-' + (b.PROC_RESULT_CD || '진행중').replace(/\s/g,'_');
  const myVote = b.my_vote || '';

  return `
  <div class="card policy-card a-in d${(idx%3)+1}" data-id="${b.BILL_ID}" style="cursor:pointer">
    <div class="pc-head">
      <div class="pc-meta">
        <span class="cat-badge">📋 ${b.CATEGORY || '일반'}</span>
        <span class="status-badge ${statusCls}">${b.PROC_RESULT_CD || '진행중'}</span>
      </div>
      <div class="pc-title" title="${b.BILL_NAME}">${b.BILL_NAME}</div>
    </div>
    <div class="pc-body">
      <div class="pc-proposer">제안자: <strong>${b.PROPOSER || '-'}</strong></div>
      <div class="pc-date">📅 ${fmtDate(b.PROPOSE_DT)}</div>
    </div>
    <div class="pc-foot">
      <div class="vote-mini-bar">
        <div class="vmb-track"><div class="vmb-fill agree" style="width:${agPct}%"></div></div>
        <span class="vmb-count">찬성 ${agPct}% · ${fmtNum(s.total || 0)}표</span>
      </div>
      <div class="vote-btns">
        <button class="vbtn agree ${myVote==='agree'?'active':''}" data-bill="${b.BILL_ID}" data-type="agree">👍 찬성</button>
        <button class="vbtn disagree ${myVote==='disagree'?'active':''}" data-bill="${b.BILL_ID}" data-type="disagree">👎 반대</button>
        <button class="vbtn neutral ${myVote==='neutral'?'active':''}" data-bill="${b.BILL_ID}" data-type="neutral">😐 중립</button>
      </div>
    </div>
  </div>`;
}

/* ─── 카드 투표 업데이트 ────────────────────────── */
function updateCardVote(billId, res) {
  const card = document.querySelector(`.policy-card[data-id="${billId}"]`);
  if (!card) return;
  const s = res.stats;
  // 진행 바
  card.querySelector('.vmb-fill.agree').style.width = s.agree_pct + '%';
  card.querySelector('.vmb-count').textContent = `찬성 ${s.agree_pct}% · ${fmtNum(s.total)}표`;
  // 버튼 active
  card.querySelectorAll('.vbtn').forEach(btn => btn.classList.remove('active'));
  if (res.vote_type) {
    const activeBtn = card.querySelector(`.vbtn.${res.vote_type}`);
    if (activeBtn) activeBtn.classList.add('active');
  }
}

/* ─── 스켈레톤 ─────────────────────────────────── */
function showSkeleton() {
  const grid = document.getElementById('bills-grid');
  grid.innerHTML = Array(6).fill(`
    <div class="card" style="padding:1.4rem">
      <div class="skel skel-h tall mb1"></div>
      <div class="skel skel-h short mb1"></div>
      <div class="skel skel-h" style="height:12px;margin-top:.5rem"></div>
    </div>`).join('');
}

/* ─── 페이지네이션 ─────────────────────────────── */
function renderPagination() {
  const totalPages = Math.ceil(state.total / state.size);
  const pag = document.getElementById('pagination');
  if (totalPages <= 1) { pag.innerHTML = ''; return; }

  let html = `<button class="pg-btn" onclick="goPage(${state.page-1})" ${state.page===1?'disabled':''}>◀</button>`;
  const start = Math.max(1, state.page - 2);
  const end   = Math.min(totalPages, start + 4);
  for (let i = start; i <= end; i++) {
    html += `<button class="pg-btn ${i===state.page?'active':''}" onclick="goPage(${i})">${i}</button>`;
  }
  html += `<button class="pg-btn" onclick="goPage(${state.page+1})" ${state.page===totalPages?'disabled':''}>▶</button>`;
  pag.innerHTML = html;
}

function goPage(p) {
  if (p < 1) return;
  state.page = p;
  loadBills();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ─── 결과 카운트 ──────────────────────────────── */
function updateResultCount(source) {
  const el = document.getElementById('result-count');
  if (!el) return;
  const src = source === 'dummy' ? ' (더미 데이터)' : source === 'api' ? ' (국회 API)' : '';
  el.textContent = `총 ${fmtNum(state.total)}건${src}`;
}

/* ─── 검색 바인딩 ──────────────────────────────── */
function bindSearch() {
  const input = document.getElementById('search-input');
  const btn   = document.getElementById('search-btn');
  function doSearch() {
    state.keyword = input.value.trim();
    state.page = 1;
    history.replaceState({}, '', state.keyword ? `/?q=${encodeURIComponent(state.keyword)}` : '/');
    loadBills();
  }
  btn.addEventListener('click', doSearch);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });
}

/* ─── 필터 탭 ──────────────────────────────────── */
function bindFilters() {
  document.querySelectorAll('.ftab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ftab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      state.keyword = tab.dataset.filter || '';
      state.page = 1;
      document.getElementById('search-input').value = state.keyword;
      loadBills();
    });
  });
}

/* ─── 숫자 애니메이션 ──────────────────────────── */
function animateNum(id, target) {
  const el = document.getElementById(id);
  if (!el) return;
  let current = 0;
  const step = Math.max(1, Math.floor(target / 60));
  const timer = setInterval(() => {
    current = Math.min(current + step, target);
    el.textContent = fmtNum(current);
    if (current >= target) clearInterval(timer);
  }, 16);
}

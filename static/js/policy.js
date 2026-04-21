/* ═══════════════════════════════════════════════════
   PolicyVote — 법안 상세 페이지 (policy.js)
   ═══════════════════════════════════════════════════ */

let voteChart = null;
let currentBill = null;
let currentAiType = 'summary';

document.addEventListener('DOMContentLoaded', async () => {
  const params = new URLSearchParams(location.search);
  const billId = params.get('id');
  if (!billId) { showError('법안 ID가 없습니다.'); return; }
  await loadDetail(billId);
  bindAiTabs(billId);
  bindVoteActions(billId);
  bindComments(billId);
  loadComments(billId);
});

/* ─── 법안 상세 로드 ───────────────────────────── */
async function loadDetail(billId) {
  try {
    const bill = await API.get(`/api/policies/${billId}`);
    if (bill.error) { showError(bill.error); return; }
    currentBill = bill;
    renderHero(bill);
    renderContent(bill);
    renderVotePanel(bill);
    // 첫 AI 분석 자동 로드
    loadAiAnalysis(billId, 'summary');
  } catch { showError('법안 정보를 불러오는 데 실패했습니다.'); }
}

/* ─── Hero 렌더 ─────────────────────────────────── */
function renderHero(b) {
  const statusCls = 's-' + (b.PROC_RESULT_CD || '진행중');
  document.getElementById('detail-hero').innerHTML = `
    <div class="container">
      <div class="d-meta">
        <span class="cat-badge">📋 ${b.CATEGORY || '일반'}</span>
        <span class="status-badge ${statusCls}">${b.PROC_RESULT_CD || '진행중'}</span>
        <span style="font-size:.78rem;opacity:.7">제22대 국회 ${b.AGE || ''}대</span>
      </div>
      <div class="d-title">${b.BILL_NAME}</div>
      <div class="d-info">
        <span>👤 ${b.PROPOSER || '-'}</span>
        <span>📅 ${fmtDate(b.PROPOSE_DT)}</span>
        <span>🏛 ${b.COMMITTEE || '-'}</span>
      </div>
    </div>`;
  document.title = `${b.BILL_NAME} — PolicyVote`;
}

/* ─── 본문 렌더 ─────────────────────────────────── */
function renderContent(b) {
  const summary = b.SUMMARY || b.BILL_NAME;
  document.getElementById('bill-summary').textContent = summary || '법안 요약 정보가 없습니다.';
}

/* ─── AI 분석 탭 ────────────────────────────────── */
function bindAiTabs(billId) {
  document.querySelectorAll('.ai-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.ai-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
      currentAiType = tab.dataset.type;
      loadAiAnalysis(billId, currentAiType);
    });
  });
}

async function loadAiAnalysis(billId, type) {
  const result = document.getElementById('ai-result');
  result.textContent = '분석 중…';
  result.classList.add('loading');
  try {
    const data = await API.get(`/api/ai/analyze/${billId}?type=${type}`);
    result.textContent = data.result || data.error || '분석 결과가 없습니다.';
    if (data.dummy) {
      result.textContent += '\n\n※ AI API 키가 설정되지 않아 예시 응답을 표시합니다.';
    }
  } catch { result.textContent = '분석 중 오류가 발생했습니다.'; }
  finally { result.classList.remove('loading'); }
}

/* ─── 투표 패널 렌더 ────────────────────────────── */
function renderVotePanel(b) {
  const s = b.vote_stats || {};
  updateVoteNumbers(s);
  renderVoteChart(s);

  // 내 투표 표시
  if (b.my_vote) {
    document.querySelectorAll('.va-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.type === b.my_vote);
    });
  }
}

function updateVoteNumbers(s) {
  document.getElementById('vote-agree-num').textContent    = fmtNum(s.agree    || 0);
  document.getElementById('vote-disagree-num').textContent = fmtNum(s.disagree || 0);
  document.getElementById('vote-neutral-num').textContent  = fmtNum(s.neutral  || 0);
  document.getElementById('vote-agree-pct').textContent    = (s.agree_pct    || 0) + '%';
  document.getElementById('vote-disagree-pct').textContent = (s.disagree_pct || 0) + '%';
  document.getElementById('vote-neutral-pct').textContent  = (s.neutral_pct  || 0) + '%';
  document.getElementById('vote-total').textContent        = `총 ${fmtNum(s.total || 0)}표`;
}

function renderVoteChart(s) {
  const ctx = document.getElementById('vote-chart');
  if (!ctx) return;
  if (voteChart) voteChart.destroy();
  voteChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['찬성', '반대', '중립'],
      datasets: [{
        data: [s.agree || 0, s.disagree || 0, s.neutral || 0],
        backgroundColor: ['#06D6A0', '#EF476F', '#8EA7C0'],
        borderWidth: 0,
        hoverOffset: 6,
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      cutout: '68%',
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: ctx => ` ${ctx.label}: ${ctx.raw}표 (${ctx.parsed.toFixed(1)}%)`
          }
        }
      }
    }
  });
}

/* ─── 투표 액션 ─────────────────────────────────── */
function bindVoteActions(billId) {
  document.querySelectorAll('.va-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const vtype = btn.dataset.type;
      await castVote(billId, vtype, (res) => {
        updateVoteNumbers(res.stats);
        renderVoteChart(res.stats);
        document.querySelectorAll('.va-btn').forEach(b => b.classList.remove('active'));
        if (res.vote_type) {
          document.querySelector(`.va-btn[data-type="${res.vote_type}"]`)?.classList.add('active');
        }
      });
    });
  });
}

/* ─── 댓글 ─────────────────────────────────────── */
async function loadComments(billId) {
  const list = document.getElementById('comments-list');
  list.innerHTML = '<div class="text-muted" style="font-size:.85rem">댓글 불러오는 중…</div>';
  try {
    const data = await API.get(`/api/comments/${billId}`);
    const comments = data.comments || [];
    if (!comments.length) {
      list.innerHTML = '<div class="text-muted" style="font-size:.85rem">첫 번째 댓글을 남겨보세요! 💬</div>';
      return;
    }
    list.innerHTML = comments.map(c => buildCommentHTML(c)).join('');
    // 삭제 버튼
    list.querySelectorAll('.comment-del').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('댓글을 삭제할까요?')) return;
        const cid = btn.dataset.id;
        const res = await API.post(`/api/comments/${cid}`, {});
        // DELETE는 별도 처리
        await fetch(`/api/comments/${cid}`, { method: 'DELETE', credentials: 'include' });
        btn.closest('.comment-item').remove();
        showToast('댓글이 삭제되었습니다.', 'info');
      });
    });
  } catch { list.innerHTML = '<div class="text-muted">댓글을 불러올 수 없습니다.</div>'; }
}

function buildCommentHTML(c) {
  const user = getUser();
  const canDel = user && user.username === c.username;
  return `<div class="comment-item a-in">
    <div class="flex-center justify-between">
      <span class="comment-author">👤 ${c.username}</span>
      <div class="flex-center gap1">
        <span class="comment-time">${c.created_at}</span>
        ${canDel ? `<button class="comment-del" data-id="${c.id}" style="background:none;border:none;color:var(--ba-red);cursor:pointer;font-size:.75rem">삭제</button>` : ''}
      </div>
    </div>
    <div class="comment-text">${c.content}</div>
  </div>`;
}

function bindComments(billId) {
  const input = document.getElementById('comment-input');
  const btn   = document.getElementById('comment-submit');
  if (!btn) return;
  btn.addEventListener('click', async () => {
    const content = input.value.trim();
    if (!content) return;
    const user = getUser();
    if (!user) { showToast('댓글을 작성하려면 로그인이 필요합니다.', 'error'); location.href='/login'; return; }
    btn.disabled = true; btn.textContent = '등록 중…';
    try {
      const data = await API.post(`/api/comments/${billId}`, { content });
      if (data.error) { showToast(data.error, 'error'); return; }
      const list = document.getElementById('comments-list');
      const placeholder = list.querySelector('.text-muted');
      if (placeholder) placeholder.remove();
      list.insertAdjacentHTML('afterbegin', buildCommentHTML(data.comment));
      input.value = '';
      showToast('댓글이 등록되었습니다! 💬', 'success');
      if (data.xp_gained) showXP(data.xp_gained);
    } catch { showToast('댓글 등록 중 오류가 발생했습니다.', 'error'); }
    finally { btn.disabled = false; btn.textContent = '등록'; }
  });
  input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); btn.click(); } });
}

function prependComment(c) {
  const list = document.getElementById('comments-list');
  const dummy = list.querySelector('.text-muted');
  if (dummy) dummy.remove();
  const el = document.createElement('div');
  el.className = 'comment-item a-in';
  el.innerHTML = `
    <div class="flex-center justify-between">
      <span class="comment-author">👤 ${c.username}</span>
      <span class="comment-time">${c.created_at}</span>
    </div>
    <div class="comment-text">${c.content}</div>`;
  list.prepend(el);
}

/* ─── 에러 표시 ─────────────────────────────────── */
function showError(msg) {
  document.getElementById('detail-hero').innerHTML = `
    <div class="container"><div class="d-title">⚠️ ${msg}</div>
    <div class="d-info"><span><a href="/" style="color:#fff;text-decoration:underline">← 홈으로</a></span></div></div>`;
  document.getElementById('detail-layout').innerHTML = '';
}

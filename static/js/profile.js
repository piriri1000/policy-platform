/* ═══════════════════════════════════════════════════
   PolicyVote — 프로필 페이지 (profile.js)
   ═══════════════════════════════════════════════════ */

let tendencyChart = null;
let catChart = null;

document.addEventListener('DOMContentLoaded', async () => {
  const user = await loadUser();
  if (!user) { location.href = '/login'; return; }
  renderProfileHero(user);
  await loadVoteData();
  await loadRecommendations();
});

/* ─── 프로필 히어로 ─────────────────────────────── */
function renderProfileHero(u) {
  const avatarEmojis = ['🧑', '👩', '🧔', '👱', '🧕', '👨‍💼', '👩‍💼'];
  const emoji = avatarEmojis[u.id % avatarEmojis.length];
  const pct = u.progress;

  document.getElementById('profile-hero').innerHTML = `
    <div class="p-avatar">${emoji}</div>
    <div class="p-username">${u.username}</div>
    <div class="p-level-name">Lv.${u.level} · ${u.level_name}</div>
    <div class="xp-bar-track">
      <div class="xp-bar-fill" style="width:0%" id="xp-bar"></div>
    </div>
    <div class="xp-text">XP ${fmtNum(u.xp)} / ${fmtNum(u.next_xp)} (다음 레벨까지 ${fmtNum(u.next_xp - u.xp)} 남음)</div>`;

  // XP 바 애니메이션
  setTimeout(() => {
    document.getElementById('xp-bar').style.width = pct + '%';
  }, 300);

  // 정보 카드
  document.getElementById('profile-info').innerHTML = `
    <div class="stat-card">
      <div class="sc-icon blue">📅</div>
      <div><div class="sc-num" style="font-size:1rem">${u.created_at}</div><div class="sc-lbl">가입일</div></div>
    </div>
    <div class="stat-card">
      <div class="sc-icon yellow">⚡</div>
      <div><div class="sc-num">${fmtNum(u.xp)}</div><div class="sc-lbl">총 경험치</div></div>
    </div>
    <div class="stat-card">
      <div class="sc-icon green">🏆</div>
      <div><div class="sc-num">Lv.${u.level}</div><div class="sc-lbl">${u.level_name}</div></div>
    </div>`;
}

/* ─── 투표 데이터 & 성향 분석 ────────────────────── */
async function loadVoteData() {
  try {
    const data = await API.get('/api/votes/my');
    renderTendencyCharts(data);
    renderVoteHistory(data.votes || []);
    document.getElementById('total-votes').textContent = data.total || 0;
  } catch { showToast('투표 데이터를 불러올 수 없습니다.', 'error'); }
}

function renderTendencyCharts(data) {
  const pct = data.tendency_pct || {};
  const catData = data.category_tendency || {};

  // 성향 도넛 차트
  const ctx1 = document.getElementById('tendency-chart');
  if (ctx1) {
    if (tendencyChart) tendencyChart.destroy();
    tendencyChart = new Chart(ctx1, {
      type: 'doughnut',
      data: {
        labels: ['찬성', '반대', '중립'],
        datasets: [{
          data: [data.tendency?.agree || 0, data.tendency?.disagree || 0, data.tendency?.neutral || 0],
          backgroundColor: ['#06D6A0', '#EF476F', '#8EA7C0'],
          borderWidth: 0, hoverOffset: 6,
        }]
      },
      options: {
        responsive: true, maintainAspectRatio: false, cutout: '65%',
        plugins: {
          legend: { position: 'bottom', labels: { font: { size: 12 }, padding: 12 } },
          tooltip: { callbacks: { label: c => ` ${c.label}: ${c.raw}표 (${pct[c.label === '찬성' ? 'agree' : c.label === '반대' ? 'disagree' : 'neutral'] || 0}%)` } }
        }
      }
    });
  }

  // 카테고리별 바 차트
  const ctx2 = document.getElementById('category-chart');
  if (ctx2 && Object.keys(catData).length) {
    const cats = Object.keys(catData);
    if (catChart) catChart.destroy();
    catChart = new Chart(ctx2, {
      type: 'bar',
      data: {
        labels: cats,
        datasets: [
          { label: '찬성', data: cats.map(c => catData[c].agree || 0),    backgroundColor: 'rgba(6,214,160,.75)', borderRadius: 6 },
          { label: '반대', data: cats.map(c => catData[c].disagree || 0), backgroundColor: 'rgba(239,71,111,.75)', borderRadius: 6 },
          { label: '중립', data: cats.map(c => catData[c].neutral || 0),  backgroundColor: 'rgba(142,167,192,.75)', borderRadius: 6 },
        ]
      },
      options: {
        responsive: true, maintainAspectRatio: false,
        plugins: { legend: { position: 'bottom' } },
        scales: {
          x: { stacked: true, grid: { display: false } },
          y: { stacked: true, ticks: { stepSize: 1 }, grid: { color: 'rgba(0,0,0,.05)' } }
        }
      }
    });
  } else if (ctx2) {
    ctx2.parentElement.innerHTML = '<div class="empty-state" style="padding:2rem"><div class="icon">🗳️</div><p>아직 투표 기록이 없습니다.</p></div>';
  }

  // 성향 텍스트 분석
  renderTendencyText(pct, data.tendency);
}

function renderTendencyText(pct, tendency) {
  const el = document.getElementById('tendency-text');
  if (!el) return;
  const agree = pct.agree || 0;
  const disagree = pct.disagree || 0;
  let label, desc, color;
  if (agree >= 60)       { label = '진보적 성향'; desc = '새로운 제도와 변화에 열린 태도를 가지고 있습니다.'; color = '#06D6A0'; }
  else if (disagree >= 60) { label = '보수적 성향'; desc = '기존 제도의 안정성을 중시하는 경향이 있습니다.'; color = '#EF476F'; }
  else if (agree >= 40 && disagree >= 40) { label = '균형 잡힌 성향'; desc = '찬반을 두루 검토하는 합리적인 판단력을 보입니다.'; color = '#2E86DE'; }
  else { label = '중립적 성향'; desc = '아직 투표 데이터가 충분하지 않습니다. 더 많이 참여해보세요!'; color = '#8EA7C0'; }

  el.innerHTML = `
    <div style="font-size:1.3rem;font-weight:900;color:${color};margin-bottom:.4rem">${label}</div>
    <div style="font-size:.9rem;color:var(--text-muted)">${desc}</div>
    <div style="margin-top:1rem;display:flex;gap:1rem;font-size:.85rem">
      <span style="color:#06D6A0;font-weight:700">찬성 ${agree}%</span>
      <span style="color:#EF476F;font-weight:700">반대 ${disagree}%</span>
      <span style="color:#8EA7C0;font-weight:700">중립 ${pct.neutral || 0}%</span>
    </div>`;
}

/* ─── 투표 히스토리 ─────────────────────────────── */
function renderVoteHistory(votes) {
  const el = document.getElementById('vote-history');
  if (!el) return;
  if (!votes.length) { el.innerHTML = '<div class="empty-state" style="padding:1.5rem"><div class="icon">📭</div><p>투표 기록이 없습니다.</p></div>'; return; }
  const icons  = { agree: '👍', disagree: '👎', neutral: '😐' };
  const labels = { agree: '찬성', disagree: '반대', neutral: '중립' };
  const colors = { agree: 'var(--ba-green)', disagree: 'var(--ba-red)', neutral: 'var(--ba-gray)' };
  el.innerHTML = votes.slice(0, 10).map(v => `
    <div class="comment-item" onclick="location.href='/policy?id=${v.bill_id}'" style="cursor:pointer">
      <div class="flex-center justify-between">
        <span class="comment-author" style="font-size:.83rem">${v.bill_name || v.bill_id}</span>
        <span style="font-size:.78rem;font-weight:700;color:${colors[v.vote_type]}">${icons[v.vote_type]} ${labels[v.vote_type]}</span>
      </div>
      <div class="comment-time">${v.created_at}</div>
    </div>`).join('');
}

/* ─── 추천 법안 ─────────────────────────────────── */
async function loadRecommendations() {
  const el = document.getElementById('recommendations');
  if (!el) return;
  try {
    const data = await API.get('/api/ai/recommend');
    const bills = data.recommendations || [];
    if (!bills.length) { el.innerHTML = '<div class="empty-state" style="padding:1.5rem"><p>추천 법안이 없습니다.</p></div>'; return; }
    el.innerHTML = bills.map(b => `
      <div class="comment-item" style="cursor:pointer" onclick="location.href='/policy?id=${b.BILL_ID}'">
        <div class="comment-author">${b.BILL_NAME}</div>
        <div class="comment-time">📋 ${b.CATEGORY || '일반'} · ${fmtDate(b.PROPOSE_DT)}</div>
      </div>`).join('');
  } catch { el.innerHTML = '<div class="empty-state" style="padding:1rem"><p>추천을 불러올 수 없습니다.</p></div>'; }
}

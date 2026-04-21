import React, { useState, useEffect } from 'react'
import { authAPI } from '../api'
import { useAuth } from '../App'
import { CategoryBarChart, TendencyRadarChart } from '../components/ChartComponent'

const LEVEL_TITLES = {
  1: '입문 시민', 2: '참여 시민', 3: '관심 시민',
  4: '활동 시민', 5: '열성 시민', 6: '전문 시민',
  7: '정책 탐험가', 8: '정책 전문가', 9: '정책 마스터', 10: '민주주의 수호자',
}

function StatCard({ icon, label, value, color = '#4f9cf9' }) {
  return (
    <div className="card" style={{ textAlign: 'center', padding: '1.2rem' }}>
      <div style={{ fontSize: '1.8rem', marginBottom: '0.4rem' }}>{icon}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, color }}>{value}</div>
      <div style={{ fontSize: '0.75rem', color: '#94a3b8', marginTop: '0.2rem' }}>{label}</div>
    </div>
  )
}

export default function ProfilePage() {
  const { user, updateUser } = useAuth()
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await authAPI.profile()
        setProfile(res.data)
        updateUser(res.data.user)
      } catch {}
      finally { setLoading(false) }
    }
    fetch()
  }, [])

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="spinner" />
    </div>
  )

  const u = profile?.user || user
  const categoryAnalysis = profile?.category_analysis || {}
  const hasAnalysis = Object.keys(categoryAnalysis).length > 0
  const xpProgress = u.xp % 100
  const levelTitle = LEVEL_TITLES[Math.min(u.level, 10)] || '레전드'

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '2rem 1.5rem' }}>

      {/* 프로필 헤더 */}
      <div className="card" style={{ marginBottom: '1.5rem', padding: '2rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', flexWrap: 'wrap' }}>
          {/* 아바타 */}
          <div style={{
            width: '80px', height: '80px', borderRadius: '50%',
            background: 'linear-gradient(135deg, #4f9cf9, #a78bfa)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '2rem', flexShrink: 0,
          }}>
            🧑‍💼
          </div>

          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', flexWrap: 'wrap', marginBottom: '0.4rem' }}>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 900, color: '#e2e8f0' }}>{u.username}</h2>
              <span style={{
                background: 'linear-gradient(135deg, #4f9cf9, #a78bfa)',
                color: 'white', padding: '0.2rem 0.7rem',
                borderRadius: '20px', fontSize: '0.75rem', fontWeight: 700,
              }}>
                Lv.{u.level}
              </span>
              <span style={{ fontSize: '0.8rem', color: '#a78bfa' }}>{levelTitle}</span>
            </div>
            <div style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '0.8rem' }}>
              {u.email}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem' }}>
              <div className="xp-bar-container" style={{ width: '180px' }}>
                <div className="xp-bar-fill" style={{ width: `${xpProgress}%` }} />
              </div>
              <span style={{ fontSize: '0.8rem', color: '#4f9cf9', fontWeight: 600 }}>
                {u.xp} XP · 다음 레벨까지 {100 - xpProgress} XP
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 통계 카드 */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
        gap: '1rem', marginBottom: '1.5rem',
      }}>
        <StatCard icon="🗳️" label="총 투표 수" value={profile?.vote_count || 0} color="#4f9cf9" />
        <StatCard icon="⭐" label="총 XP" value={u.xp} color="#fbbf24" />
        <StatCard icon="🏆" label="현재 레벨" value={u.level} color="#a78bfa" />
        <StatCard icon="📊" label="참여 카테고리" value={Object.keys(categoryAnalysis).length} color="#34d399" />
      </div>

      {/* 성향 분석 */}
      {hasAnalysis ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1.5rem' }}>
          <div className="card">
            <div className="section-title">📊 카테고리별 투표 성향</div>
            <CategoryBarChart categoryData={categoryAnalysis} />
          </div>

          {Object.keys(categoryAnalysis).length >= 3 && (
            <div className="card">
              <div className="section-title">🎯 찬성 비율 레이더</div>
              <TendencyRadarChart categoryData={categoryAnalysis} />
            </div>
          )}
        </div>
      ) : (
        <div className="card" style={{ textAlign: 'center', padding: '3rem', color: '#475569' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🗳️</div>
          <p>아직 투표 기록이 없습니다.</p>
          <p style={{ fontSize: '0.85rem', marginTop: '0.5rem' }}>
            정책에 투표하면 성향 분석 그래프가 생성됩니다!
          </p>
        </div>
      )}

      {/* 게임 보상 가이드 */}
      <div className="card" style={{ marginTop: '1.5rem' }}>
        <div className="section-title">🎮 XP 획득 방법</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))', gap: '0.8rem' }}>
          {[
            { action: '투표하기', xp: '+10 XP', icon: '🗳️' },
            { action: '회원가입', xp: '+0 XP', icon: '👋' },
            { action: '매일 접속', xp: '준비중', icon: '📅' },
            { action: '댓글 작성', xp: '준비중', icon: '💬' },
          ].map(({ action, xp, icon }) => (
            <div key={action} style={{
              background: 'rgba(79,156,249,0.05)',
              border: '1px solid rgba(99,140,255,0.15)',
              borderRadius: '10px', padding: '0.8rem',
              textAlign: 'center',
            }}>
              <div style={{ fontSize: '1.5rem', marginBottom: '0.3rem' }}>{icon}</div>
              <div style={{ fontSize: '0.8rem', color: '#cbd5e1', fontWeight: 600 }}>{action}</div>
              <div style={{ fontSize: '0.75rem', color: '#4f9cf9', marginTop: '0.2rem' }}>{xp}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

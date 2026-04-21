import React from 'react'
import { useNavigate } from 'react-router-dom'

function VoteBar({ votes }) {
  const total = (votes?.agree || 0) + (votes?.disagree || 0) + (votes?.neutral || 0)
  if (total === 0) return <div style={{ color: '#475569', fontSize: '0.75rem' }}>아직 투표 없음</div>

  const agreePct = Math.round((votes.agree / total) * 100)
  const disagreePct = Math.round((votes.disagree / total) * 100)
  const neutralPct = 100 - agreePct - disagreePct

  return (
    <div>
      <div style={{ display: 'flex', borderRadius: '4px', overflow: 'hidden', height: '6px', marginBottom: '0.4rem' }}>
        <div style={{ width: `${agreePct}%`, background: '#34d399', transition: 'width 0.5s' }} />
        <div style={{ width: `${neutralPct}%`, background: '#6b7280', transition: 'width 0.5s' }} />
        <div style={{ width: `${disagreePct}%`, background: '#f87171', transition: 'width 0.5s' }} />
      </div>
      <div style={{ display: 'flex', gap: '0.8rem', fontSize: '0.72rem', color: '#94a3b8' }}>
        <span style={{ color: '#34d399' }}>👍 {votes.agree}</span>
        <span>중립 {votes.neutral}</span>
        <span style={{ color: '#f87171' }}>👎 {votes.disagree}</span>
        <span style={{ marginLeft: 'auto' }}>총 {total}표</span>
      </div>
    </div>
  )
}

export default function PolicyCard({ policy }) {
  const navigate = useNavigate()

  const badgeClass = `badge badge-${policy.category}` + (
    ['복지','환경','의료','주거','교육','노동'].includes(policy.category) ? '' : ' badge-default'
  )

  return (
    <div
      className="card fade-in"
      style={{ cursor: 'pointer' }}
      onClick={() => navigate(`/policy/${policy.id}`)}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.8rem' }}>
        <span className={badgeClass}>{policy.category}</span>
        {policy.user_vote && (
          <span style={{
            fontSize: '0.7rem', padding: '0.2rem 0.5rem',
            borderRadius: '4px',
            background: policy.user_vote === 'agree' ? 'rgba(52,211,153,0.15)' :
              policy.user_vote === 'disagree' ? 'rgba(248,113,113,0.15)' : 'rgba(148,163,184,0.15)',
            color: policy.user_vote === 'agree' ? '#34d399' :
              policy.user_vote === 'disagree' ? '#f87171' : '#94a3b8',
          }}>
            {policy.user_vote === 'agree' ? '✅ 찬성' : policy.user_vote === 'disagree' ? '❌ 반대' : '➖ 중립'}
          </span>
        )}
      </div>

      <h3 style={{
        fontSize: '1.05rem', fontWeight: 700,
        color: '#e2e8f0', marginBottom: '0.6rem', lineHeight: 1.4,
      }}>
        {policy.title}
      </h3>

      <p style={{ fontSize: '0.85rem', color: '#94a3b8', lineHeight: 1.6, marginBottom: '1rem' }}>
        {policy.summary}
      </p>

      {policy.tags && policy.tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginBottom: '1rem' }}>
          {policy.tags.slice(0, 3).map((tag, i) => (
            <span key={i} className="tag">#{tag}</span>
          ))}
        </div>
      )}

      <VoteBar votes={policy.votes} />
    </div>
  )
}

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { votesAPI } from '../api'
import { useAuth } from '../App'
import { VoteDonutChart } from './ChartComponent'

export default function VoteSection({ policy, onVoteUpdate }) {
  const { user, updateUser } = useAuth()
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const [xpMessage, setXpMessage] = useState('')

  const handleVote = async (voteType) => {
    if (!user) { navigate('/login'); return }

    setLoading(true)
    try {
      const res = await votesAPI.cast({ policy_id: policy.id, vote_type: voteType })
      const { votes, xp_gained, user: updatedUser } = res.data

      if (xp_gained > 0) {
        setXpMessage(`+${xp_gained} XP 획득! ✨`)
        setTimeout(() => setXpMessage(''), 2500)
      }

      updateUser(updatedUser)
      if (onVoteUpdate) onVoteUpdate(votes, voteType)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const votes = policy.votes || { agree: 0, disagree: 0, neutral: 0 }
  const userVote = policy.user_vote

  return (
    <div className="card" style={{ marginTop: '1.5rem' }}>
      <div className="section-title">📊 투표 현황</div>

      {/* XP 알림 */}
      {xpMessage && (
        <div style={{
          background: 'linear-gradient(135deg, rgba(79,156,249,0.2), rgba(167,139,250,0.2))',
          border: '1px solid rgba(79,156,249,0.3)',
          borderRadius: '8px', padding: '0.6rem 1rem',
          marginBottom: '1rem', textAlign: 'center',
          color: '#93c5fd', fontWeight: 700, fontSize: '0.9rem',
          animation: 'fadeInUp 0.3s ease',
        }}>
          🎮 {xpMessage}
        </div>
      )}

      {/* 차트 */}
      <div style={{ marginBottom: '1.5rem' }}>
        <VoteDonutChart votes={votes} />
      </div>

      {/* 투표 버튼 */}
      <div className="section-title">🗳️ 의견 표현</div>
      {!user && (
        <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginBottom: '1rem' }}>
          투표하려면 <span
            onClick={() => navigate('/login')}
            style={{ color: '#4f9cf9', cursor: 'pointer', textDecoration: 'underline' }}>
            로그인
          </span>이 필요합니다.
        </p>
      )}

      <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
        <button
          className={`vote-btn ${userVote === 'agree' ? 'active-agree' : ''}`}
          onClick={() => handleVote('agree')}
          disabled={loading}>
          👍
          <span>찬성</span>
          <span style={{ fontSize: '0.75rem', color: '#34d399' }}>{votes.agree}</span>
        </button>

        <button
          className={`vote-btn ${userVote === 'neutral' ? 'active-neutral' : ''}`}
          onClick={() => handleVote('neutral')}
          disabled={loading}>
          ➖
          <span>중립</span>
          <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{votes.neutral}</span>
        </button>

        <button
          className={`vote-btn ${userVote === 'disagree' ? 'active-disagree' : ''}`}
          onClick={() => handleVote('disagree')}
          disabled={loading}>
          👎
          <span>반대</span>
          <span style={{ fontSize: '0.75rem', color: '#f87171' }}>{votes.disagree}</span>
        </button>
      </div>

      {userVote && (
        <p style={{ textAlign: 'center', marginTop: '0.8rem', fontSize: '0.8rem', color: '#94a3b8' }}>
          현재 선택: {userVote === 'agree' ? '✅ 찬성' : userVote === 'disagree' ? '❌ 반대' : '➖ 중립'}
          &nbsp;· 다시 클릭하면 변경됩니다
        </p>
      )}
    </div>
  )
}

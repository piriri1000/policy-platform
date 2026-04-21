import React, { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { policiesAPI } from '../api'
import VoteSection from '../components/VoteSection'
import AISection from '../components/AISection'
import ChatBot from '../components/ChatBot'

export default function PolicyDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [policy, setPolicy] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await policiesAPI.getOne(id)
        setPolicy(res.data.policy)
      } catch {
        navigate('/')
      } finally {
        setLoading(false)
      }
    }
    fetch()
  }, [id])

  const handleVoteUpdate = (newVotes, voteType) => {
    setPolicy(prev => ({
      ...prev,
      votes: newVotes,
      user_vote: voteType,
    }))
  }

  if (loading) return (
    <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
      <div className="spinner" />
    </div>
  )

  if (!policy) return null

  const badgeClass = `badge badge-${policy.category}`

  return (
    <div style={{ maxWidth: '860px', margin: '0 auto', padding: '2rem 1.5rem' }}>
      {/* 뒤로가기 */}
      <button
        onClick={() => navigate(-1)}
        className="btn btn-outline"
        style={{ marginBottom: '1.5rem', fontSize: '0.85rem' }}>
        ← 목록으로
      </button>

      {/* 정책 헤더 */}
      <div className="card" style={{ marginBottom: '1.5rem' }}>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span className={badgeClass}>{policy.category}</span>
          {policy.tags?.map((tag, i) => (
            <span key={i} className="tag">#{tag}</span>
          ))}
        </div>

        <h1 style={{
          fontSize: 'clamp(1.3rem, 3vw, 1.8rem)',
          fontWeight: 900, color: '#e2e8f0', lineHeight: 1.3,
          marginBottom: '1rem',
        }}>
          {policy.title}
        </h1>

        <p style={{
          background: 'rgba(79,156,249,0.06)',
          border: '1px solid rgba(79,156,249,0.15)',
          borderRadius: '10px', padding: '1rem',
          color: '#93c5fd', fontSize: '0.95rem', lineHeight: 1.7,
          marginBottom: '1.5rem',
        }}>
          {policy.summary}
        </p>

        <div className="section-title">📄 상세 내용</div>
        <div style={{
          color: '#cbd5e1', lineHeight: 1.9, fontSize: '0.95rem',
          whiteSpace: 'pre-wrap',
        }}>
          {policy.content}
        </div>

        <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#475569' }}>
          등록일: {new Date(policy.created_at).toLocaleDateString('ko-KR')}
        </div>
      </div>

      {/* 투표 섹션 */}
      <VoteSection policy={policy} onVoteUpdate={handleVoteUpdate} />

      {/* AI 분석 섹션 */}
      <AISection policyId={policy.id} />

      {/* 챗봇 */}
      <ChatBot policyId={policy.id} />
    </div>
  )
}

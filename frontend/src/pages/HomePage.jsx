import React, { useState, useEffect } from 'react'
import { policiesAPI, aiAPI } from '../api'
import PolicyCard from '../components/PolicyCard'
import { useAuth } from '../App'

const CATEGORY_ICONS = {
  '전체': '🗂️', '복지': '🤝', '환경': '🌱', '의료': '🏥',
  '주거': '🏠', '교육': '📚', '노동': '⚒️',
}

export default function HomePage() {
  const { user } = useAuth()
  const [policies, setPolicies] = useState([])
  const [categories, setCategories] = useState(['전체'])
  const [selectedCategory, setSelectedCategory] = useState('전체')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [recommendations, setRecommendations] = useState(null)

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const res = await policiesAPI.getCategories()
        setCategories(['전체', ...res.data.categories])
      } catch {}
    }
    fetchCategories()
  }, [])

  useEffect(() => {
    fetchPolicies()
  }, [selectedCategory, search])

  useEffect(() => {
    if (user) fetchRecommendations()
  }, [user])

  const fetchPolicies = async () => {
    setLoading(true)
    try {
      const params = {}
      if (selectedCategory !== '전체') params.category = selectedCategory
      if (search) params.search = search
      const res = await policiesAPI.getAll(params)
      setPolicies(res.data.policies)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }

  const fetchRecommendations = async () => {
    try {
      const res = await aiAPI.recommend()
      setRecommendations(res.data)
    } catch {}
  }

  return (
    <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '2rem 1.5rem' }}>

      {/* Hero */}
      <div style={{
        textAlign: 'center', padding: '3rem 1rem 2.5rem',
        background: 'linear-gradient(135deg, rgba(79,156,249,0.08), rgba(167,139,250,0.08))',
        borderRadius: '24px', border: '1px solid rgba(99,140,255,0.15)',
        marginBottom: '2.5rem',
      }}>
        <div style={{ fontSize: '3rem', marginBottom: '0.5rem' }}>⚖️</div>
        <h1 style={{
          fontSize: 'clamp(1.6rem, 4vw, 2.4rem)', fontWeight: 900,
          background: 'linear-gradient(135deg, #4f9cf9, #a78bfa, #f472b6)',
          WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
          marginBottom: '0.8rem',
        }}>
          AI 기반 참여형 정책 플랫폼
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '1rem', maxWidth: '500px', margin: '0 auto' }}>
          정책을 쉽게 이해하고, 투표로 목소리를 내세요.<br />
          AI가 분석하고, 커뮤니티가 함께 만들어갑니다.
        </p>
        {user && (
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: '1rem',
            marginTop: '1.5rem',
            background: 'rgba(15,23,42,0.5)', borderRadius: '12px',
            padding: '0.8rem 1.5rem', border: '1px solid rgba(99,140,255,0.2)',
          }}>
            <div>
              <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginBottom: '0.2rem' }}>
                Lv.{user.level} · {user.username}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="xp-bar-container" style={{ width: '120px' }}>
                  <div className="xp-bar-fill" style={{ width: `${(user.xp % 100)}%` }} />
                </div>
                <span style={{ fontSize: '0.75rem', color: '#4f9cf9' }}>{user.xp} XP</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* AI 추천 (로그인 + 투표 있을 때) */}
      {recommendations && recommendations.recommendations.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <div className="section-title">✨ AI 맞춤 추천</div>
          <p style={{ fontSize: '0.8rem', color: '#94a3b8', marginBottom: '1rem' }}>
            {recommendations.reason}
          </p>
          <div className="policy-grid">
            {recommendations.recommendations.map(p => (
              <PolicyCard key={p.id} policy={p} />
            ))}
          </div>
          <hr style={{ border: 'none', borderTop: '1px solid rgba(99,140,255,0.1)', margin: '2rem 0' }} />
        </div>
      )}

      {/* 검색 */}
      <div style={{ marginBottom: '1.5rem' }}>
        <input
          className="input"
          placeholder="🔍 정책 검색..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: '400px' }}
        />
      </div>

      {/* 카테고리 필터 */}
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1.5rem' }}>
        {categories.map(cat => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            style={{
              padding: '0.4rem 1rem',
              borderRadius: '20px',
              border: '1px solid',
              cursor: 'pointer',
              fontSize: '0.85rem',
              fontFamily: 'inherit',
              fontWeight: selectedCategory === cat ? 700 : 400,
              transition: 'all 0.2s',
              borderColor: selectedCategory === cat ? '#4f9cf9' : 'rgba(99,140,255,0.2)',
              background: selectedCategory === cat ? 'rgba(79,156,249,0.15)' : 'transparent',
              color: selectedCategory === cat ? '#4f9cf9' : '#94a3b8',
            }}>
            {CATEGORY_ICONS[cat] || '📌'} {cat}
          </button>
        ))}
      </div>

      {/* 정책 목록 */}
      {loading ? (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '4rem' }}>
          <div className="spinner" />
        </div>
      ) : policies.length === 0 ? (
        <div style={{ textAlign: 'center', color: '#475569', padding: '4rem' }}>
          <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>🔍</div>
          <p>검색 결과가 없습니다.</p>
        </div>
      ) : (
        <>
          <div style={{ marginBottom: '1rem', color: '#94a3b8', fontSize: '0.85rem' }}>
            총 {policies.length}개 정책
          </div>
          <div className="policy-grid">
            {policies.map(p => <PolicyCard key={p.id} policy={p} />)}
          </div>
        </>
      )}
    </div>
  )
}

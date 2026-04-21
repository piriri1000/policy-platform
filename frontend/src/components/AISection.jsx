import React, { useState } from 'react'
import { aiAPI } from '../api'

const AI_BUTTONS = [
  { type: 'summary', label: '📝 3줄 요약', desc: '핵심만 빠르게' },
  { type: 'easy', label: '🎮 쉬운 설명', desc: '누구나 이해하게' },
  { type: 'pros_cons', label: '⚖️ 찬반 논리', desc: '양쪽 시각 분석' },
]

export default function AISection({ policyId }) {
  const [results, setResults] = useState({})
  const [loading, setLoading] = useState({})

  const fetchAnalysis = async (type) => {
    if (results[type]) return  // 이미 있으면 스킵
    setLoading(prev => ({ ...prev, [type]: true }))
    try {
      const res = await aiAPI.analyze(policyId, type)
      setResults(prev => ({ ...prev, [type]: res.data.analysis }))
    } catch (err) {
      setResults(prev => ({ ...prev, [type]: '분석 중 오류가 발생했습니다.' }))
    } finally {
      setLoading(prev => ({ ...prev, [type]: false }))
    }
  }

  return (
    <div className="card" style={{ marginTop: '1.5rem' }}>
      <div className="section-title">🤖 AI 분석</div>

      <div style={{ display: 'flex', gap: '0.8rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {AI_BUTTONS.map(({ type, label, desc }) => (
          <button
            key={type}
            className="btn btn-primary"
            onClick={() => fetchAnalysis(type)}
            disabled={loading[type]}
            style={{ flex: '1', minWidth: '130px', flexDirection: 'column', gap: '0.15rem', padding: '0.7rem' }}>
            <span>{loading[type] ? '분석 중...' : label}</span>
            <span style={{ fontSize: '0.7rem', opacity: 0.75 }}>{desc}</span>
          </button>
        ))}
      </div>

      {AI_BUTTONS.map(({ type, label }) =>
        results[type] && (
          <div key={type} className="ai-card" style={{ marginBottom: '0.8rem' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4f9cf9', marginBottom: '0.6rem' }}>
              {label}
            </div>
            <div className="ai-response">{results[type]}</div>
          </div>
        )
      )}
    </div>
  )
}

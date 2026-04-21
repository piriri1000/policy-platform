import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { authAPI } from '../api'
import { useAuth } from '../App'

export default function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [form, setForm] = useState({ username: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await authAPI.login(form)
      login(res.data.user, res.data.access_token)
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || '로그인에 실패했습니다.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={{
      minHeight: 'calc(100vh - 64px)', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      padding: '2rem',
    }}>
      <div style={{ width: '100%', maxWidth: '400px' }}>
        <div className="card">
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>⚖️</div>
            <h2 style={{ fontWeight: 900, fontSize: '1.4rem', color: '#e2e8f0' }}>로그인</h2>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '0.3rem' }}>
              PolicyVote에 오신 것을 환영합니다
            </p>
          </div>

          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#94a3b8' }}>
                아이디
              </label>
              <input
                className="input"
                type="text"
                placeholder="아이디를 입력하세요"
                value={form.username}
                onChange={e => setForm(p => ({ ...p, username: e.target.value }))}
                required
              />
            </div>

            <div style={{ marginBottom: '1.5rem' }}>
              <label style={{ display: 'block', marginBottom: '0.4rem', fontSize: '0.85rem', color: '#94a3b8' }}>
                비밀번호
              </label>
              <input
                className="input"
                type="password"
                placeholder="비밀번호를 입력하세요"
                value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                required
              />
            </div>

            {error && (
              <div style={{
                background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.3)',
                borderRadius: '8px', padding: '0.7rem 1rem',
                color: '#f87171', fontSize: '0.85rem', marginBottom: '1rem',
              }}>
                ⚠️ {error}
              </div>
            )}

            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading}
              style={{ width: '100%', justifyContent: 'center', padding: '0.8rem' }}>
              {loading ? '로그인 중...' : '로그인'}
            </button>
          </form>

          {/* 테스트 계정 힌트 */}
          <div style={{
            marginTop: '1rem',
            background: 'rgba(79,156,249,0.06)',
            border: '1px solid rgba(79,156,249,0.15)',
            borderRadius: '8px', padding: '0.8rem',
            fontSize: '0.78rem', color: '#64748b',
          }}>
            <div style={{ color: '#4f9cf9', fontWeight: 600, marginBottom: '0.3rem' }}>🧪 테스트 계정</div>
            <div>admin / admin1234</div>
            <div>철수 / pass1234</div>
          </div>

          <p style={{ textAlign: 'center', marginTop: '1.5rem', fontSize: '0.85rem', color: '#94a3b8' }}>
            계정이 없으신가요?{' '}
            <Link to="/register" style={{ color: '#4f9cf9', textDecoration: 'none', fontWeight: 600 }}>
              회원가입
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

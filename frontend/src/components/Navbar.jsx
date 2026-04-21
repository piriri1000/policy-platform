import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../App'

const styles = {
  nav: {
    position: 'sticky', top: 0, zIndex: 100,
    background: 'rgba(15, 23, 42, 0.92)',
    backdropFilter: 'blur(12px)',
    borderBottom: '1px solid rgba(99, 140, 255, 0.15)',
    padding: '0 2rem',
    height: '64px',
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
  },
  logo: {
    fontWeight: 900, fontSize: '1.3rem',
    background: 'linear-gradient(135deg, #4f9cf9, #a78bfa)',
    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
    textDecoration: 'none',
  },
  navLinks: { display: 'flex', gap: '1.5rem', alignItems: 'center' },
  navLink: { color: '#94a3b8', textDecoration: 'none', fontSize: '0.9rem', fontWeight: 500, transition: 'color 0.2s' },
  userInfo: {
    display: 'flex', alignItems: 'center', gap: '0.8rem',
    background: 'rgba(79, 156, 249, 0.1)',
    border: '1px solid rgba(79, 156, 249, 0.2)',
    borderRadius: '24px', padding: '0.4rem 1rem',
    cursor: 'pointer', textDecoration: 'none',
  },
  levelBadge: {
    background: 'linear-gradient(135deg, #4f9cf9, #a78bfa)',
    color: 'white', padding: '0.15rem 0.5rem',
    borderRadius: '12px', fontSize: '0.7rem', fontWeight: 700,
  },
}

export default function Navbar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)

  const handleLogout = () => {
    logout()
    navigate('/')
    setMenuOpen(false)
  }

  return (
    <nav style={styles.nav}>
      <Link to="/" style={styles.logo}>⚖️ PolicyVote</Link>

      <div style={styles.navLinks}>
        <Link to="/" style={styles.navLink}
          onMouseEnter={e => e.target.style.color = '#4f9cf9'}
          onMouseLeave={e => e.target.style.color = '#94a3b8'}>
          정책 목록
        </Link>

        {user ? (
          <div style={{ position: 'relative' }}>
            <Link to="/profile" style={styles.userInfo}>
              <span style={styles.levelBadge}>Lv.{user.level}</span>
              <span style={{ fontSize: '0.9rem', color: '#e2e8f0', fontWeight: 600 }}>
                {user.username}
              </span>
              <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>
                ✨ {user.xp} XP
              </span>
            </Link>
            <button
              onClick={handleLogout}
              style={{
                marginLeft: '0.5rem', background: 'transparent',
                border: '1px solid rgba(248,113,113,0.3)',
                color: '#f87171', borderRadius: '8px',
                padding: '0.4rem 0.8rem', cursor: 'pointer',
                fontSize: '0.8rem', fontFamily: 'inherit',
              }}>
              로그아웃
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <Link to="/login">
              <button className="btn btn-outline" style={{ padding: '0.4rem 1rem' }}>로그인</button>
            </Link>
            <Link to="/register">
              <button className="btn btn-primary" style={{ padding: '0.4rem 1rem' }}>회원가입</button>
            </Link>
          </div>
        )}
      </div>
    </nav>
  )
}

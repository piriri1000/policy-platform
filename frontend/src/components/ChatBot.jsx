import React, { useState, useRef, useEffect } from 'react'
import { chatAPI } from '../api'

export default function ChatBot({ policyId }) {
  const [open, setOpen] = useState(false)
  const [messages, setMessages] = useState([
    { role: 'ai', text: '안녕하세요! 정책에 대해 궁금한 점을 물어보세요. 🤖' }
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const bottomRef = useRef(null)

  useEffect(() => {
    if (open) bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, open])

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || loading) return

    setMessages(prev => [...prev, { role: 'user', text }])
    setInput('')
    setLoading(true)

    try {
      const res = await chatAPI.send(text, policyId)
      setMessages(prev => [...prev, { role: 'ai', text: res.data.response }])
    } catch {
      setMessages(prev => [...prev, { role: 'ai', text: '오류가 발생했습니다. 다시 시도해주세요.' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      {/* 플로팅 버튼 */}
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          position: 'fixed', bottom: '2rem', right: '2rem',
          width: '56px', height: '56px', borderRadius: '50%',
          background: 'linear-gradient(135deg, #4f9cf9, #a78bfa)',
          border: 'none', cursor: 'pointer',
          boxShadow: '0 4px 20px rgba(79,156,249,0.5)',
          fontSize: '1.4rem', transition: 'transform 0.2s',
          zIndex: 200,
        }}
        onMouseEnter={e => e.target.style.transform = 'scale(1.1)'}
        onMouseLeave={e => e.target.style.transform = 'scale(1)'}>
        {open ? '✕' : '💬'}
      </button>

      {/* 채팅창 */}
      {open && (
        <div style={{
          position: 'fixed', bottom: '5rem', right: '2rem',
          width: '340px', height: '460px',
          background: '#1e293b',
          border: '1px solid rgba(99,140,255,0.2)',
          borderRadius: '16px',
          display: 'flex', flexDirection: 'column',
          boxShadow: '0 8px 40px rgba(0,0,0,0.5)',
          zIndex: 199,
          overflow: 'hidden',
        }}>
          {/* 헤더 */}
          <div style={{
            background: 'linear-gradient(135deg, #1e3a5f, #2d1b69)',
            padding: '0.8rem 1rem',
            borderBottom: '1px solid rgba(99,140,255,0.15)',
            display: 'flex', alignItems: 'center', gap: '0.5rem',
          }}>
            <span style={{ fontSize: '1.1rem' }}>🤖</span>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#e2e8f0' }}>PolicyBot</div>
              <div style={{ fontSize: '0.7rem', color: '#4f9cf9' }}>AI 정책 도우미</div>
            </div>
          </div>

          {/* 메시지 목록 */}
          <div style={{
            flex: 1, overflowY: 'auto',
            padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.7rem',
          }}>
            {messages.map((msg, i) => (
              <div key={i} className={msg.role === 'user' ? 'chat-bubble-user' : 'chat-bubble-ai'}
                style={{ fontSize: '0.85rem', lineHeight: 1.5 }}>
                {msg.text}
              </div>
            ))}
            {loading && (
              <div className="chat-bubble-ai" style={{ fontSize: '0.85rem' }}>
                <span style={{ opacity: 0.7 }}>답변 생성 중...</span>
                <span style={{ animation: 'fadeInUp 0.5s infinite alternate' }}>...</span>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* 입력 */}
          <div style={{
            padding: '0.7rem',
            borderTop: '1px solid rgba(99,140,255,0.1)',
            display: 'flex', gap: '0.5rem',
          }}>
            <input
              className="input"
              style={{ flex: 1, padding: '0.5rem 0.8rem', fontSize: '0.85rem' }}
              placeholder="질문을 입력하세요..."
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && sendMessage()}
            />
            <button
              className="btn btn-primary"
              onClick={sendMessage}
              disabled={loading || !input.trim()}
              style={{ padding: '0.5rem 0.8rem' }}>
              ➤
            </button>
          </div>
        </div>
      )}
    </>
  )
}

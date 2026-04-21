import React from 'react'
import {
  Chart as ChartJS,
  ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement,
  RadialLinearScale, PointElement, LineElement,
} from 'chart.js'
import { Doughnut, Bar, Radar } from 'react-chartjs-2'

ChartJS.register(
  ArcElement, Tooltip, Legend,
  CategoryScale, LinearScale, BarElement,
  RadialLinearScale, PointElement, LineElement,
)

const CHART_COLORS = {
  agree: 'rgba(52, 211, 153, 0.85)',
  neutral: 'rgba(107, 114, 128, 0.85)',
  disagree: 'rgba(248, 113, 113, 0.85)',
}

// 도넛 차트 - 단일 정책 투표 결과
export function VoteDonutChart({ votes }) {
  const { agree = 0, neutral = 0, disagree = 0 } = votes || {}
  const total = agree + neutral + disagree

  if (total === 0) {
    return (
      <div style={{ textAlign: 'center', color: '#475569', padding: '2rem' }}>
        아직 투표 데이터가 없습니다
      </div>
    )
  }

  const data = {
    labels: ['찬성', '중립', '반대'],
    datasets: [{
      data: [agree, neutral, disagree],
      backgroundColor: [CHART_COLORS.agree, CHART_COLORS.neutral, CHART_COLORS.disagree],
      borderColor: ['#0f172a', '#0f172a', '#0f172a'],
      borderWidth: 3,
      hoverOffset: 6,
    }],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    cutout: '65%',
    plugins: {
      legend: {
        position: 'bottom',
        labels: { color: '#94a3b8', font: { size: 13 }, padding: 16 },
      },
      tooltip: {
        callbacks: {
          label: (ctx) => {
            const pct = Math.round((ctx.raw / total) * 100)
            return ` ${ctx.label}: ${ctx.raw}표 (${pct}%)`
          },
        },
      },
    },
  }

  return (
    <div style={{ position: 'relative', maxWidth: '280px', margin: '0 auto' }}>
      <Doughnut data={data} options={options} />
      <div style={{
        position: 'absolute', top: '42%', left: '50%',
        transform: 'translate(-50%, -50%)',
        textAlign: 'center', pointerEvents: 'none',
      }}>
        <div style={{ fontSize: '1.6rem', fontWeight: 900, color: '#e2e8f0' }}>{total}</div>
        <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>총 투표</div>
      </div>
    </div>
  )
}

// 바 차트 - 카테고리별 투표 성향
export function CategoryBarChart({ categoryData }) {
  const labels = Object.keys(categoryData)
  if (labels.length === 0) {
    return <div style={{ textAlign: 'center', color: '#475569', padding: '1rem' }}>데이터 없음</div>
  }

  const data = {
    labels,
    datasets: [
      {
        label: '찬성',
        data: labels.map(l => categoryData[l].agree || 0),
        backgroundColor: CHART_COLORS.agree,
        borderRadius: 4,
      },
      {
        label: '중립',
        data: labels.map(l => categoryData[l].neutral || 0),
        backgroundColor: CHART_COLORS.neutral,
        borderRadius: 4,
      },
      {
        label: '반대',
        data: labels.map(l => categoryData[l].disagree || 0),
        backgroundColor: CHART_COLORS.disagree,
        borderRadius: 4,
      },
    ],
  }

  const options = {
    responsive: true,
    maintainAspectRatio: true,
    scales: {
      x: {
        stacked: true,
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(99,140,255,0.08)' },
      },
      y: {
        stacked: true,
        ticks: { color: '#94a3b8' },
        grid: { color: 'rgba(99,140,255,0.08)' },
      },
    },
    plugins: {
      legend: {
        labels: { color: '#94a3b8', font: { size: 12 } },
      },
    },
  }

  return <Bar data={data} options={options} />
}

// 레이더 차트 - 성향 분석
export function TendencyRadarChart({ categoryData }) {
  const labels = Object.keys(categoryData)
  if (labels.length < 3) return null

  // 각 카테고리의 찬성 비율 계산
  const tendencies = labels.map(l => {
    const d = categoryData[l]
    const total = (d.agree || 0) + (d.disagree || 0) + (d.neutral || 0)
    return total > 0 ? Math.round(((d.agree || 0) / total) * 100) : 0
  })

  const data = {
    labels,
    datasets: [{
      label: '찬성 비율 (%)',
      data: tendencies,
      backgroundColor: 'rgba(79, 156, 249, 0.2)',
      borderColor: '#4f9cf9',
      pointBackgroundColor: '#4f9cf9',
      pointBorderColor: '#fff',
      pointHoverBackgroundColor: '#fff',
      pointHoverBorderColor: '#4f9cf9',
    }],
  }

  const options = {
    responsive: true,
    scales: {
      r: {
        min: 0, max: 100,
        ticks: { color: '#94a3b8', stepSize: 25, backdropColor: 'transparent' },
        grid: { color: 'rgba(99,140,255,0.15)' },
        pointLabels: { color: '#94a3b8', font: { size: 12 } },
        angleLines: { color: 'rgba(99,140,255,0.15)' },
      },
    },
    plugins: {
      legend: { labels: { color: '#94a3b8' } },
    },
  }

  return <Radar data={data} options={options} />
}

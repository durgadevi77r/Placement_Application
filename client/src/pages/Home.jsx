import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import api from '../api'

export default function Home() {
  const { user } = useAuth()
  const [stats, setStats] = useState({ totalStudents: 120, approvedStudents: 85, companies: 25, placed: 60 })
  const [drives, setDrives] = useState([])
  const [modal, setModal] = useState({ open: false, message: '' })
  const [params] = useSearchParams()
  const appliedFor = params.get('appliedFor')
  const nav = useNavigate()

  useEffect(() => {
    api.get('/drives/public').then(setDrives).catch(()=>{})
  }, [])

  // Real-time updates via SSE
  useEffect(() => {
    const src = new EventSource('http://localhost:4000/drives/stream')
    src.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data)
        if (msg?.type === 'drive_created') {
          // Re-fetch drives list to reflect new entry
          api.get('/drives/public').then(setDrives).catch(()=>{})
        }
      } catch {}
    }
    src.onerror = () => {
      // Silent: SSE not available; polling fallback will handle updates
    }
    return () => src.close()
  }, [])

  // Polling fallback every 10s
  useEffect(() => {
    const id = setInterval(() => {
      api.get('/drives/public').then(setDrives).catch(()=>{})
    }, 10000)
    return () => clearInterval(id)
  }, [])

  const handleRegister = async (drive) => {
    if (!user) return nav('/login')
    if (user.role !== 'student') return setModal({ open: true, message: 'Only students can register for drives.' })
    // Check minimal profile completeness; if missing, send to profile
    try {
      const me = await api.get('/student/me')
      const p = me.profile || {}
      const hasAll = p.fullName && p.registerNumber && p.department && (p.cgpa || p.cgpa === 0) && (p.skills?.length > 0) && p.resumeUrl
      if (!hasAll) return nav(`/student/profile?drive=${drive._id}`)
    } catch (e) {
      // If cannot fetch profile (e.g., not approved yet), still allow profile filling
      return nav(`/student/profile?drive=${drive._id}`)
    }
    try {
      await api.post(`/drives/${drive._id}/apply`)
      setModal({ 
        open: true, 
        message: 'Registration sent to placement cell for approval. Status: Pending.',
        onClose: () => nav('/student/applications')
      })
      // Redirect to applications page after a short delay
      setTimeout(() => {
        nav('/student/applications')
      }, 2000)
    } catch (e) {
      const errMsg = e?.response?.data?.error || 'Registration failed'
      setModal({ open: true, message: errMsg })
      // Redirect to Applications with failure context so student can retry
      setTimeout(() => {
        nav(`/student/applications?failedFor=${encodeURIComponent(drive._id)}&msg=${encodeURIComponent(errMsg)}`)
      }, 1200)
    }
  }

  useEffect(() => {
    if (appliedFor) setModal({ open: true, message: 'Profile saved. You can now register for the selected drive.' })
  }, [appliedFor])

  return (
    <div className="home">
      <section className="hero" id="home">
        <div className="hero-inner">
          <h1>Upcoming Placement Drives</h1>
          <p>Browse companies visiting campus and register if eligible</p>
          {!user && (
            <div className="cta-group">
              <Link className="btn primary" to="/signup">🎓 Student Signup</Link>
              <Link className="btn" to="/login">🔐 Student Login</Link>
              <Link className="btn outline" to="/login">🏢 Admin Login</Link>
            </div>
          )}
        </div>
      </section>

      <section className="features" id="features">
        <h2>Companies</h2>
        <div className="cards">
          {drives.map(d => (
            <div className="card" key={d._id}>
              <h3>{d.company}</h3>
              <p><b>Role:</b> {d.role}</p>
              {d.ctc && <p><b>CTC:</b> {d.ctc}</p>}
              {d.schedule && <p><b>Date:</b> {new Date(d.schedule).toLocaleString()}</p>}
              <p>
                <b>Eligibility:</b> CGPA ≥ {d.eligibility?.minCgpa ?? 0}
                {(d.eligibility?.departments?.length ? ` | Dept: ${d.eligibility.departments.join(', ')}` : '')}
                {(d.eligibility?.skills?.length ? ` | Skills: ${d.eligibility.skills.join(', ')}` : '')}
              </p>
              {d.notes && <p><b>Notes:</b> {d.notes}</p>}
              <div style={{ marginTop: 10 }}>
                <button onClick={() => handleRegister(d)}>Register</button>
              </div>
            </div>
          ))}
          {drives.length === 0 && <div>No drives published yet.</div>}
        </div>
      </section>

      <section className="stats">
        <div className="stat"><div className="num" data-target={stats.totalStudents}>{stats.totalStudents}</div><div className="label">Total Students</div></div>
        <div className="stat"><div className="num" data-target={stats.approvedStudents}>{stats.approvedStudents}</div><div className="label">Approved</div></div>
        <div className="stat"><div className="num" data-target={stats.companies}>{stats.companies}</div><div className="label">Companies</div></div>
        <div className="stat"><div className="num" data-target={stats.placed}>{stats.placed}</div><div className="label">Placed</div></div>
      </section>

      <section className="cta">
        <h2>Register now to begin your placement journey</h2>
        {!user && <Link className="btn primary lg" to="/signup">Student Signup</Link>}
        {user?.role === 'student' && <Link className="btn primary lg" to="/student/applications">View My Applications</Link>}
      </section>

      {modal.open && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,.6)', display: 'grid', placeItems: 'center' }}>
          <div style={{ background: '#111827', border: '1px solid rgba(148,163,184,.25)', padding: 18, borderRadius: 12, maxWidth: 420 }}>
            <div style={{ marginBottom: 10 }}>{modal.message}</div>
            <div style={{ textAlign: 'right' }}>
              <button onClick={()=>setModal({ open:false, message:''})}>Close</button>
            </div>
          </div>
        </div>
      )}

      <footer className="footer">
        <div>Placement & Training Management System</div>
        <div>Team Members: Your Names | College Name | 2025</div>
        <div>Contact: placement@example.com</div>
      </footer>
    </div>
  )
}

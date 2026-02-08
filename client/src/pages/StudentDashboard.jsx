import React, { useEffect, useState } from 'react'
import api from '../api'

export default function StudentDashboard() {
  const [me, setMe] = useState(null)
  const [readiness, setReadiness] = useState(null)
  const [drives, setDrives] = useState([])
  const [error, setError] = useState('')

  const load = async () => {
    try {
      const me = await api.get('/student/me')
      setMe(me)
      const r = await api.get('/student/readiness')
      setReadiness(r)
      const d = await api.get('/drives')
      setDrives(d)
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load')
    }
  }

  useEffect(() => { load() }, [])

  const apply = async (id) => {
    try {
      await api.post(`/drives/${id}/apply`)
      await load()
    } catch (e) {
      alert(e?.response?.data?.error || 'Apply failed')
    }
  }

  if (error) return <div style={{ padding: 16, color: 'red' }}>{error}</div>
  if (!me) return <div style={{ padding: 16 }}>Loading...</div>

  return (
    <div style={{ padding: 16, display: 'grid', gap: 16 }}>
      <section>
        <h2>My Profile</h2>
        <pre>{JSON.stringify(me.profile, null, 2)}</pre>
      </section>
      <section>
        <h2>Readiness</h2>
        <pre>{JSON.stringify(readiness, null, 2)}</pre>
      </section>
      <section>
        <h2>Eligible Drives</h2>
        {drives.length === 0 && <div>No drives found</div>}
        <ul>
          {drives.map(d => (
            <li key={d._id} style={{ marginBottom: 8 }}>
              <b>{d.company}</b> - {d.role} {d.ctc ? ` | CTC: ${d.ctc}` : ''}
              <div>
                <button onClick={() => apply(d._id)}>Apply</button>
              </div>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function Signup() {
  const { signup } = useAuth()
  const nav = useNavigate()
  const [form, setForm] = useState({ fullName: '', email: '', password: '' })
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [loading, setLoading] = useState(false)

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value })

  const submit = async (e) => {
    e.preventDefault()
    setError(''); setOk(''); setLoading(true)
    try {
      await signup(form)
      setOk('Signup successful. Await approval by placement officer.')
      setTimeout(()=> nav('/'), 800)
    } catch (e) {
      setError(e?.response?.data?.error || 'Signup failed')
    } finally { setLoading(false) }
  }

  return (
    <div style={{ padding: 16 }}>
      <h2>Student Signup</h2>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {ok && <div style={{ color: 'green' }}>{ok}</div>}
      <form onSubmit={submit} style={{ display: 'grid', gap: 8, maxWidth: 380 }}>
        <input name="fullName" placeholder="Full Name" value={form.fullName} onChange={change} />
        <input name="email" placeholder="Email" value={form.email} onChange={change} />
        <input name="password" placeholder="Password" type="password" value={form.password} onChange={change} />
        <button disabled={loading}>{loading ? '...' : 'Signup'}</button>
      </form>
    </div>
  )
}

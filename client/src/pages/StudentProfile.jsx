import React, { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api'

export default function StudentProfile() {
  const [profile, setProfile] = useState({ fullName: '', registerNumber: '', department: '', cgpa: '', skills: [], resumeUrl: '' })
  const [skillName, setSkillName] = useState('')
  const [skillLevel, setSkillLevel] = useState(5)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const [uploading, setUploading] = useState(false)
  const [loading, setLoading] = useState(false)
  const nav = useNavigate()
  const [params] = useSearchParams()
  const redirectDrive = params.get('drive')

  useEffect(() => {
    // Try loading existing profile (will work only if Approved)
    api.get('/student/me').then(res => {
      setProfile({ ...(res.profile || {}), cgpa: res.profile?.cgpa || '', skills: res.profile?.skills || [] })
    }).catch(() => {})
  }, [])

  const addSkill = () => {
    if (!skillName) return
    setProfile(p => ({ ...p, skills: [...(p.skills || []), { name: skillName, level: Number(skillLevel) }] }))
    setSkillName(''); setSkillLevel(5)
  }

  const removeSkill = (idx) => {
    setProfile(p => ({ ...p, skills: p.skills.filter((_, i) => i !== idx) }))
  }

  const save = async (e) => {
    e.preventDefault()
    setError(''); setOk(''); setLoading(true)
    try {
      const payload = {
        fullName: profile.fullName,
        registerNumber: profile.registerNumber,
        department: profile.department,
        cgpa: profile.cgpa ? Number(profile.cgpa) : undefined,
        skills: profile.skills,
        resumeUrl: profile.resumeUrl
      }
      const res = await api.patch('/student/me', payload)
      setOk('Profile saved')
      if (redirectDrive) {
        // Go back to home so the user can register
        nav('/?appliedFor=' + encodeURIComponent(redirectDrive))
      }
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to save profile (are you Approved by placement cell?)')
    } finally { setLoading(false) }
  }

  const uploadResume = async (file) => {
    if (!file) return
    const fd = new FormData()
    fd.append('resume', file)
    setUploading(true)
    setError(''); setOk('')
    try {
      const res = await api.post('/student/me/resume', fd, { headers: { 'Content-Type': 'multipart/form-data' } })
      setProfile(p => ({ ...p, resumeUrl: res.resumeUrl }))
      setOk('Resume uploaded')
    } catch (e) {
      setError(e?.response?.data?.error || 'Resume upload failed')
    } finally { setUploading(false) }
  }

  return (
    <div style={{ padding: 16, maxWidth: 720, margin: '0 auto' }}>
      <h2>Student Profile</h2>
      {error && <div style={{ color: 'red' }}>{error}</div>}
      {ok && <div style={{ color: 'lightgreen' }}>{ok}</div>}
      <form onSubmit={save} style={{ display: 'grid', gap: 10 }}>
        <input placeholder="Full Name" value={profile.fullName || ''} onChange={(e)=>setProfile(p=>({...p, fullName:e.target.value}))} />
        <input placeholder="Register Number" value={profile.registerNumber || ''} onChange={(e)=>setProfile(p=>({...p, registerNumber:e.target.value}))} />
        <input placeholder="Department" value={profile.department || ''} onChange={(e)=>setProfile(p=>({...p, department:e.target.value}))} />
        <input placeholder="CGPA" type="number" step="0.01" value={profile.cgpa || ''} onChange={(e)=>setProfile(p=>({...p, cgpa:e.target.value}))} />

        <div>
          <div style={{ marginBottom: 6 }}>Skills</div>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}>
            <input placeholder="Skill name" value={skillName} onChange={(e)=>setSkillName(e.target.value)} />
            <input type="number" min="1" max="10" value={skillLevel} onChange={(e)=>setSkillLevel(e.target.value)} style={{ width: 80 }} />
            <button type="button" onClick={addSkill}>Add</button>
          </div>
          <ul>
            {(profile.skills||[]).map((s, i)=> (
              <li key={i} style={{ marginBottom: 6 }}>
                {s.name} - {s.level}
                <button type="button" style={{ marginLeft: 8 }} onClick={()=>removeSkill(i)}>Remove</button>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <div style={{ marginBottom: 6 }}>Resume (PDF)</div>
          <input type="file" accept="application/pdf" onChange={(e)=>uploadResume(e.target.files?.[0])} />
          {uploading && <span style={{ marginLeft: 8 }}>Uploading...</span>}
          {profile.resumeUrl && <div style={{ marginTop: 6 }}><a href={`http://localhost:4000${profile.resumeUrl}`} target="_blank" rel="noreferrer">View current resume</a></div>}
        </div>

        <button disabled={loading}>{loading ? 'Saving...' : 'Save Profile'}</button>
      </form>
    </div>
  )
}

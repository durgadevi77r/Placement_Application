import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../auth/AuthContext'
import '../styles/admin-dashboard.css'

export default function AdminDashboard() {
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState('dashboard')
  const [summary, setSummary] = useState({ totalCompanies: 0, totalRegistrations: 0, approvedRegistrations: 0, pendingRegistrations: 0 })
  const [drives, setDrives] = useState([])
  const [selectedDrive, setSelectedDrive] = useState(null)
  const [applicants, setApplicants] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')
  const [rejectModal, setRejectModal] = useState({ open: false, driveId: null, studentId: null, studentName: '' })
  const [rejectionReason, setRejectionReason] = useState('')
  
  // Form state for Add Company
  const [form, setForm] = useState({ 
    company: '', 
    role: '', 
    ctc: '', 
    schedule: '', 
    minCgpa: '', 
    skills: '', 
    departments: '', 
    notes: '' 
  })

  // Load summary statistics
  const loadSummary = async () => {
    try {
      const data = await api.get('/admin/summary')
      setSummary(data)
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load summary')
    }
  }

  // Load all companies/drives
  const loadDrives = async () => {
    try {
      setLoading(true)
      const data = await api.get('/drives')
      setDrives(data || [])
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load companies')
    } finally {
      setLoading(false)
    }
  }

  // Load applicants for a specific drive
  const loadApplicants = async (driveId) => {
    try {
      setLoading(true)
      const data = await api.get(`/admin/drives/${driveId}/applicants`)
      setApplicants(data.applicants || [])
      setSelectedDrive(data)
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load applicants')
    } finally {
      setLoading(false)
    }
  }

  // Initial load
  useEffect(() => {
    if (activeTab === 'dashboard') {
      loadSummary()
    }
    if (activeTab === 'companies' || activeTab === 'add-company') {
      loadDrives()
    }
  }, [activeTab])
  
  // Load summary on mount
  useEffect(() => {
    loadSummary()
  }, [])

  // Auto-refresh summary
  useEffect(() => {
    const interval = setInterval(() => {
      if (activeTab === 'dashboard') loadSummary()
    }, 10000)
    return () => clearInterval(interval)
  }, [activeTab])

  // Create new drive/company
  const createDrive = async (e) => {
    e.preventDefault()
    try {
      setError('')
      setSuccess('')
      const payload = {
        company: form.company,
        role: form.role,
        ctc: form.ctc,
        schedule: form.schedule ? new Date(form.schedule) : undefined,
        eligibility: {
          minCgpa: form.minCgpa ? Number(form.minCgpa) : 0,
          skills: form.skills ? form.skills.split(',').map(s => s.trim()).filter(Boolean) : [],
          departments: form.departments ? form.departments.split(',').map(s => s.trim()).filter(Boolean) : []
        },
        notes: form.notes || ''
      }
      await api.post('/drives', payload)
      setSuccess(`Company "${form.company}" added successfully! It will now appear on the student home page.`)
      setForm({ company: '', role: '', ctc: '', schedule: '', minCgpa: '', skills: '', departments: '', notes: '' })
      await loadDrives()
      await loadSummary()
      // Switch to companies view
      setTimeout(() => setActiveTab('companies'), 1500)
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to create company drive')
    }
  }

  // Approve application
  const approveApplication = async (driveId, studentId) => {
    try {
      setError('')
      setSuccess('')
      await api.patch(`/drives/${driveId}/accept`, { studentId })
      setSuccess('Application accepted! Student has been notified.')
      await loadApplicants(driveId)
      await loadSummary()
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to accept application')
    }
  }

  // Open reject modal
  const openRejectModal = (driveId, studentId, studentName) => {
    setRejectModal({ open: true, driveId, studentId, studentName })
    setRejectionReason('')
  }

  // Close reject modal
  const closeRejectModal = () => {
    setRejectModal({ open: false, driveId: null, studentId: null, studentName: '' })
    setRejectionReason('')
  }

  // Reject application
  const handleRejectApplication = async () => {
    if (!rejectionReason.trim()) {
      setError('Rejection reason is required')
      return
    }
    try {
      setError('')
      setSuccess('')
      await api.patch(`/drives/${rejectModal.driveId}/reject`, { 
        studentId: rejectModal.studentId, 
        rejectionReason: rejectionReason.trim() 
      })
      setSuccess('Application rejected. Student has been notified.')
      closeRejectModal()
      await loadApplicants(rejectModal.driveId)
      await loadSummary()
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to reject application')
    }
  }

  // Handle logout
  const handleLogout = () => {
    logout()
    navigate('/')
  }

  // Render dashboard summary
  const renderDashboard = () => (
    <div className="admin-content">
      <h1>Admin Dashboard</h1>
      <p className="admin-subtitle">Overview of placement activities and statistics</p>
      
      <div className="summary-cards">
        <div className="summary-card">
          <div className="card-icon">🏢</div>
          <div className="card-content">
            <div className="card-value">{summary.totalCompanies}</div>
            <div className="card-label">Total Companies</div>
          </div>
        </div>
        
        <div className="summary-card">
          <div className="card-icon">📝</div>
          <div className="card-content">
            <div className="card-value">{summary.totalRegistrations}</div>
            <div className="card-label">Total Registrations</div>
          </div>
        </div>
        
        <div className="summary-card success">
          <div className="card-icon">✅</div>
          <div className="card-content">
            <div className="card-value">{summary.approvedRegistrations}</div>
            <div className="card-label">Approved Registrations</div>
          </div>
        </div>
        
        <div className="summary-card warning">
          <div className="card-icon">⏳</div>
          <div className="card-content">
            <div className="card-value">{summary.pendingRegistrations}</div>
            <div className="card-label">Pending Registrations</div>
          </div>
        </div>
      </div>

      <div className="quick-actions">
        <h2>Quick Actions</h2>
        <div className="action-buttons">
          <button className="btn-primary" onClick={() => setActiveTab('add-company')}>
            ➕ Add New Company
          </button>
          <button className="btn-secondary" onClick={() => setActiveTab('registrations')}>
            👥 View Student Registrations
          </button>
          <button className="btn-secondary" onClick={() => setActiveTab('companies')}>
            📋 View All Companies
          </button>
        </div>
      </div>
    </div>
  )

  // Render add company form
  const renderAddCompany = () => (
    <div className="admin-content">
      <h1>Add Company</h1>
      <p className="admin-subtitle">Add a new placement drive that will appear on the student home page</p>
      
      <form onSubmit={createDrive} className="company-form">
        <div className="form-group">
          <label>Company Name *</label>
          <input 
            type="text" 
            placeholder="Enter company name"
            value={form.company} 
            onChange={(e) => setForm({...form, company: e.target.value})}
            required
          />
        </div>

        <div className="form-group">
          <label>Job Role *</label>
          <input 
            type="text" 
            placeholder="e.g., Software Engineer, Data Analyst"
            value={form.role} 
            onChange={(e) => setForm({...form, role: e.target.value})}
            required
          />
        </div>

        <div className="form-row">
          <div className="form-group">
            <label>CTC (Cost to Company)</label>
            <input 
              type="text" 
              placeholder="e.g., 6 LPA, 8-10 LPA"
              value={form.ctc} 
              onChange={(e) => setForm({...form, ctc: e.target.value})}
            />
          </div>

          <div className="form-group">
            <label>Drive Date</label>
            <input 
              type="datetime-local" 
              value={form.schedule} 
              onChange={(e) => setForm({...form, schedule: e.target.value})}
            />
          </div>
        </div>

        <div className="form-group">
          <label>Minimum CGPA *</label>
          <input 
            type="number" 
            step="0.01" 
            min="0" 
            max="10" 
            placeholder="e.g., 7.5"
            value={form.minCgpa} 
            onChange={(e) => setForm({...form, minCgpa: e.target.value})}
            required
          />
        </div>

        <div className="form-group">
          <label>Required Skills (comma separated)</label>
          <input 
            type="text" 
            placeholder="e.g., Java, Python, React"
            value={form.skills} 
            onChange={(e) => setForm({...form, skills: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label>Eligible Departments (comma separated)</label>
          <input 
            type="text" 
            placeholder="e.g., CSE, IT, ECE"
            value={form.departments} 
            onChange={(e) => setForm({...form, departments: e.target.value})}
          />
        </div>

        <div className="form-group">
          <label>Additional Notes</label>
          <textarea 
            placeholder="Any additional information about the drive..."
            rows="4"
            value={form.notes} 
            onChange={(e) => setForm({...form, notes: e.target.value})}
          />
        </div>

        <div className="form-actions">
          <button type="submit" className="btn-primary" disabled={loading}>
            {loading ? 'Adding...' : 'Add Company'}
          </button>
          <button type="button" className="btn-secondary" onClick={() => setActiveTab('companies')}>
            Cancel
          </button>
        </div>
      </form>
    </div>
  )

  // Render companies list
  const renderCompanies = () => (
    <div className="admin-content">
      <div className="content-header">
        <div>
          <h1>View Companies</h1>
          <p className="admin-subtitle">All placement drives added to the system</p>
        </div>
        <button className="btn-primary" onClick={() => setActiveTab('add-company')}>
          ➕ Add Company
        </button>
      </div>

      {loading ? (
        <div className="loading">Loading companies...</div>
      ) : drives.length === 0 ? (
        <div className="empty-state">
          <p>No companies added yet.</p>
          <button className="btn-primary" onClick={() => setActiveTab('add-company')}>
            Add Your First Company
          </button>
        </div>
      ) : (
        <div className="companies-grid">
          {drives.map(drive => (
            <div key={drive._id} className="company-card">
              <div className="company-header">
                <h3>{drive.company}</h3>
                <span className="applicants-badge">{drive.applicants?.length || 0} applicants</span>
              </div>
              <div className="company-details">
                <p><strong>Role:</strong> {drive.role}</p>
                {drive.ctc && <p><strong>CTC:</strong> {drive.ctc}</p>}
                {drive.schedule && (
                  <p><strong>Drive Date:</strong> {new Date(drive.schedule).toLocaleString()}</p>
                )}
                <p><strong>Min CGPA:</strong> {drive.eligibility?.minCgpa ?? 0}</p>
                {drive.eligibility?.skills?.length > 0 && (
                  <p><strong>Skills:</strong> {drive.eligibility.skills.join(', ')}</p>
                )}
                {drive.eligibility?.departments?.length > 0 && (
                  <p><strong>Departments:</strong> {drive.eligibility.departments.join(', ')}</p>
                )}
                {drive.notes && <p><strong>Notes:</strong> {drive.notes}</p>}
              </div>
              <div className="company-actions">
                <button 
                  className="btn-secondary small" 
                  onClick={() => {
                    setSelectedDrive(drive)
                    loadApplicants(drive._id)
                    setActiveTab('registrations')
                  }}
                >
                  View Applications ({drive.applicants?.length || 0})
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )

  // Render student registrations
  const renderRegistrations = () => {
    // If a drive is selected, show its applicants
    if (selectedDrive) {
      return (
        <div className="admin-content">
          <div className="content-header">
            <div>
              <button 
                className="back-button" 
                onClick={() => {
                  setSelectedDrive(null)
                  setApplicants([])
                  setActiveTab('registrations')
                }}
              >
                ← Back to All Registrations
              </button>
              <h1>Student Registrations - {selectedDrive.company}</h1>
              <p className="admin-subtitle">Role: {selectedDrive.role}</p>
            </div>
          </div>

          {loading ? (
            <div className="loading">Loading applicants...</div>
          ) : applicants.length === 0 ? (
            <div className="empty-state">
              <p>No applications for this company yet.</p>
            </div>
          ) : (
            <div className="applicants-table-container">
              <table className="applicants-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Reg No</th>
                    <th>Department</th>
                <th>CGPA</th>
                    <th>Skills</th>
                <th>Status</th>
                    <th>Actions</th>
              </tr>
            </thead>
            <tbody>
                  {applicants.map((app) => (
                    <tr key={app.studentId}>
                      <td>{app.profile?.fullName || 'N/A'}</td>
                      <td>{app.email}</td>
                      <td>{app.profile?.registerNumber || 'N/A'}</td>
                      <td>{app.profile?.department || 'N/A'}</td>
                      <td>{app.profile?.cgpa ?? 'N/A'}</td>
                      <td>
                        {app.profile?.skills?.length > 0 
                          ? app.profile.skills.map(s => s.name).join(', ')
                          : 'N/A'
                        }
                      </td>
                      <td>
                        <span className={`status-badge status-${app.status?.toLowerCase() || 'applied'}`}>
                          {app.status || 'Applied'}
                        </span>
                      </td>
                      <td>
                        <div className="action-buttons-small">
                          {app.status === 'Applied' && (
                            <>
                              <button 
                                className="btn-success small"
                                onClick={() => approveApplication(selectedDrive.driveId, app.studentId)}
                              >
                                Accept
                              </button>
                              <button 
                                className="btn-danger small"
                                onClick={() => openRejectModal(selectedDrive.driveId, app.studentId, app.profile?.fullName || app.email)}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {app.status === 'Accepted' && (
                            <button 
                              className="btn-success small"
                              onClick={() => api.patch(`/drives/${selectedDrive.driveId}/result`, { 
                                studentId: app.studentId, 
                                status: 'Selected' 
                              }).then(() => {
                                setSuccess('Student marked as Selected!')
                                loadApplicants(selectedDrive.driveId)
                                loadSummary()
                              })}
                            >
                              Mark Selected
                            </button>
                          )}
                          {(app.status === 'Rejected' || app.status === 'Selected') && (
                            <div>
                              <span className="status-text">{app.status}</span>
                              {app.rejectionReason && app.status === 'Rejected' && (
                                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4, fontStyle: 'italic' }}>
                                  Reason: {app.rejectionReason}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
        </div>
      )
    }

    // Show all drives with applicant counts
    return (
      <div className="admin-content">
        <h1>View Student Registrations</h1>
        <p className="admin-subtitle">Review and manage student applications company-wise</p>

        {loading ? (
          <div className="loading">Loading registrations...</div>
        ) : drives.length === 0 ? (
          <div className="empty-state">
            <p>No companies or registrations found.</p>
          </div>
        ) : (
          <div className="registrations-list">
            {drives.map(drive => {
              const pendingCount = drive.applicants?.filter(a => a.status === 'Applied').length || 0
              const approvedCount = drive.applicants?.filter(a => a.status === 'Accepted' || a.status === 'Shortlisted' || a.status === 'Selected').length || 0
              const rejectedCount = drive.applicants?.filter(a => a.status === 'Rejected').length || 0
              const totalCount = drive.applicants?.length || 0

              return (
                <div key={drive._id} className="registration-card">
                  <div className="registration-header">
                    <div>
                      <h3>{drive.company}</h3>
                      <p>{drive.role}</p>
                    </div>
                    <div className="registration-stats">
                      <span className="stat-item">Total: {totalCount}</span>
                      <span className="stat-item pending">Pending: {pendingCount}</span>
                      <span className="stat-item approved">Approved: {approvedCount}</span>
                      <span className="stat-item rejected">Rejected: {rejectedCount}</span>
                    </div>
                  </div>
                  <div className="registration-actions">
                    <button 
                      className="btn-primary"
                      onClick={() => {
                        setSelectedDrive(drive)
                        loadApplicants(drive._id)
                      }}
                    >
                      View All Applications →
                    </button>
                  </div>
                </div>
              )
            })}
        </div>
      )}
      </div>
    )
  }

  return (
    <div className="admin-dashboard">
      {/* Sidebar */}
      <aside className="admin-sidebar">
        <div className="sidebar-header">
          <h2>Admin Panel</h2>
          <p>Placement Officer</p>
        </div>
        
        <nav className="sidebar-nav">
          <button 
            className={`nav-item ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('dashboard')
              setSelectedDrive(null)
              setApplicants([])
            }}
          >
            📊 Dashboard
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'add-company' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('add-company')
              setSelectedDrive(null)
            }}
          >
            ➕ Add Company
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'companies' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('companies')
              setSelectedDrive(null)
            }}
          >
            📋 View Companies
          </button>
          
          <button 
            className={`nav-item ${activeTab === 'registrations' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('registrations')
              loadDrives()
            }}
          >
            👥 View Registrations
          </button>
          
          <div className="nav-divider"></div>
          
          <button className="nav-item logout" onClick={handleLogout}>
            🚪 Logout
          </button>
        </nav>
      </aside>

      {/* Main Content */}
      <main className="admin-main">
        {/* Alert Messages */}
        {error && (
          <div className="alert alert-error" onClick={() => setError('')}>
            ⚠️ {error}
          </div>
        )}
        {success && (
          <div className="alert alert-success" onClick={() => setSuccess('')}>
            ✅ {success}
          </div>
        )}

        {/* Render active tab content */}
        {activeTab === 'dashboard' && renderDashboard()}
        {activeTab === 'add-company' && renderAddCompany()}
        {activeTab === 'companies' && renderCompanies()}
        {activeTab === 'registrations' && renderRegistrations()}
      </main>

      {/* Rejection Modal */}
      {rejectModal.open && (
        <div 
          className="modal-overlay"
          onClick={closeRejectModal}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0, 0, 0, 0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000
          }}
        >
          <div 
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
            style={{
              background: 'linear-gradient(180deg, rgba(17, 24, 39, 0.95), rgba(17, 24, 39, 0.9))',
              border: '1px solid rgba(148, 163, 184, 0.25)',
              borderRadius: 14,
              padding: 24,
              maxWidth: 500,
              width: '90%',
              maxHeight: '90vh',
              overflow: 'auto'
            }}
          >
            <h2 style={{ margin: '0 0 8px 0', fontSize: 24, fontWeight: 700 }}>
              Reject Application
            </h2>
            <p style={{ color: '#94a3b8', marginBottom: 20, fontSize: 14 }}>
              Rejecting application for <strong>{rejectModal.studentName}</strong>
            </p>
            
            <div style={{ marginBottom: 20 }}>
              <label style={{ 
                display: 'block', 
                marginBottom: 8, 
                fontWeight: 600,
                color: '#e5e7eb',
                fontSize: 14
              }}>
                Rejection Reason <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                placeholder="Enter the reason for rejection (required)..."
                required
                rows={5}
                style={{
                  width: '100%',
                  background: 'rgba(17, 24, 39, 0.7)',
                  border: '1px solid rgba(148, 163, 184, 0.25)',
                  borderRadius: 10,
                  padding: 12,
                  color: '#e5e7eb',
                  fontSize: 14,
                  fontFamily: 'inherit',
                  resize: 'vertical'
                }}
              />
              <div style={{ 
                fontSize: 12, 
                color: '#94a3b8', 
                marginTop: 6 
              }}>
                This reason will be sent to the student
              </div>
            </div>

            <div style={{ 
              display: 'flex', 
              gap: 12, 
              justifyContent: 'flex-end' 
            }}>
              <button
                onClick={closeRejectModal}
                className="btn-secondary"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectApplication}
                className="btn-danger"
                disabled={!rejectionReason.trim()}
                style={{
                  opacity: !rejectionReason.trim() ? 0.5 : 1,
                  cursor: !rejectionReason.trim() ? 'not-allowed' : 'pointer'
                }}
              >
                Reject Application
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

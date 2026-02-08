import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import api from '../api'
import { useAuth } from '../auth/AuthContext'

function StatusCard({ application }) {
  const status = application.status || 'Applied'
  const rejectionReason = application.rejectionReason

  // Status configurations
  const statusConfig = {
    Applied: {
      theme: 'yellow',
      bgColor: 'rgba(251, 191, 36, 0.15)',
      borderColor: 'rgba(251, 191, 36, 0.3)',
      textColor: '#fbbf24',
      icon: '⏳',
      title: 'Pending',
      message: 'Your application is pending. Please wait until the placement cell verifies your details.'
    },
    Accepted: {
      theme: 'green',
      bgColor: 'rgba(34, 197, 94, 0.15)',
      borderColor: 'rgba(34, 197, 94, 0.3)',
      textColor: '#22c55e',
      icon: '✅',
      title: 'Accepted',
      message: 'Your application has been accepted. All the best for your drive.'
    },
    Shortlisted: {
      theme: 'green',
      bgColor: 'rgba(34, 197, 94, 0.15)',
      borderColor: 'rgba(34, 197, 94, 0.3)',
      textColor: '#22c55e',
      icon: '✅',
      title: 'Shortlisted',
      message: 'Your application has been accepted. All the best for your drive.'
    },
    Selected: {
      theme: 'green',
      bgColor: 'rgba(34, 197, 94, 0.15)',
      borderColor: 'rgba(34, 197, 94, 0.3)',
      textColor: '#22c55e',
      icon: '🎉',
      title: 'Selected',
      message: 'Excellent news! You have been selected. All the best for your placement drive!'
    },
    Rejected: {
      theme: 'red',
      bgColor: 'rgba(239, 68, 68, 0.15)',
      borderColor: 'rgba(239, 68, 68, 0.3)',
      textColor: '#ef4444',
      icon: '❌',
      title: 'Rejected',
      message: 'Your application has been rejected.'
    }
  }

  const config = statusConfig[status] || statusConfig.Applied

  return (
    <div style={{
      background: config.bgColor,
      border: `1px solid ${config.borderColor}`,
      borderRadius: 12,
      padding: 16,
      marginBottom: 16
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 8 }}>
        <span style={{ fontSize: 24 }}>{config.icon}</span>
        <div style={{ flex: 1 }}>
          <div style={{ 
            fontSize: 18, 
            fontWeight: 600, 
            color: config.textColor,
            marginBottom: 4
          }}>
            {application.company} - {application.role}
          </div>
          <div style={{ 
            fontSize: 14, 
            fontWeight: 600, 
            color: config.textColor,
            marginBottom: 8
          }}>
            Status: {config.title}
          </div>
        </div>
      </div>
      
      <div style={{ 
        color: config.textColor, 
        fontSize: 14,
        marginBottom: rejectionReason ? 12 : 0
      }}>
        {config.message}
      </div>

      {rejectionReason && (
        <div style={{
          marginTop: 12,
          padding: 12,
          background: 'rgba(0, 0, 0, 0.2)',
          borderRadius: 8,
          borderLeft: `4px solid ${config.textColor}`
        }}>
          <div style={{ 
            fontSize: 13, 
            fontWeight: 600, 
            color: config.textColor,
            marginBottom: 6
          }}>
            Rejection Reason:
          </div>
          <div style={{ 
            color: '#e5e7eb', 
            fontSize: 14,
            lineHeight: 1.5
          }}>
            {rejectionReason}
          </div>
        </div>
      )}
    </div>
  )
}

export default function Applications() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [error, setError] = useState('')
  const [notification, setNotification] = useState(null)
  const [retrying, setRetrying] = useState(false)
  const [retryError, setRetryError] = useState('')
  const [params] = useSearchParams()
  const failedFor = params.get('failedFor')
  const failMsg = params.get('msg')
  const nav = useNavigate()
  
  const load = async () => {
    try {
      const data = await api.get('/student/applications')
      setItems(data || [])
    } catch (e) {
      setError(e?.response?.data?.error || 'Failed to load applications')
    }
  }
  
  useEffect(() => { 
    load()
    
    // Listen for real-time notifications
    if (user && user.role === 'student') {
      const token = localStorage.getItem('accessToken')
      if (!token) return
      const src = new EventSource(`http://localhost:4000/drives/notifications?token=${encodeURIComponent(token)}`)
      
      src.onmessage = (e) => {
        try {
          const msg = JSON.parse(e.data)
          if (msg.type === 'application_approved' || msg.type === 'application_selected' || msg.type === 'application_rejected') {
            setNotification({
              type: msg.type,
              message: msg.message,
              company: msg.company,
              role: msg.role,
              rejectionReason: msg.rejectionReason
            })
            // Reload applications to show updated status
            load()
            // Auto-dismiss after 8 seconds
            setTimeout(() => setNotification(null), 8000)
          }
        } catch (err) {
          console.error('Failed to parse notification', err)
        }
      }
      
      src.onerror = () => {
        // SSE connection closed or error - will reconnect automatically
      }
      
      return () => src.close()
    }
  }, [user])

  const retryApplication = async () => {
    if (!failedFor) return
    setRetryError(''); setRetrying(true)
    try {
      await api.post(`/drives/${failedFor}/apply`)
      // Clear failure banner by replacing URL, then reload list
      nav('/student/applications', { replace: true })
      await load()
      setNotification({
        type: 'application_approved',
        message: 'Your application has been submitted successfully and is now Pending.',
        company: '',
        role: ''
      })
      setTimeout(()=> setNotification(null), 6000)
    } catch (e) {
      setRetryError(e?.response?.data?.error || 'Retry failed. Please try again or contact the placement cell.')
    } finally { setRetrying(false) }
  }

  return (
    <div style={{ 
      padding: 24, 
      maxWidth: 1000, 
      margin: '0 auto',
      minHeight: 'calc(100vh - 80px)'
    }}>
      <h1 style={{ 
        fontSize: 32, 
        fontWeight: 700, 
        marginBottom: 8,
        background: 'linear-gradient(90deg, #38bdf8, #22d3ee)',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text'
      }}>
        My Applications
      </h1>
      <p style={{ 
        color: '#94a3b8', 
        fontSize: 15, 
        marginBottom: 24 
      }}>
        Track the status of your placement drive applications
      </p>
      
      {/* Notification Banner */}
      {notification && (
        <div 
          style={{ 
            padding: '16px 20px', 
            borderRadius: 12, 
            marginBottom: 24, 
            cursor: 'pointer',
            background: notification.type === 'application_rejected' 
              ? 'rgba(239, 68, 68, 0.15)' 
              : 'rgba(34, 197, 94, 0.15)',
            border: notification.type === 'application_rejected'
              ? '1px solid rgba(239, 68, 68, 0.3)'
              : '1px solid rgba(34, 197, 94, 0.3)',
            color: notification.type === 'application_rejected' ? '#ef4444' : '#22c55e',
            animation: 'slideIn 0.3s ease-out',
            fontSize: 15
          }}
          onClick={() => setNotification(null)}
        >
          <strong>
            {notification.type === 'application_approved' && '✅ '}
            {notification.type === 'application_selected' && '🎉 '}
            {notification.type === 'application_rejected' && '❌ '}
            {notification.message}
            {notification.rejectionReason && (
              <div style={{ 
                marginTop: 8, 
                padding: 8, 
                background: 'rgba(0, 0, 0, 0.2)', 
                borderRadius: 6,
                fontSize: 13
              }}>
                <strong>Reason:</strong> {notification.rejectionReason}
              </div>
            )}
          </strong>
        </div>
      )}
      
      {error && (
        <div style={{ 
          color: '#ef4444', 
          padding: 14, 
          background: 'rgba(239, 68, 68, 0.1)', 
          borderRadius: 10, 
          marginBottom: 24,
          border: '1px solid rgba(239, 68, 68, 0.3)'
        }}>
          {error}
        </div>
      )}

      {/* Submission Failure Warning & Retry */}
      {failedFor && (
        <div style={{
          padding: 16,
          borderRadius: 12,
          marginBottom: 24,
          background: 'rgba(251, 191, 36, 0.12)',
          border: '1px solid rgba(251, 191, 36, 0.35)',
          color: '#fbbf24'
        }}>
          <div style={{ fontSize: 18, fontWeight: 700, marginBottom: 6 }}>
            ⚠️ Your application has not been received by the placement cell. Please try again.
          </div>
          <div style={{ color: '#fcd34d', marginBottom: 12 }}>
            {failMsg || 'This may be due to a temporary system issue. Please re-submit your application or contact the placement cell.'}
          </div>
          {retryError && (
            <div style={{
              color: '#ef4444',
              background: 'rgba(239, 68, 68, 0.12)',
              border: '1px solid rgba(239, 68, 68, 0.35)',
              padding: 10,
              borderRadius: 8,
              marginBottom: 10
            }}>{retryError}</div>
          )}
          <button
            onClick={retryApplication}
            disabled={retrying}
            style={{
              padding: '10px 16px',
              borderRadius: 10,
              border: 'none',
              cursor: 'pointer',
              background: 'linear-gradient(135deg, #f59e0b, #fbbf24)',
              color: '#0b1220',
              fontWeight: 700
            }}
          >
            {retrying ? 'Retrying…' : 'Retry Application'}
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div style={{ 
          padding: 80, 
          textAlign: 'center', 
          background: 'rgba(148, 163, 184, 0.05)',
          borderRadius: 16,
          border: '1px solid rgba(148, 163, 184, 0.15)'
        }}>
          <div style={{ fontSize: 64, marginBottom: 24, opacity: 0.4, color: '#94a3b8' }}>📄</div>
          <div style={{ 
            fontSize: 24, 
            fontWeight: 600, 
            marginBottom: 16,
            color: '#94a3b8'
          }}>
            Still the application has not been received
          </div>
          <div style={{ 
            fontSize: 15, 
            color: '#64748b',
            marginBottom: 32,
            lineHeight: 1.6,
            maxWidth: 500,
            marginLeft: 'auto',
            marginRight: 'auto'
          }}>
            Please apply for a company drive to send your application to the placement cell
          </div>
          <Link 
            to="/" 
            style={{
              display: 'inline-block',
              padding: '14px 28px',
              background: 'linear-gradient(135deg, #22d3ee, #8b5cf6)',
              color: 'white',
              borderRadius: 12,
              textDecoration: 'none',
              fontWeight: 600,
              fontSize: 15,
              transition: 'transform 0.2s, box-shadow 0.2s',
              border: 'none',
              cursor: 'pointer'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)'
              e.currentTarget.style.boxShadow = '0 4px 12px rgba(56, 189, 248, 0.3)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)'
              e.currentTarget.style.boxShadow = 'none'
            }}
          >
            🏢 Apply / View Companies
          </Link>
        </div>
      ) : (
        <div>
          {items.map((item, index) => (
            <StatusCard key={index} application={item} />
          ))}
        </div>
      )}
      
      <style>{`
        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
      `}</style>
    </div>
  )
}

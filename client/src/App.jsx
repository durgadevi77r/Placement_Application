import React from 'react'
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import Login from './pages/Login'
import Signup from './pages/Signup'
import StudentDashboard from './pages/StudentDashboard'
import AdminDashboard from './pages/AdminDashboard'
import { useAuth } from './auth/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Home from './pages/Home'
import StudentProfile from './pages/StudentProfile'
import Applications from './pages/Applications'

function Nav() {
  const { user, logout } = useAuth()
  const location = useLocation()
  const isAdminPage = location.pathname.startsWith('/admin')
  
  // Don't show navbar on admin pages
  if (isAdminPage) return null
  
  return (
    <nav className="navbar sticky">
      <div className="nav-inner">
        <div className="brand">Placement & Training Management System</div>
        <div className="links">
          {!user && (
            <>
              <Link to="/">Home</Link>
              <a href="#about">About</a>
              <a href="#features">Features</a>
              <Link to="/login">Student Login</Link>
              <Link to="/signup" className="highlight">Student Signup</Link>
              <Link to="/login">Admin Login</Link>
            </>
          )}
          {user && (
            <>
              <Link to="/">Home</Link>
              <button className="btn small" onClick={logout}>Logout</button>
            </>
          )}
        </div>
      </div>
    </nav>
  )
}

export default function App() {
  return (
    <>
      <Nav />
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />

        <Route
          path="/student"
          element={
            <ProtectedRoute role="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/profile"
          element={
            <ProtectedRoute role="student">
              <StudentProfile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/applications"
          element={
            <ProtectedRoute role="student">
              <Applications />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <ProtectedRoute role="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
    </>
  )
}

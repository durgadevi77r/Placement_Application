import React from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'

export default function ProtectedRoute({ role, children }) {
  const { accessToken, user } = useAuth()
  if (!accessToken) return <Navigate to="/login" />
  if (role && user?.role !== role) return <Navigate to="/" />
  return children
}

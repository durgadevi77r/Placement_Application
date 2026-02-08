import React, { createContext, useContext, useEffect, useMemo, useState } from 'react'
import api from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [accessToken, setAccessToken] = useState(() => localStorage.getItem('accessToken') || '')
  const [refreshToken, setRefreshToken] = useState(() => localStorage.getItem('refreshToken') || '')

  useEffect(() => {
    if (accessToken) localStorage.setItem('accessToken', accessToken)
    else localStorage.removeItem('accessToken')
  }, [accessToken])
  useEffect(() => {
    if (refreshToken) localStorage.setItem('refreshToken', refreshToken)
    else localStorage.removeItem('refreshToken')
  }, [refreshToken])

  useEffect(() => {
    api.setAccessToken(accessToken)
  }, [accessToken])

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password })
    setAccessToken(res.accessToken)
    setRefreshToken(res.refreshToken)
    setUser({ role: res.role })
    return res // Return the response so we can check the role
  }

  const logout = () => {
    setUser(null)
    setAccessToken('')
    setRefreshToken('')
  }

  const signup = async (payload) => {
    await api.post('/auth/signup-student', payload)
  }

  const value = useMemo(() => ({ user, setUser, login, logout, signup, accessToken }), [user, accessToken])
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

import React, { useState } from 'react'
import axios from 'axios'
import { baseURL } from '../utils/api'

export default function Login({ setCurrentUser, setToken, switchToRegister }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    
    try {
      const res = await axios.post(`${baseURL}/auth/login`, { email, password })
      if (res.data.success) {
        localStorage.setItem('chat-token', res.data.token)
        localStorage.setItem('chat-user', JSON.stringify(res.data.user))
        setToken(res.data.token)
        setCurrentUser(res.data.user)
      } else {
        setError(res.data.message)
      }
    } catch (err) {
      setError('Something went wrong')
    }
    setLoading(false)
  }

  return (
    <div className="auth-container">
      <div className="auth-card">
        <h2>Login to Chat App</h2>
        <form onSubmit={handleSubmit}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
          {error && <div className="error">{error}</div>}
          <button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p>
          Don't have an account?{' '}
          <button onClick={switchToRegister} className="link-btn">
            Register
          </button>
        </p>
      </div>
    </div>
  )
}
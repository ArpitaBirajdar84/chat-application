import React, { useState, useEffect } from 'react'
import Login from './components/Login'
import Register from './components/Register'
import Dashboard from './components/Dashboard'
import './App.css'

function App() {
  const [currentUser, setCurrentUser] = useState(null)
  const [token, setToken] = useState(null)
  const [showLogin, setShowLogin] = useState(true)

  useEffect(() => {
    const storedToken = localStorage.getItem('chat-token')
    const storedUser = localStorage.getItem('chat-user')
    
    if (storedToken && storedUser) {
      setToken(storedToken)
      setCurrentUser(JSON.parse(storedUser))
    }
  }, [])

  if (!currentUser || !token) {
    return showLogin ? (
      <Login 
        setCurrentUser={setCurrentUser} 
        setToken={setToken} 
        switchToRegister={() => setShowLogin(false)} 
      />
    ) : (
      <Register 
        setCurrentUser={setCurrentUser} 
        setToken={setToken} 
        switchToLogin={() => setShowLogin(true)} 
      />
    )
  }

  return (
    <Dashboard 
      currentUser={currentUser} 
      token={token} 
      setCurrentUser={setCurrentUser} 
      setToken={setToken} 
    />
  )
}

export default App
import React, { useState, useEffect, useRef } from 'react'
import axios from 'axios'
import { baseURL } from '../utils/api'
import socket from '../services/socket'

export default function Chat({ currentUser, selectedUser, token, isOnline }) {
  const [messages, setMessages] = useState([])
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)
  const [userTyping, setUserTyping] = useState(false)
  const messagesEndRef = useRef(null)
  const typingTimeoutRef = useRef(null)
  const defaultProfilePic = 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'

  const loadMessages = async () => {
    setLoading(true)
    try {
      const res = await axios.get(`${baseURL}/chat/${currentUser._id}/${selectedUser._id}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setMessages(res.data)
    } catch (err) {
      console.error('Error loading messages:', err)
    }
    setLoading(false)
  }

  useEffect(() => {
    if (selectedUser) {
      loadMessages()
    }
  }, [selectedUser])

  // Real-time message listener - instantly shows messages without refresh
  useEffect(() => {
    const handleReceiveMessage = (data) => {
      // Check if message is for the current selected user
      if ((data.sender === selectedUser?._id && data.receiver === currentUser._id) ||
          (data.sender === currentUser._id && data.receiver === selectedUser?._id)) {
        setMessages(prevMessages => {
          // Check if message already exists to avoid duplicates
          const exists = prevMessages.some(msg => msg._id === data._id)
          if (!exists) {
            return [...prevMessages, data]
          }
          return prevMessages
        })
      }
    }

    const handleUserTyping = (data) => {
      if (data.sender === selectedUser?._id) {
        setUserTyping(data.isTyping)
        // Auto hide typing indicator after 2 seconds if no new typing event
        setTimeout(() => {
          setUserTyping(false)
        }, 2000)
      }
    }

    socket.on('receiveMessage', handleReceiveMessage)
    socket.on('userTyping', handleUserTyping)

    return () => {
      socket.off('receiveMessage', handleReceiveMessage)
      socket.off('userTyping', handleUserTyping)
    }
  }, [selectedUser, currentUser])

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }, 100)
  }

  const sendMessage = async () => {
    if (!message.trim()) return
    
    const tempId = Date.now().toString()
    const tempMessage = {
      _id: tempId,
      sender: { _id: currentUser._id, name: currentUser.name },
      receiver: { _id: selectedUser._id, name: selectedUser.name },
      message: message,
      createdAt: new Date().toISOString(),
      isRead: false,
      temp: true
    }
    
    // Optimistically add message to UI
    setMessages(prev => [...prev, tempMessage])
    const messageToSend = message
    setMessage('')
    
    const payload = {
      sender: currentUser._id,
      receiver: selectedUser._id,
      message: messageToSend,
      fileURL: '',
      fileType: ''
    }
    
    try {
      const res = await axios.post(`${baseURL}/chat/send`, payload, {
        headers: { Authorization: `Bearer ${token}` }
      })
      // Replace temp message with real one
      setMessages(prev => prev.map(msg => 
        msg._id === tempId ? res.data : msg
      ))
      socket.emit('sendMessage', res.data)
    } catch (err) {
      console.error('Error sending message:', err)
      // Remove temp message on error
      setMessages(prev => prev.filter(msg => msg._id !== tempId))
    }
  }

  const handleTyping = (e) => {
    setMessage(e.target.value)
    
    if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current)
    
    socket.emit('typing', { 
      sender: currentUser._id, 
      receiver: selectedUser._id, 
      isTyping: true 
    })
    
    typingTimeoutRef.current = setTimeout(() => {
      socket.emit('typing', { 
        sender: currentUser._id, 
        receiver: selectedUser._id, 
        isTyping: false 
      })
    }, 1000)
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && message.trim()) {
      sendMessage()
    }
  }

  const formatTime = (date) => {
    if (!date) return ''
    return new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }

  return (
    <div className="chat-container">
      <div className="chat-header">
        <div className="chat-user-info">
          <img src={selectedUser.profilePic || defaultProfilePic} alt={selectedUser.name} className="avatar" />
          <div>
            <h3>{selectedUser.name}</h3>
            <span className={`status-dot ${isOnline ? 'online' : 'offline'}`}>
              {isOnline ? 'Online' : 'Offline'}
            </span>
          </div>
        </div>
      </div>
      
      <div className="messages-container">
        {loading ? (
          <div className="loading">Loading messages...</div>
        ) : (
          <>
            {messages.map((msg, idx) => (
              <div
                key={msg._id || idx}
                className={`message ${msg.sender?._id === currentUser._id ? 'sent' : 'received'}`}
              >
                <div className="message-bubble">
                  <p>{msg.message}</p>
                  <span className="message-time">{formatTime(msg.createdAt)}</span>
                  {msg.sender?._id === currentUser._id && (
                    <span className="message-status">
                      {msg.isRead ? '✓✓' : '✓'}
                    </span>
                  )}
                </div>
              </div>
            ))}
            {userTyping && (
              <div className="typing-indicator">
                <span>{selectedUser.name} is typing...</span>
              </div>
            )}
            <div ref={messagesEndRef} />
          </>
        )}
      </div>
      
      <div className="message-input-container">
        <input
          type="text"
          value={message}
          onChange={handleTyping}
          onKeyDown={handleKeyPress}
          placeholder="Type a message..."
          className="message-input"
        />
        <button onClick={sendMessage} className="send-btn" disabled={!message.trim()}>
          Send
        </button>
      </div>
    </div>
  )
}
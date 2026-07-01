import React, { useState, useEffect } from 'react'
import axios from 'axios'
import { baseURL } from '../utils/api'
import socket from '../services/socket'
import Chat from './Chat'

export default function Dashboard({ currentUser, token, setCurrentUser, setToken }) {
  const [users, setUsers] = useState([])
  const [selectedUser, setSelectedUser] = useState(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [onlineUsers, setOnlineUsers] = useState([])
  const [showSettings, setShowSettings] = useState(false)
  const [uploadFile, setUploadFile] = useState(null)
  const defaultProfilePic = 'https://cdn.pixabay.com/photo/2015/10/05/22/37/blank-profile-picture-973460_1280.png'

  const handleProfilePhotoUpload = async () => {
    if (!uploadFile) return;
    const formData = new FormData();
    formData.append('profilePic', uploadFile);

    try {
      const res = await axios.post(`${baseURL}/users/profile-photo`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        }
      });
      if (res.data.success) {
        setCurrentUser(res.data.user);
        localStorage.setItem('chat-user', JSON.stringify(res.data.user));
        setShowSettings(false);
        setUploadFile(null);
      }
    } catch (err) {
      console.error('Error uploading photo:', err);
    }
  }

  const getAllUsers = async () => {
    try {
      const res = await axios.get(`${baseURL}/users`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      setUsers(res.data)
    } catch (err) {
      console.error('Error fetching users:', err)
    }
  }

  useEffect(() => {
    getAllUsers()
    
    socket.emit('join', currentUser._id)
    
    socket.on('onlineUsers', (users) => {
      setOnlineUsers(users)
    })
    
    socket.on('userOffline', (userId) => {
      setOnlineUsers(prev => prev.filter(id => id !== userId))
    })

    // Listen for new messages to update sidebar (show unread count)
    socket.on('receiveMessage', (data) => {
      // Update users list to show unread indicator if needed
      console.log('New message received:', data)
    })
    
    return () => {
      socket.off('onlineUsers')
      socket.off('userOffline')
      socket.off('receiveMessage')
    }
  }, [])

  const handleLogout = () => {
    localStorage.removeItem('chat-token')
    localStorage.removeItem('chat-user')
    setCurrentUser(null)
    setToken(null)
  }

  const filteredUsers = users.filter(user =>
    user.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const isUserOnline = (userId) => onlineUsers.includes(userId)

  return (
    <div className="dashboard-container">
      <div className="sidebar">
        <div className="sidebar-header">
          <div className="app-title" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', width: '100%' }}>
            <h2>Live Chat App</h2>
            <span className="settings-icon" onClick={() => setShowSettings(true)}>⚙️</span>
          </div>
        </div>
        
        <div className="search-box">
          <input
            type="text"
            placeholder="Search users..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        
        <div className="users-list">
          {filteredUsers.map(user => (
            <div
              key={user._id}
              className={`user-item ${selectedUser?._id === user._id ? 'active' : ''}`}
              onClick={() => setSelectedUser(user)}
            >
              <img src={user.profilePic || defaultProfilePic} alt={user.name} className="avatar-sm" />
              <div className="user-details">
                <h4>{user.name}</h4>
                <span className={`status-dot ${isUserOnline(user._id) ? 'online' : 'offline'}`}>
                  {isUserOnline(user._id) ? 'Online' : 'Offline'}
                </span>
              </div>
            </div>
          ))}
        </div>
        
        <div className="sidebar-footer">
          <button onClick={handleLogout} className="logout-btn">Logout</button>
        </div>
      </div>
      
      <div className="chat-area">
        {selectedUser ? (
          <Chat
            currentUser={currentUser}
            selectedUser={selectedUser}
            token={token}
            isOnline={isUserOnline(selectedUser._id)}
          />
        ) : (
          <div className="no-chat">
            <h3>Select a user to start chatting</h3>
          </div>
        )}
      </div>

      {showSettings && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3>Settings</h3>
            <img 
              src={currentUser.profilePic || defaultProfilePic} 
              alt="Profile" 
              className="settings-avatar-preview" 
            />
            <h4 style={{ margin: '-10px 0 10px 0', fontSize: '18px', fontWeight: '600', color: '#1e293b' }}>
              {currentUser.name}
            </h4>
            <input 
              type="file" 
              accept="image/*"
              className="file-input"
              onChange={(e) => setUploadFile(e.target.files[0])}
            />
            <div className="modal-actions">
              <button className="close-btn" onClick={() => { setShowSettings(false); setUploadFile(null); }}>Cancel</button>
              <button className="save-btn" onClick={handleProfilePhotoUpload} disabled={!uploadFile}>Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
import React, { useState, useEffect } from 'react';
import Sidebar from './Sidebar';
import Header from './Header';
import { connectWebSocket, disconnectWebSocket } from '../../services/websocket';
import { useAuth } from '../../context/AuthContext';

export default function AppLayout({ title, children }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [newNotification, setNewNotification] = useState(null);
  const { user } = useAuth();

  useEffect(() => {
    if (user?.email) {
      connectWebSocket(user.email, (notification) => {
        setNewNotification(notification);
      });
    }
    return () => disconnectWebSocket();
  }, [user]);

  return (
    <div className="app-layout">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-content">
        <Header title={title} onMenuClick={() => setSidebarOpen(o => !o)} newNotification={newNotification} />
        <main className="page-content">
          {children}
        </main>
      </div>
    </div>
  );
}
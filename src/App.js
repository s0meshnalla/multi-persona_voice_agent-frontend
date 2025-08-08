import React, { useState, useEffect } from 'react';
import Chat from './components/Chat';
import AgentIndicator from './components/AgentIndicator';
import './App.css';

function App() {
  const [sessionId, setSessionId] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [agentStatus, setAgentStatus] = useState({});

  useEffect(() => {
    initializeSession();
  }, []);

  const initializeSession = async () => {
    try {
      const response = await fetch('http://localhost:5000/api/start-conversation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });

      const data = await response.json();

      if (data.success) {
        setSessionId(data.session_id);
        setIsConnected(true);
      }
    } catch (error) {
      console.error('Failed to initialize session:', error);
    }
  };

  return (
    <div className="App">
      <header className="app-header">
        <h1>🎭 AI Panel Discussion</h1>
        <div className="connection-status">
          {isConnected ? (
            <span className="status-connected">● Connected</span>
          ) : (
            <span className="status-disconnected">● Disconnected</span>
          )}
        </div>
      </header>

      <div className="app-content">
        <div className="main-chat">
          {sessionId && (
            <Chat
              sessionId={sessionId}
              onAgentStatusUpdate={setAgentStatus}
            />
          )}
        </div>

        <div className="agent-panel">
          <h3>Panel Members</h3>
          <AgentIndicator
            name="Realist"
            status={agentStatus.realist || { active: false, confidence: 0 }}
            description="Practical, grounded advice"
          />
          <AgentIndicator
            name="Optimist"
            status={agentStatus.optimist || { active: false, confidence: 0 }}
            description="Opportunities and positive perspectives"
          />
          <AgentIndicator
            name="Expert"
            status={agentStatus.expert || { active: false, confidence: 0 }}
            description="Technical insights and data"
          />
        </div>
      </div>
    </div>
  );
}

export default App;

import React from 'react';

function ConversationHistory({ messages }) {
    const formatMessage = (content) => {
        // Convert markdown-style formatting to HTML
        return content
            .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
            .replace(/\*(.*?)\*/g, '<em>$1</em>')
            .replace(/\n/g, '<br>');
    };

    const getMessageIcon = (role, agents) => {
        if (role === 'user') return '👤';
        if (role === 'error') return '⚠️';
        if (agents && agents.includes('realist')) return '🎯';
        if (agents && agents.includes('optimist')) return '✨';
        if (agents && agents.includes('expert')) return '🔬';
        return '🎭';
    };

    return (
        <div className="conversation-history">
            {messages.map((message, index) => (
                <div
                    key={index}
                    className={`message ${message.role}`}
                >
                    <div className="message-header">
                        <span className="message-icon">
                            {getMessageIcon(message.role, message.agents)}
                        </span>
                        <span className="message-sender">
                            {message.role === 'user' ? 'You' :
                                message.role === 'error' ? 'System' : 'Panel'}
                        </span>
                        <span className="message-time">
                            {new Date(message.timestamp).toLocaleTimeString()}
                        </span>
                    </div>

                    <div
                        className="message-content"
                        dangerouslySetInnerHTML={{
                            __html: formatMessage(message.content)
                        }}
                    />

                    {message.agents && message.agents.length > 1 && (
                        <div className="participating-agents">
                            <small>
                                Contributing: {message.agents.map(agent => agent.charAt(0).toUpperCase() + agent.slice(1)).join(', ')}
                            </small>
                        </div>
                    )}
                </div>
            ))}
        </div>
    );
}

export default ConversationHistory;

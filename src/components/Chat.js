import React, { useState, useEffect, useRef } from 'react';
import ConversationHistory from './ConversationHistory';
import VoiceInput from './VoiceInput';
import VoiceOutput from './VoiceOutput';
import PanelMembers from './PanelMembers'; // Your existing component

function Chat({ sessionId, onAgentStatusUpdate }) {
    const [messages, setMessages] = useState([]);
    const [input, setInput] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [voiceEnabled, setVoiceEnabled] = useState(false);
    const [autoSpeak, setAutoSpeak] = useState(true);

    // Simple agent selection
    const [selectedAgent, setSelectedAgent] = useState(null);

    // Voice and handoff states
    const [currentSpeechText, setCurrentSpeechText] = useState('');
    const [shouldSpeak, setShouldSpeak] = useState(false);
    const [currentAgent, setCurrentAgent] = useState('panel');
    const [pendingHandoff, setPendingHandoff] = useState(null);
    const [isHandoffInProgress, setIsHandoffInProgress] = useState(false);

    const messagesEndRef = useRef(null);
    const inputRef = useRef(null);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    useEffect(() => {
        if (sessionId) {
            const welcomeMessage = {
                role: 'panel',
                content: `**System**: Hi! I'm here with my colleagues to discuss any topic you'd like. Click any panel member above to have them respond specifically, or just ask your question for automatic selection.

What would you like us to explore together?`,
                timestamp: new Date().toISOString(),
                agents: ['system'],
                id: Date.now()
            };

            setMessages([welcomeMessage]);
        }
    }, [sessionId]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    // Handle agent selection from panel members
    const handleAgentSelection = async (agentId) => {        if (!sessionId) {
            console.error('No session ID for agent selection');
            return;
        }

        console.log('Selecting agent:', agentId, 'for session:', sessionId);

        try {
            const response = await fetch('http://localhost:5000/api/select-agent', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include',
                body: JSON.stringify({
                    session_id: sessionId,
                    agent: agentId
                })
            });

            console.log('Agent selection response status:', response.status);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const data = await response.json();
            console.log('Agent selection response:', data);

            if (data.success) {
                setSelectedAgent(agentId);

                // Brief visual feedback
                setTimeout(() => {
                    setSelectedAgent(null);
                }, 3000);

                console.log(`✅ ${agentId} Agent will respond to next message`);
            } else {
                console.error('Agent selection failed:', data.error);
            }
        } catch (error) {
            console.error('Error selecting agent:', error);
        }
    };

    const sendMessage = async (messageText = input) => {
        if (!messageText.trim() || isLoading || isHandoffInProgress) return;

        // Validate session ID before sending
        if (!sessionId) {
            console.error('No session ID available');
            const errorMessage = {
                role: 'error',
                content: 'Session not initialized. Please refresh the page.',
                timestamp: new Date().toISOString(),
                id: Date.now()
            };
            setMessages(prev => [...prev, errorMessage]);
            return;
        }

        const userMessage = {
            role: 'user',
            content: messageText.trim(),
            timestamp: new Date().toISOString(),
            id: Date.now()
        };

        setMessages(prev => [...prev, userMessage]);
        setInput('');
        setIsLoading(true);

        // Debug logging
        console.log('Sending message:', {
            session_id: sessionId,
            message: userMessage.content,
            messageLength: userMessage.content.length
        });

        try {
            const response = await fetch('http://localhost:5000/api/send-message', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                credentials: 'include', // Include credentials for session handling
                body: JSON.stringify({
                    session_id: sessionId,
                    message: userMessage.content
                })
            });

            const data = await response.json();

            // Debug logging
            console.log('Response status:', response.status);
            console.log('Response data:', data);

            if (data.success) {
                const panelMessage = {
                    role: 'panel',
                    content: data.response,
                    timestamp: new Date().toISOString(),
                    agents: data.agents || ['panel'],
                    confidence: data.confidence,
                    id: Date.now(),
                    turn_id: data.turn_id,
                    needs_handoff: data.needs_handoff,
                    handoff_agent: data.handoff_agent,
                    agent_name: data.agent_name,
                    used_search: data.used_search
                };

                if (voiceEnabled && autoSpeak) {
                    const speakingMessage = {
                        ...panelMessage,
                        content: '',
                        is_speaking: true,
                        full_content: data.response
                    };

                    setMessages(prev => [...prev, speakingMessage]);

                    setCurrentSpeechText(data.response);
                    setCurrentAgent(data.agent_name || (data.agents && data.agents[0]) || 'panel');
                    setShouldSpeak(true);

                    if (data.needs_handoff) {
                        setPendingHandoff({
                            turn_id: data.turn_id,
                            handoff_agent: data.handoff_agent,
                            message_id: panelMessage.id
                        });
                    }
                } else {
                    setMessages(prev => [...prev, panelMessage]);

                    if (data.needs_handoff) {
                        handleHandoff(data.turn_id, data.handoff_agent);
                    }
                }

                if (onAgentStatusUpdate) {
                    onAgentStatusUpdate(data.confidence);
                }
            } else {
                console.error('Backend error:', data.error);
                const errorMessage = {
                    role: 'error',
                    content: `Error: ${data.error || 'Unknown error occurred'}`,
                    timestamp: new Date().toISOString(),
                    id: Date.now()
                };
                setMessages(prev => [...prev, errorMessage]);
            }
        } catch (error) {
            console.error('Network/Parse error:', error);
            const errorMessage = {
                role: 'error',
                content: `Connection error: ${error.message}. Please check if the backend server is running.`,
                timestamp: new Date().toISOString(),
                id: Date.now()
            };
            setMessages(prev => [...prev, errorMessage]);
        } finally {
            setIsLoading(false);
            inputRef.current?.focus();
        }
    };

    const handleSpeakComplete = async () => {
        setShouldSpeak(false);

        setMessages(prev => prev.map(msg => {
            if (msg.is_speaking && msg.full_content) {
                return {
                    ...msg,
                    content: msg.full_content,
                    is_speaking: false
                };
            }
            return msg;
        }));

        if (pendingHandoff && !isHandoffInProgress) {
            setIsHandoffInProgress(true);

            setTimeout(() => {
                handleHandoff(pendingHandoff.turn_id, pendingHandoff.handoff_agent);
            }, 1500);
        }
    };

    const handleHandoff = async (turnId, handoffAgent) => {
        if (!handoffAgent) {
            setIsHandoffInProgress(false);
            setPendingHandoff(null);
            return;
        }

        try {
            const response = await fetch('http://localhost:5000/api/continue-conversation', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    session_id: sessionId,
                    turn_id: turnId
                })
            });

            const data = await response.json();

            if (data.success && data.response) {
                const handoffMessage = {
                    role: 'panel',
                    content: voiceEnabled && autoSpeak ? '' : data.response,
                    timestamp: new Date().toISOString(),
                    agents: data.agents || [handoffAgent],
                    confidence: data.confidence,
                    id: Date.now(),
                    is_handoff: true,
                    is_speaking: voiceEnabled && autoSpeak,
                    full_content: data.response,
                    agent_name: data.agent_name || handoffAgent,
                    used_search: data.used_search
                };

                setMessages(prev => [...prev, handoffMessage]);

                if (voiceEnabled && autoSpeak) {
                    setCurrentSpeechText(data.response);
                    setCurrentAgent(data.agent_name || handoffAgent);
                    setShouldSpeak(true);

                    if (data.needs_handoff) {
                        setPendingHandoff({
                            turn_id: turnId,
                            handoff_agent: data.handoff_agent,
                            message_id: handoffMessage.id
                        });
                    } else {
                        setPendingHandoff(null);
                    }
                }
            }
        } catch (error) {
            console.error('Error handling handoff:', error);
        } finally {
            if (!voiceEnabled || !autoSpeak) {
                setIsHandoffInProgress(false);
                setPendingHandoff(null);
            }
        }
    };

    const handleVoiceTranscript = (transcript) => {
        sendMessage(transcript);
    };

    const handleKeyPress = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const toggleVoice = () => {
        const newVoiceState = !voiceEnabled;
        setVoiceEnabled(newVoiceState);

        if (!newVoiceState && speechSynthesis.speaking) {
            speechSynthesis.cancel();
            setShouldSpeak(false);

            setMessages(prev => prev.map(msg => {
                if (msg.is_speaking && msg.full_content) {
                    return {
                        ...msg,
                        content: msg.full_content,
                        is_speaking: false
                    };
                }
                return msg;
            }));
        }
    };

    return (
        <div className="chat-container">
            {/* Your existing Panel Members component - now clickable */}
            <PanelMembers
                selectedAgent={selectedAgent}
                onSelectAgent={handleAgentSelection}
                disabled={isLoading || isHandoffInProgress}
            />

            {/* Voice Output */}
            {voiceEnabled && (
                <VoiceOutput
                    text={currentSpeechText}
                    shouldSpeak={shouldSpeak}
                    onSpeakComplete={handleSpeakComplete}
                    agentName={currentAgent}
                    autoSpeak={autoSpeak}
                />
            )}

            <div className="messages-container">
                <ConversationHistory messages={messages} />
                {(isLoading || isHandoffInProgress) && (
                    <div className="loading-indicator">
                        <div className="typing-animation">
                            <span></span><span></span><span></span>
                        </div>
                        <span>
                            {isLoading ? 'Panel is thinking...' :
                                isHandoffInProgress ? `Bringing in ${pendingHandoff?.handoff_agent}...` :
                                    'Processing...'}
                        </span>
                    </div>
                )}
                <div ref={messagesEndRef} />
            </div>

            {/* Simplified Input with Voice Controls */}
            <div className="input-container">
                <div className="input-row">
                    <textarea
                        ref={inputRef}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyPress={handleKeyPress}
                        placeholder={
                            selectedAgent
                                ? `${selectedAgent.charAt(0).toUpperCase() + selectedAgent.slice(1)} will respond...`
                                : "Ask the panel anything..."
                        }
                        disabled={isLoading || isHandoffInProgress}
                        rows={2}
                        className="message-input"
                    />

                    <div className="input-buttons">
                        {voiceEnabled && (
                            <VoiceInput
                                onTranscript={handleVoiceTranscript}
                                disabled={isLoading || isHandoffInProgress}
                            />
                        )}

                        <button
                            onClick={toggleVoice}
                            className={`voice-toggle ${voiceEnabled ? 'enabled' : ''}`}
                            title={voiceEnabled ? "Disable voice" : "Enable voice"}
                        >
                            {voiceEnabled ? '🔊' : '🔇'}
                        </button>

                        {voiceEnabled && (
                            <label className="auto-speak">
                                <input
                                    type="checkbox"
                                    checked={autoSpeak}
                                    onChange={(e) => setAutoSpeak(e.target.checked)}
                                />
                                🎵
                            </label>
                        )}

                        <button
                            onClick={() => sendMessage()}
                            disabled={isLoading || !input.trim() || isHandoffInProgress}
                            className="send-button"
                        >
                            {isLoading || isHandoffInProgress ? '⏳' : '📤'}
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default Chat;

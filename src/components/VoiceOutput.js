import React, { useState, useEffect, useRef } from 'react';

const VoiceOutput = ({
    text,
    shouldSpeak,
    onSpeakComplete,
    agentName = 'panel',
    autoSpeak = true
}) => {
    const [isSpeaking, setIsSpeaking] = useState(false);
    const [isSupported, setIsSupported] = useState(false);
    const [voices, setVoices] = useState([]);
    const utteranceRef = useRef(null);

    // Check browser support and load voices
    useEffect(() => {
        if ('speechSynthesis' in window) {
            setIsSupported(true);

            const loadVoices = () => {
                const availableVoices = speechSynthesis.getVoices();
                setVoices(availableVoices);
                console.log('🔊 Available voices:', availableVoices.length);
            };

            // Load voices immediately and on change
            loadVoices();
            speechSynthesis.onvoiceschanged = loadVoices;

            return () => {
                speechSynthesis.onvoiceschanged = null;
            };
        } else {
            console.warn('❌ SpeechSynthesis not supported in this browser');
            setIsSupported(false);
        }
    }, []);

    // Speak when shouldSpeak changes to true
    useEffect(() => {
        if (shouldSpeak && text && autoSpeak && isSupported) {
            speak(text);
        }
    }, [shouldSpeak, text, autoSpeak, isSupported]);

    const getVoiceForAgent = (agentName) => {
        if (!voices.length) return null;

        const voicePreferences = {
            'realist': {
                patterns: ['david', 'alex', 'tom', 'male'],
                pitch: 0.8,
                rate: 0.9
            },
            'optimist': {
                patterns: ['samantha', 'victoria', 'susan', 'female'],
                pitch: 1.2,
                rate: 1.1
            },
            'expert': {
                patterns: ['daniel', 'mark', 'male'],
                pitch: 0.9,
                rate: 0.8
            },
            'panel': {
                patterns: ['google', 'microsoft', 'default'],
                pitch: 1.0,
                rate: 1.0
            }
        };

        const preference = voicePreferences[agentName.toLowerCase()] || voicePreferences.panel;

        // Try to find voice matching patterns
        let selectedVoice = null;
        for (const pattern of preference.patterns) {
            selectedVoice = voices.find(voice =>
                voice.name.toLowerCase().includes(pattern.toLowerCase()) &&
                voice.lang.startsWith('en')
            );
            if (selectedVoice) break;
        }

        // Fallback to any English voice
        if (!selectedVoice) {
            selectedVoice = voices.find(voice => voice.lang.startsWith('en'));
        }

        // Final fallback
        if (!selectedVoice) {
            selectedVoice = voices[0];
        }

        return { voice: selectedVoice, ...preference };
    };

    const speak = (textToSpeak) => {
        if (!isSupported || isSpeaking) return;

        // Cancel any ongoing speech
        speechSynthesis.cancel();

        // Clean text for better speech
        const cleanText = textToSpeak
            .replace(/\*\*(.*?)\*\*/g, '$1')  // Remove markdown bold
            .replace(/\*(.*?)\*/g, '$1')     // Remove markdown italic
            .replace(/#{1,6}\s/g, '')        // Remove markdown headers
            .replace(/\n+/g, '. ')           // Replace newlines with pauses
            .replace(/([.!?])\s*([A-Z])/g, '$1 $2')  // Add pauses between sentences
            .trim();

        if (!cleanText) {
            console.warn('⚠️ No text to speak');
            if (onSpeakComplete) onSpeakComplete();
            return;
        }

        console.log('🔊 Starting to speak:', cleanText.substring(0, 50) + '...');

        const utterance = new SpeechSynthesisUtterance(cleanText);
        utteranceRef.current = utterance;

        // Configure voice based on agent
        const voiceConfig = getVoiceForAgent(agentName);
        if (voiceConfig && voiceConfig.voice) {
            utterance.voice = voiceConfig.voice;
            utterance.pitch = voiceConfig.pitch;
            utterance.rate = voiceConfig.rate;
            console.log(`🎭 Using voice: ${voiceConfig.voice.name} for ${agentName}`);
        }

        // Set reasonable defaults
        utterance.volume = 0.8;
        utterance.lang = 'en-US';

        // Event handlers
        utterance.onstart = () => {
            console.log('🔊 Speech started');
            setIsSpeaking(true);
        };

        utterance.onend = () => {
            console.log('🔇 Speech ended');
            setIsSpeaking(false);
            if (onSpeakComplete) onSpeakComplete();
        };

        utterance.onerror = (event) => {
            console.error('❌ Speech error:', event.error);
            setIsSpeaking(false);
            if (onSpeakComplete) onSpeakComplete();
        };

        utterance.onpause = () => {
            console.log('⏸️ Speech paused');
        };

        utterance.onresume = () => {
            console.log('▶️ Speech resumed');
        };

        // Start speaking
        try {
            speechSynthesis.speak(utterance);
        } catch (error) {
            console.error('❌ Failed to start speech:', error);
            setIsSpeaking(false);
            if (onSpeakComplete) onSpeakComplete();
        }
    };

    const stopSpeaking = () => {
        if (speechSynthesis.speaking) {
            console.log('🛑 Stopping speech');
            speechSynthesis.cancel();
            setIsSpeaking(false);
            if (onSpeakComplete) onSpeakComplete();
        }
    };

    const pauseResumeSpeaking = () => {
        if (speechSynthesis.speaking) {
            if (speechSynthesis.paused) {
                speechSynthesis.resume();
            } else {
                speechSynthesis.pause();
            }
        }
    };

    // Don't render if not supported
    if (!isSupported) {
        return (
            <div className="voice-output-unsupported">
                <small>🔇 Text-to-speech not supported in this browser</small>
            </div>
        );
    }

    return (
        <div className="voice-output">
            {isSpeaking && (
                <div className="speaking-controls">
                    <div className="speaking-indicator">
                        <span className="speaking-animation">🔊</span>
                        <span>Speaking as {agentName.charAt(0).toUpperCase() + agentName.slice(1)}...</span>
                    </div>

                    <div className="speaking-buttons">
                        <button
                            onClick={pauseResumeSpeaking}
                            className="voice-control-btn pause-btn"
                            title={speechSynthesis.paused ? "Resume" : "Pause"}
                        >
                            {speechSynthesis.paused ? '▶️' : '⏸️'}
                        </button>

                        <button
                            onClick={stopSpeaking}
                            className="voice-control-btn stop-btn"
                            title="Stop speaking"
                        >
                            🛑
                        </button>
                    </div>
                </div>
            )}

            {/* Manual speak button when not auto-speaking */}
            {!autoSpeak && text && !isSpeaking && (
                <button
                    onClick={() => speak(text)}
                    className="manual-speak-btn"
                    title="Click to speak this message"
                >
                    🔊 Speak Response
                </button>
            )}
        </div>
    );
};

export default VoiceOutput;

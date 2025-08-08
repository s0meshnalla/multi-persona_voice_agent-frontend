import React, { useState, useEffect, useRef } from 'react';

const VoiceInput = ({ onTranscript, disabled = false }) => {
    const recognitionRef = useRef(null);
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [isSupported, setIsSupported] = useState(false);
    const [error, setError] = useState('');
    const [permissionStatus, setPermissionStatus] = useState('checking');

    // Check browser support and permissions on mount
    useEffect(() => {
        const initializeVoiceInput = async () => {
            console.log('🔍 Checking voice support...');

            // Check browser support
            const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
            if (!SpeechRecognition) {
                setIsSupported(false);
                setError('Speech recognition not supported. Please use Chrome, Edge, or Safari.');
                setPermissionStatus('unsupported');
                return;
            }

            setIsSupported(true);
            console.log('✅ Speech recognition supported');

            // Check microphone permissions
            try {
                await navigator.mediaDevices.getUserMedia({ audio: true });
                setPermissionStatus('granted');
                console.log('✅ Microphone permission granted');
                initializeSpeechRecognition();
            } catch (err) {
                setPermissionStatus('denied');
                setError('Microphone access required. Please allow microphone access and refresh.');
                console.error('❌ Microphone permission denied:', err);
            }
        };

        initializeVoiceInput();
    }, []);

    const initializeSpeechRecognition = () => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        // Configure recognition
        recognition.continuous = true;  // Keep listening until stopped
        recognition.interimResults = true;  // Show real-time results
        recognition.lang = 'en-US';
        recognition.maxAlternatives = 1;

        // Event handlers
        recognition.onstart = () => {
            console.log('🎤 Recording started');
            setIsListening(true);
            setError('');
        };

        recognition.onresult = (event) => {
            let interimTranscript = '';
            let finalTranscript = '';

            for (let i = event.resultIndex; i < event.results.length; i++) {
                const result = event.results[i];
                if (result.isFinal) {
                    finalTranscript += result[0].transcript + ' ';
                } else {
                    interimTranscript += result[0].transcript;
                }
            }

            // Update transcript (keep previous + new)
            const currentTranscript = transcript + finalTranscript;
            setTranscript(currentTranscript + interimTranscript);

            console.log('📝 Transcript updated:', currentTranscript + interimTranscript);
        };

        recognition.onerror = (event) => {
            console.error('🚫 Speech recognition error:', event.error);
            setIsListening(false);

            switch (event.error) {
                case 'no-speech':
                    setError('No speech detected. Try speaking louder.');
                    break;
                case 'audio-capture':
                    setError('Microphone not found. Check your microphone.');
                    break;
                case 'not-allowed':
                    setError('Microphone access denied. Please allow and refresh.');
                    setPermissionStatus('denied');
                    break;
                case 'network':
                    setError('Network error. Check your internet connection.');
                    break;
                default:
                    setError(`Recognition error: ${event.error}`);
            }
        };

        recognition.onend = () => {
            console.log('🛑 Recording ended');
            setIsListening(false);
        };

        recognitionRef.current = recognition;
    };

    const startRecording = () => {
        if (!recognitionRef.current || isListening || disabled) return;

        try {
            setTranscript(''); // Clear previous transcript
            setError('');
            recognitionRef.current.start();
            console.log('🚀 Starting recording...');
        } catch (error) {
            console.error('Error starting recording:', error);
            setError('Failed to start recording. Please try again.');
        }
    };

    const stopRecording = () => {
        if (!recognitionRef.current || !isListening) return;

        try {
            recognitionRef.current.stop();
            console.log('⏹️ Stopping recording...');
        } catch (error) {
            console.error('Error stopping recording:', error);
        }
    };

    const sendTranscript = () => {
        if (!transcript.trim() || !onTranscript) return;

        console.log('📤 Sending transcript:', transcript.trim());
        onTranscript(transcript.trim());
        setTranscript(''); // Clear after sending
    };

    const clearTranscript = () => {
        setTranscript('');
        setError('');
    };

    // Render different states
    if (permissionStatus === 'unsupported') {
        return (
            <div className="voice-input-container">
                <div className="voice-error">
                    ⚠️ Voice input not supported in this browser. Please use Chrome, Edge, or Safari.
                </div>
            </div>
        );
    }

    if (permissionStatus === 'denied') {
        return (
            <div className="voice-input-container">
                <div className="voice-error">
                    🎤 Microphone access required
                    <br />
                    <small>{error}</small>
                    <br />
                    <button
                        onClick={() => window.location.reload()}
                        className="retry-button"
                    >
                        Refresh & Retry
                    </button>
                </div>
            </div>
        );
    }

    if (permissionStatus === 'checking') {
        return (
            <div className="voice-input-container">
                <div className="voice-loading">
                    🔍 Checking microphone access...
                </div>
            </div>
        );
    }

    return (
        <div className="voice-input-container">
            {/* Control Buttons */}
            <div className="voice-buttons">
                <button
                    onClick={startRecording}
                    disabled={isListening || disabled}
                    className={`voice-btn start-btn ${isListening ? 'disabled' : ''}`}
                >
                    🎤 Start Recording
                </button>

                <button
                    onClick={stopRecording}
                    disabled={!isListening || disabled}
                    className={`voice-btn stop-btn ${!isListening ? 'disabled' : ''}`}
                >
                    ⏹️ Stop Recording
                </button>

                <button
                    onClick={sendTranscript}
                    disabled={!transcript.trim() || disabled}
                    className={`voice-btn send-btn ${!transcript.trim() ? 'disabled' : ''}`}
                >
                    📤 Send
                </button>

                <button
                    onClick={clearTranscript}
                    disabled={!transcript.trim() || disabled}
                    className={`voice-btn clear-btn ${!transcript.trim() ? 'disabled' : ''}`}
                >
                    🗑️ Clear
                </button>
            </div>

            {/* Status Indicator */}
            {isListening && (
                <div className="recording-status">
                    <span className="recording-pulse">🔴</span>
                    <span>Recording... Speak now!</span>
                </div>
            )}

            {/* Transcript Display */}
            {transcript && (
                <div className="transcript-display">
                    <strong>Transcript:</strong>
                    <div className="transcript-text">{transcript}</div>
                </div>
            )}

            {/* Error Display */}
            {error && (
                <div className="voice-error">
                    ⚠️ {error}
                </div>
            )}

            {/* Debug Info */}
            <div className="voice-debug">
                <small>
                    Status: {permissionStatus} |
                    Listening: {isListening ? 'Yes' : 'No'} |
                    Text Length: {transcript.length}
                </small>
            </div>
        </div>
    );
};

export default VoiceInput;

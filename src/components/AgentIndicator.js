import React from 'react';

function AgentIndicator({ name, status, description }) {
    const getConfidenceColor = (confidence) => {
        if (confidence > 0.7) return '#4CAF50'; // Green
        if (confidence > 0.4) return '#FF9800'; // Orange
        return '#F44336'; // Red
    };

    const getStatusIcon = (active, confidence) => {
        if (!active) return '⚫';
        if (confidence > 0.7) return '🟢';
        if (confidence > 0.4) return '🟡';
        return '🔴';
    };

    return (
        <div className="agent-indicator">
            <div className="agent-header">
                <span className="agent-icon">
                    {getStatusIcon(status.active, status.confidence)}
                </span>
                <h4 className="agent-name">{name}</h4>
            </div>

            <p className="agent-description">{description}</p>

            {status.active && (
                <div className="confidence-meter">
                    <div className="confidence-label">Confidence</div>
                    <div className="confidence-bar">
                        <div
                            className="confidence-fill"
                            style={{
                                width: `${status.confidence * 100}%`,
                                backgroundColor: getConfidenceColor(status.confidence)
                            }}
                        />
                    </div>
                    <span className="confidence-value">
                        {Math.round(status.confidence * 100)}%
                    </span>
                </div>
            )}
        </div>
    );
}

export default AgentIndicator;

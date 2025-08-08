import React from 'react';

function PanelMembers({ selectedAgent, onSelectAgent, disabled = false }) {
    const members = [
        {
            id: 'optimist',
            name: 'Optimist',
            icon: '✨',
            role: 'Opportunities & Encouragement',
            active: true,
            confidence: 0
        },
        {
            id: 'realist',
            name: 'Realist',
            icon: '🎯',
            role: 'Practical Guidance',
            active: true,
            confidence: 0
        },
        {
            id: 'expert',
            name: 'Expert',
            icon: '📊',
            role: 'Data & Research',
            active: true,
            confidence: 0
        }
    ];

    const handleMemberClick = (memberId) => {
        if (!disabled && onSelectAgent) {
            onSelectAgent(memberId);
        }
    };

    return (
        <div className="panel-members">
            {members.map(member => (
                <button
                    key={member.id}
                    type="button"
                    className={`panel-member ${member.id} ${selectedAgent === member.id ? 'selected' : ''} ${disabled ? 'disabled' : ''}`}
                    onClick={() => handleMemberClick(member.id)}
                    disabled={disabled}
                    title={`Click to have ${member.name} respond`}
                >
                    <div className="member-avatar">
                        <span className="member-icon">{member.icon}</span>
                    </div>
                    <div className="member-info">
                        <div className="member-name">{member.name}</div>
                        <div className="member-role">{member.role}</div>
                    </div>
                    {selectedAgent === member.id && (
                        <div className="selection-indicator">✓</div>
                    )}
                </button>
            ))}
        </div>
    );
}

export default PanelMembers;

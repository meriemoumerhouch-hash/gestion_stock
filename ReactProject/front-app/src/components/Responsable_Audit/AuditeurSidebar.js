import React, { useState } from 'react';
import '../common/Sidebar/Sidebar.css';

const AuditeurSidebar = ({ activeSection, onSectionChange }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);

    const menuItems = [
        { key: 'dashboard', icon: '📊', label: 'Tableau de Bord' },
        { key: 'inventaires', icon: '📝', label: 'Inventaires Planifiés' },
        { key: 'comptages', icon: '🔢', label: 'Comptages' },
        { key: 'historique-actions', icon: '📋', label: 'Historique Actions' },
        { key: 'alertes-automatiques', icon: '⚠️', label: 'Alertes Automatiques' },
        { key: 'stocks-calcules', icon: '🧮', label: 'Stocks Calculés' },
    ];

    return (
        <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
            <div className="sidebar-header">
                {!isCollapsed && <h3>👨‍💼 Auditeur</h3>}
                <button 
                    className="toggle-btn"
                    onClick={() => setIsCollapsed(!isCollapsed)}
                    title={isCollapsed ? 'Développer' : 'Réduire'}
                >
                    {isCollapsed ? '→' : '←'}
                </button>
            </div>

            <nav className="sidebar-nav">
                {menuItems.map(item => (
                    <button
                        key={item.key}
                        className={`nav-item ${activeSection === item.key ? 'active' : ''}`}
                        onClick={() => onSectionChange(item.key)}
                        title={item.label}
                    >
                        <span className="nav-icon">{item.icon}</span>
                        {!isCollapsed && (
                            <span className="nav-label">
                                {item.label}
                            </span>
                        )}
                    </button>
                ))}
            </nav>
        </div>
    );
};

export default AuditeurSidebar;
import React, { useState } from 'react';
import '../common/Sidebar/Sidebar.css';

const ResponsableSidebar = ({ activeSection, onSectionChange }) => {
    const [isCollapsed, setIsCollapsed] = useState(false);

    const menuItems = [
        { key: 'dashboard', icon: '📊', label: 'Tableau de Bord' },
        { key: 'articles', icon: '📦', label: 'Articles' },
         { key: 'articles-analyse', icon: '🧪', label: 'Articles Analyse' }, 
        { key: 'lots', icon: '📋', label: 'Lots' },
        { key: 'emplacements', icon: '🏢', label: 'Emplacements' },
        { key: 'mouvements-entree', icon: '📥', label: 'Entrées Stock' },
        { key: 'sorties_internes', icon: '🔄', label: 'Sorties Internes' },
        { key: 'mouvements-sortie-externe', icon: '📤', label: 'Sorties Externes' },
        { key: 'inventaires', icon: '📝', label: 'Plannifier Inventaires' },
        { key: 'historique-abc', icon: '📈', label: 'Historique ABC' },
        { key: 'historique-actions', icon: '📜', label: 'Historique-actions' },
        { key: 'alertes-automatiques', icon: '⚠️', label: 'Alertes' },
        { key: 'stocks-calcules', icon: '🧮', label: 'Stocks Calculés' },
    ];

    return (
        <div className={`sidebar ${isCollapsed ? 'collapsed' : ''}`}>
            <div className="sidebar-header">
                {!isCollapsed && <h3>👑 Responsable Magasin</h3>}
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

export default ResponsableSidebar;
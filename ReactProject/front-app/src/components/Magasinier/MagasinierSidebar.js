// src/components/Magasinier/MagasinierSidebar.js
import React from 'react';
import './MagasinierSidebar.css';

const MagasinierSidebar = ({ activeSection, onSectionChange }) => {
    const menuItems = [
        { id: 'dashboard', label: 'Tableau de Bord', icon: '📊' },
        { id: 'articles', label: 'Articles', icon: '📦' }, // ← AJOUTEZ CETTE LIGNE
        { id: 'lots', label: 'Lots', icon: '📋' },
        { id: 'emplacements', label: 'Emplacements', icon: '🏢' },
        { id: 'mouvements-entree', label: 'Entrées Stock', icon: '📥' },
        { id: 'sorties_internes', label: 'Sorties Internes', icon: '🔄' },
        { id: 'mouvements-sortie-externe', label: 'Sorties Externes', icon: '📤' },
        { id: 'alertes-automatiques', label: 'Alertes', icon: '⚠️' },
        { id: 'stocks-calcules', label: 'Stocks Calculés', icon: '🧮' }, // ← AJOUTEZ CETTE LIGNE

    ];

    return (
        <div className="sidebar">
            <div className="sidebar-header">
                <h2>🧑‍💼 Magasinier</h2>
                <div className="role-indicator">Interface Opérationnelle</div>
            </div>

            <nav className="sidebar-nav">
                {menuItems.map((item) => (
                    <button
                        key={item.id}
                        className={`nav-item ${activeSection === item.id ? 'active' : ''}`}
                        onClick={() => onSectionChange(item.id)}
                    >
                        <span className="nav-icon">{item.icon}</span>
                        <span className="nav-label">{item.label}</span>
                    </button>
                ))}
            </nav>

            <div className="sidebar-footer">
                <div className="footer-info">
                    <span>Version Magasinier</span>
                    <small>Gestion quotidienne</small>
                </div>
            </div>
        </div>
    );
};

export default MagasinierSidebar;
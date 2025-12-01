import React from 'react';
import ResponsableSidebar from '../../Responsable/ResponsableSidebar';
import MagasinierSidebar from '../../Magasinier/MagasinierSidebar';
import AuditeurSidebar from '../../Responsable_Audit/AuditeurSidebar';
import './Sidebar.css';

const Sidebar = ({ activeSection, onSectionChange, userRole }) => {
    console.log('🔍 [SIDEBAR DEBUG] UserRole reçu:', userRole);
    console.log('🔍 [SIDEBAR DEBUG] ActiveSection:', activeSection);
    
    const renderSidebarByRole = () => {
        const normalizedRole = userRole?.toLowerCase().trim();
        
        console.log('🔍 [SIDEBAR DEBUG] Rôle normalisé:', normalizedRole);
        console.log('🔍 [SIDEBAR DEBUG] Est magasinier?:', normalizedRole === 'magasinier' || normalizedRole === 'user');
        
        switch (normalizedRole) {
            case 'responsable_magasin':
            case 'responsable':
            case 'admin':
                console.log('🎯 Chargement ResponsableSidebar');
                return (
                    <ResponsableSidebar 
                        activeSection={activeSection}
                        onSectionChange={onSectionChange}
                    />
                );
            case 'magasinier':
            case 'stockiste':
            case 'user':
                console.log('🎯 Chargement MagasinierSidebar');
                return (
                    <MagasinierSidebar 
                        activeSection={activeSection}
                        onSectionChange={onSectionChange}
                    />
                );
            case 'responsable_audit':  // ⬅️ CHANGÉ EN MINUSCULES
            case 'auditeur':
                console.log('🎯 Chargement AuditeurSidebar');
                return (
                    <AuditeurSidebar 
                        activeSection={activeSection}
                        onSectionChange={onSectionChange}
                    />
                );
            default:
                console.warn('⚠️ Rôle non reconnu:', userRole, 'Normalisé:', normalizedRole);
                return (
                    <div className="sidebar">
                        <div className="sidebar-header">
                            <h3>🏭 Gestion Stock</h3>
                        </div>
                        <nav className="sidebar-nav">
                            <p style={{ color: '#fff', padding: '1rem', textAlign: 'center', fontSize: '0.9rem' }}>
                                Rôle: {userRole || 'Non défini'} (Normalisé: {normalizedRole})
                            </p>
                            {/* Menu de secours */}
                            <button
                                className="nav-item active"
                                onClick={() => onSectionChange('dashboard')}
                            >
                                <span className="nav-icon">📊</span>
                                <span className="nav-label">Tableau de Bord</span>
                            </button>
                            <button
                                className="nav-item"
                                onClick={() => onSectionChange('articles')}
                            >
                                <span className="nav-icon">📦</span>
                                <span className="nav-label">Articles</span>
                            </button>
                        </nav>
                    </div>
                );
        }
    };

    return renderSidebarByRole();
};

export default Sidebar;
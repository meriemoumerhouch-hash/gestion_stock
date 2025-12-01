import React, { useState, useEffect } from 'react';
import Login from './components/common/login/Login';
import Dashboard from './components/Responsable/Dashboard/Dashboard';
import Sidebar from './components/common/Sidebar/Sidebar';
import { authAPI } from './services/api';
import './App.css';
import ArticlesPage from './components/Responsable/Articles/ArticlesPage';
import LotsPage from './components/Responsable/Lots/LotsPage';
import MouvementsSortiePage from './components/Responsable/sortie_interne/MouvementsSortiePage';
import MouvementsSortieExternePage from './components/Responsable/MouvementsSortieExterne/MouvementsSortieExternePage';
import EmplacementsPage from './components/Responsable/Emplacements/EmplacementsPage';
import MouvementsEntreePage from './components/Responsable/MouvementsEntree/MouvementsEntreePage';
import AlertesAutomatiques from './components/Responsable/AlertesAutomatiques/AlertesAutomatiques';
import StocksCalculesList from './components/Responsable/StocksCalcules/StocksCalculesList';
import InventaireList from './components/Responsable/Inventaire/InventaireList';
import ComptageList from './components/Responsable/Comptage/ComptageList';
import DepreciationPage from './components/Responsable/Depreciation/DepreciationPage';
import ABCPage from './components/Responsable/Historique ABC/ABCPage';
import HistoriqueActionPage from './components/Responsable/Historique action/HistoriqueActionPage';
import MagasinierDashboard from './components/Magasinier/Dashboard/Dashboard';
import ArticlesAnalyse from './components/Responsable/Articles/ArticlesAnalyse';

function App() {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeSection, setActiveSection] = useState('dashboard');

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = () => {
        const savedUser = authAPI.getCurrentUser();
        console.log('🔍 Utilisateur sauvegardé:', savedUser);
        if (savedUser) {
            setUser(savedUser);
        }
        setLoading(false);
    };

    const handleLogin = (userData) => {
        console.log('🎉 handleLogin appelé avec:', userData);
        setUser(userData);
    };

    const handleLogout = () => {
        console.log('🚪 Déconnexion...');
        authAPI.logout();
        setUser(null);
        setActiveSection('dashboard');
    };

    const handleSectionChange = (section) => {
        console.log('📱 Changement de section:', section);
        setActiveSection(section);
    };

    const renderContent = () => {
        const normalizedRole = user?.role?.toLowerCase().trim();
        const isMagasinier = normalizedRole === 'magasinier' || normalizedRole === 'user';
        const isResponsableAudit = normalizedRole === 'responsable_audit' || normalizedRole === 'auditeur'; // ✅ CORRIGÉ
        
        console.log('🔍 Rôle détecté:', user?.role, 'isMagasinier:', isMagasinier, 'isResponsableAudit:', isResponsableAudit);

        // ✅ CORRECTION : CONTENU RESPONSABLE AUDIT (PLACÉ AVANT MAGASINIER)
        if (isResponsableAudit) {
            switch (activeSection) {
                case 'dashboard':
                    return <Dashboard />;
                case 'inventaires':
                    return <InventaireList role="audit" />;
                case 'comptages':
                    return <ComptageList role="audit" />;
                case 'historique-actions':
                    return <HistoriqueActionPage role="audit" />;
                case 'alertes-automatiques':
                    return <AlertesAutomatiques role="audit" />;
                case 'stocks-calcules':
                    return <StocksCalculesList role="audit" />;
                default:
                    return <Dashboard />;
            }
        }

        // 🎯 CONTENU MAGASINIER
        if (isMagasinier) {
            switch (activeSection) {
                case 'dashboard':
                    return <MagasinierDashboard />;
                case 'articles':
                    return <ArticlesPage />;
                case 'lots':
                    return <LotsPage mode="list" role="magasinier" />;
                case 'emplacements':
                    return <EmplacementsPage mode="list" role="magasinier" />;
                case 'mouvements-entree':
                    return <MouvementsEntreePage mode="list" role="magasinier" />;
                case 'sorties_internes':
                    return <MouvementsSortiePage role="magasinier" />;
                case 'mouvements-sortie-externe':
                    return <MouvementsSortieExternePage mode="list" role="magasinier" />;
                case 'alertes-automatiques':
                    return <AlertesAutomatiques role="magasinier" />;
                case 'stocks-calcules':
                    return <StocksCalculesList role="magasinier" />;
                default:
                    return <MagasinierDashboard />;
            }
        }

        // 🎯 CONTENU RESPONSABLE (existant)
        switch (activeSection) {
            case 'dashboard':
                return <Dashboard />;
            case 'articles':
                return <ArticlesPage />;
            case 'articles-analyse':
                return <ArticlesAnalyse />;     
            case 'lots':
                return <LotsPage mode="list" />;
            case 'lots-add':
                return <LotsPage mode="add" />;
            case 'lots-edit':
                return <LotsPage mode="edit" />;
            case 'sorties_internes':
                return <MouvementsSortiePage />;
            case 'mouvements-sortie-externe':
                return <MouvementsSortieExternePage mode="list" />;  
            case 'emplacements':
                return <EmplacementsPage mode="list" />;
            case 'emplacements-add':
                return <EmplacementsPage mode="add" />;
            case 'emplacements-edit':
                return <EmplacementsPage mode="edit" />;
            case 'emplacements-details':
                return <EmplacementsPage mode="details" />;
            case 'mouvements-entree':
                return <MouvementsEntreePage mode="list" />;
            case 'mouvements-entree-add':
                return <MouvementsEntreePage mode="add" />;
            case 'mouvements-entree-edit':
                return <MouvementsEntreePage mode="edit" />;
            case 'mouvements-entree-details':
                return <MouvementsEntreePage mode="details" />;
            case 'alertes-automatiques':
                return <AlertesAutomatiques />;
            case 'inventaires':
                return <InventaireList />;
            case 'stocks-calcules':
                return <StocksCalculesList />; 
            case 'comptages':
                return <ComptageList/>; 
            case 'depreciations':
                return <DepreciationPage/>;  
            case 'historique-abc':
                return <ABCPage/>;  
            case 'historique-actions': 
                return <HistoriqueActionPage />;
            default:
                return <Dashboard />;
        }
    };

    // Layout avec vrai Sidebar
    const Layout = ({ user, onLogout, activeSection, onSectionChange, children }) => {
        return (
            <div style={{ display: 'flex', height: '100vh' }}>
                {/* Sidebar commun avec routage par rôle */}
                <Sidebar 
                    activeSection={activeSection} 
                    onSectionChange={onSectionChange}
                    userRole={user?.role}
                />

                {/* Contenu principal */}
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', marginLeft: '250px' }}>
                    {/* Navbar simplifié */}
                    <header style={{ 
                        background: '#34495e', 
                        color: 'white', 
                        padding: '1rem 2rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
                    }}>
                        <h2 style={{ margin: 0, fontSize: '1.5rem' }}>Application Gestion Stock</h2>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span>👤 Connecté en tant que: <strong>{user?.name || user?.username || 'Utilisateur'}</strong></span>
                            <span style={{ 
                                background: user?.role?.toLowerCase().includes('audit') ? '#8e44ad' : '#27ae60', // ✅ COULEUR POUR AUDIT
                                padding: '0.25rem 0.75rem', 
                                borderRadius: '15px',
                                fontSize: '12px',
                                fontWeight: 'bold'
                            }}>
                                {user?.role || 'Responsable'}
                            </span>
                            <button 
                                onClick={onLogout}
                                style={{ 
                                    padding: '0.5rem 1rem',
                                    background: '#e74c3c',
                                    color: 'white',
                                    border: 'none',
                                    borderRadius: '5px',
                                    cursor: 'pointer',
                                    fontSize: '14px'
                                }}
                            >
                                🚪 Déconnexion
                            </button>
                        </div>
                    </header>

                    {/* Contenu */}
                    <main style={{ flex: 1, overflowY: 'auto', background: '#f8f9fa' }}>
                        {children}
                    </main>
                </div>
            </div>
        );
    };

    if (loading) {
        return (
            <div style={{ 
                display: 'flex', 
                justifyContent: 'center', 
                alignItems: 'center', 
                height: '100vh',
                flexDirection: 'column',
                background: '#f8f9fa'
            }}>
                <div style={{
                    width: '50px',
                    height: '50px',
                    border: '5px solid #f3f3f3',
                    borderTop: '5px solid #3498db',
                    borderRadius: '50%',
                    animation: 'spin 1s linear infinite'
                }}></div>
                <p style={{ marginTop: '1rem', color: '#666' }}>Chargement de l'application...</p>
                <style>
                    {`
                    @keyframes spin {
                        0% { transform: rotate(0deg); }
                        100% { transform: rotate(360deg); }
                    }
                    `}
                </style>
            </div>
        );
    }

    return (
        <div className="App">
            {user ? (
                <Layout 
                    user={user} 
                    onLogout={handleLogout}
                    activeSection={activeSection}
                    onSectionChange={handleSectionChange}
                >
                    {renderContent()}
                </Layout>
            ) : (
                <Login onLogin={handleLogin} />
            )}
        </div>
    );
}

export default App;
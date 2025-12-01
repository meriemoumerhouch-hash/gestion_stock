// src/components/Responsable/Stock/ABC/ABCPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './ABCPage.css';

const ABCPage = () => {
    const [historiqueABC, setHistoriqueABC] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    const API_URL = "http://127.0.0.1:8000/api";

    const getAuthToken = () => {
        return localStorage.getItem("access_token");
    };

    const fetchABCHistorique = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const token = getAuthToken();
            const response = await axios.get(`${API_URL}/abc-historique/`, { 
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setHistoriqueABC(response.data);
        } catch (err) {
            console.error('Erreur API Historique ABC:', err);
            setError(err.response?.data?.detail || err.message || "Erreur lors du chargement de l'historique ABC. Vérifiez la connexion à l'API.");
        } finally {
            setLoading(false);
        }
    }, []);
    
    useEffect(() => {
        fetchABCHistorique();
    }, [fetchABCHistorique]);

    const filteredHistorique = historiqueABC.filter(item => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();
        const articleName = item.article_nom || 'inconnu'; 
        
        return (
            String(item.id_historique).includes(lowerCaseSearchTerm) ||
            articleName.toLowerCase().includes(lowerCaseSearchTerm) ||
            item.ancienne_classe.toLowerCase().includes(lowerCaseSearchTerm) ||
            item.nouvelle_classe.toLowerCase().includes(lowerCaseSearchTerm)
        );
    });

    const getClassGradient = (classe) => {
        if (classe === 'A') return 'linear-gradient(135deg, #e74c3c, #c0392b)';
        if (classe === 'B') return 'linear-gradient(135deg, #f39c12, #e67e22)';
        if (classe === 'C') return 'linear-gradient(135deg, #27ae60, #219a52)';
        return 'linear-gradient(135deg, #95a5a6, #7f8c8d)';
    };

    const clearSearch = () => {
        setSearchTerm('');
    };

    if (loading) return (
        <div className="abc-loading-container">
            <div className="abc-spinner"></div>
            <p>Chargement de l'historique ABC...</p>
        </div>
    );
    
    if (error) return (
        <div className="abc-error-container">
            <div className="error-icon">❌</div>
            <h3>Erreur de Chargement</h3>
            <p>{error}</p>
            <button className="btn-retry" onClick={fetchABCHistorique}>
                🔄 Réessayer
            </button>
        </div>
    );

    return (
        <div className="abc-page-container">
            
            {/* EN-TÊTE ET ACTIONS */}
            <div className="abc-header-container">
                <div className="abc-header-top">
                    <div className="abc-title-section">
                        <h1>📊 Historique des Classifications ABC</h1>
                        <p>Suivi des évolutions de classification des articles</p>
                    </div>
                    <button className="btn-actualiser" onClick={fetchABCHistorique}>
                        🔄 Actualiser
                    </button>
                </div>

                {/* FILTRES ET RECHERCHE */}
                <div className="abc-search-section">
                    <div className="search-container">
                        <input 
                            type="search" 
                            placeholder="🔍 Rechercher par article, classe A, B ou C..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="search-input"
                        />
                        {searchTerm && (
                            <button onClick={clearSearch} className="search-clear">
                                ✕
                            </button>
                        )}
                    </div>
                    
                    <div className="stats-badge">
                        {filteredHistorique.length} changement{filteredHistorique.length !== 1 ? 's' : ''}
                    </div>
                </div>
            </div>

            {/* INDICATEUR DE RECHERCHE */}
            {searchTerm && (
                <div className="search-indicator">
                    <span>
                        🔍 Recherche : "<strong>{searchTerm}</strong>" 
                        ({filteredHistorique.length} résultat{filteredHistorique.length !== 1 ? 's' : ''})
                    </span>
                    <button onClick={clearSearch} className="btn-clear-search">
                        ✕ Effacer
                    </button>
                </div>
            )}

            {/* GRILLE DES ENTRÉES D'HISTORIQUE */}
            <div className="abc-grid-container">
                {filteredHistorique.length > 0 ? (
                    <div className="abc-cards-grid">
                        {filteredHistorique.map(item => {
                            const articleNameDisplay = item.article_nom || 'Article Inconnu';
                            
                            return (
                                <div className="abc-card" key={item.id_historique}>
                                    {/* EN-TÊTE DE LA CARTE */}
                                    <div className="abc-card-header">
                                        <h3>{articleNameDisplay}</h3>
                                        <span className="article-id-badge">
                                            ID: #{item.id_article || 'N/A'}
                                        </span>
                                    </div>
                                    
                                    {/* CORPS DE LA CARTE */}
                                    <div className="abc-card-body">
                                        {/* DATE DU CHANGEMENT */}
                                        <div className="abc-detail-row">
                                            <span className="abc-detail-label">📅 Date du changement</span>
                                            <span className="abc-detail-value">
                                                {new Date(item.date_changement).toLocaleDateString('fr-FR', {
                                                    day: '2-digit',
                                                    month: '2-digit',
                                                    year: 'numeric'
                                                })}
                                            </span>
                                        </div>
                                        
                                        {/* ANCIENNE CLASSE */}
                                        <div className="abc-detail-row">
                                            <span className="abc-detail-label">🔄 Ancienne classe</span>
                                            <span 
                                                className="abc-class-badge"
                                                style={{ 
                                                    background: getClassGradient(item.ancienne_classe),
                                                    color: 'white'
                                                }}
                                            >
                                                Classe {item.ancienne_classe}
                                            </span>
                                        </div>

                                        {/* NOUVELLE CLASSE */}
                                        <div className="abc-detail-row">
                                            <span className="abc-detail-label">🎯 Nouvelle classe</span>
                                            <span 
                                                className="abc-class-badge"
                                                style={{ 
                                                    background: getClassGradient(item.nouvelle_classe),
                                                    color: 'white'
                                                }}
                                            >
                                                Classe {item.nouvelle_classe}
                                            </span>
                                        </div>

                                        {/* FLÈCHE DE TRANSITION */}
                                        <div className="transition-arrow">
                                            <div className="arrow-line"></div>
                                            <div className="arrow-head">➡</div>
                                        </div>
                                    </div>

                                    {/* PIED DE CARTE */}
                                    <div className="abc-card-footer">
                                        <span className="history-id">
                                            Historique #{item.id_historique}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    <div className="abc-empty-state">
                        <div className="empty-icon">📊</div>
                        <h3>Aucun changement de classification ABC trouvé</h3>
                        <p>La classification ABC d'un article doit être modifiée (manuellement ou par calcul) pour qu'une entrée apparaisse ici.</p>
                        {searchTerm && (
                            <button onClick={clearSearch} className="btn-show-all">
                                Afficher tous les changements
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default ABCPage;
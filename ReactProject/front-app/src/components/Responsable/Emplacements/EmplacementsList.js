import React, { useState, useEffect } from 'react';
import { emplacementsAPI, articlesAPI } from '../../../services/api';
import './EmplacementsList.css';

const EmplacementsList = ({ onAddEmplacement, onEditEmplacement, onViewDetails, refreshTrigger = 0 }) => {
    const [emplacements, setEmplacements] = useState([]);
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filters, setFilters] = useState({
        zone: '',
        search: ''
    });

    useEffect(() => {
        loadEmplacements();
        loadArticles();
    }, [refreshTrigger, filters]);

    const loadEmplacements = async () => {
        try {
            setLoading(true);
            setError('');
            
            console.log('🔄 Chargement des emplacements...');
            const response = await emplacementsAPI.getEmplacements(filters);
            console.log('✅ Réponse API emplacements:', response);
            
            setEmplacements(response);
            
        } catch (err) {
            console.error('❌ Erreur chargement emplacements:', err);
            setError(err.response?.data?.message || err.message || 'Erreur lors du chargement des emplacements');
        } finally {
            setLoading(false);
        }
    };

    const loadArticles = async () => {
        try {
            const response = await articlesAPI.getArticles();
            setArticles(response);
        } catch (err) {
            console.error('❌ Erreur chargement articles:', err);
        }
    };

    const handleDelete = async (emplacementId, emplacementInfo) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer l'emplacement "${emplacementInfo}" ?\nCette action est irréversible.`)) {
            return;
        }

        try {
            console.log('🗑️ Suppression emplacement ID:', emplacementId);
            await emplacementsAPI.deleteEmplacement(emplacementId);
            
            // Mettre à jour la liste localement
            setEmplacements(prev => prev.filter(emp => emp.id_emplacement !== emplacementId));
            
            console.log('✅ Emplacement supprimé avec succès');
            
        } catch (err) {
            console.error('❌ Erreur suppression emplacement:', err);
            alert('Erreur lors de la suppression: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleFilterChange = (field, value) => {
        setFilters(prev => ({
            ...prev,
            [field]: value
        }));
    };

    const handleRefresh = () => {
        loadEmplacements();
    };

    const getArticleInfo = (emplacement) => {
        if (emplacement.id_article) {
            const article = articles.find(a => a.id_article === emplacement.id_article);
            return article ? {
                nom: article.nom_article,
                classe_abc: article.classe_abc
            } : {
                nom: `Article #${emplacement.id_article}`,
                classe_abc: 'N/A'
            };
        }
        return {
            nom: 'Non affecté',
            classe_abc: '-'
        };
    };

    const getPourcentageOccupation = (emplacement) => {
        if (emplacement.pourcentage_occupation !== undefined) {
            return emplacement.pourcentage_occupation;
        }
        // Calcul manuel si le champ n'est pas fourni par l'API
        if (emplacement.capacite_max > 0) {
            return (emplacement.capacite_actuelle / emplacement.capacite_max) * 100;
        }
        return 0;
    };

    const getStatutOccupation = (pourcentage) => {
        if (pourcentage >= 90) return { class: 'sature', text: 'Saturé' };
        if (pourcentage >= 70) return { class: 'moyen', text: 'Élevé' };
        if (pourcentage >= 50) return { class: 'normal', text: 'Moyen' };
        return { class: 'faible', text: 'Faible' };
    };

    if (loading) {
        return (
            <div className="emplacements-list-container">
                <div className="loading">
                    <div className="spinner"></div>
                    Chargement des emplacements...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="emplacements-list-container">
                <div className="error-message">
                    ❌ {error}
                    <button onClick={handleRefresh} style={{marginLeft: '1rem'}} className="btn btn-outline">
                        🔄 Réessayer
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="emplacements-list-container">
            <div className="emplacements-header">
                <h1>📍 Gestion des Emplacements ({emplacements.length})</h1>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button onClick={handleRefresh} className="btn btn-outline">
                        🔄 Actualiser
                    </button>
                    <button onClick={onAddEmplacement} className="btn btn-primary">
                        ➕ Nouvel Emplacement
                    </button>
                </div>
            </div>

            {/* Filtres */}
            <div className="filters-section">
                <div className="filter-group">
                    <label>Zone physique:</label>
                    <select 
                        value={filters.zone} 
                        onChange={(e) => handleFilterChange('zone', e.target.value)}
                    >
                        <option value="">Toutes les zones</option>
                        <option value="préparation">Préparation</option>
                        <option value="stockage">Stockage</option>
                        <option value="retours">Retours</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Recherche:</label>
                    <input 
                        type="text" 
                        placeholder="Rechercher par article ou emplacement..."
                        value={filters.search}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                    />
                </div>
            </div>

            {emplacements.length === 0 ? (
                <div className="empty-state">
                    <h3>📭 Aucun emplacement trouvé</h3>
                    <p>{filters.zone || filters.search ? 'Aucun résultat pour vos critères de recherche.' : 'Créez votre premier emplacement.'}</p>
                    <button onClick={onAddEmplacement} className="btn btn-success">
                        Créer un emplacement
                    </button>
                </div>
            ) : (
                <>
                    <div className="stats-bar">
                        <span>Total: <strong>{emplacements.length}</strong> emplacements</span>
                        <span>Capacité totale: <strong>
                            {emplacements.reduce((sum, emp) => sum + (emp.capacite_max || 0), 0)} unités
                        </strong></span>
                        <span>Occupation moyenne: <strong>
                            {(emplacements.reduce((sum, emp) => sum + getPourcentageOccupation(emp), 0) / emplacements.length).toFixed(1)}%
                        </strong></span>
                    </div>

                    <div className="emplacements-grid">
                        {emplacements.map(emplacement => {
                            const articleInfo = getArticleInfo(emplacement);
                            const pourcentage = getPourcentageOccupation(emplacement);
                            const statut = getStatutOccupation(pourcentage);
                            
                            return (
                                <div key={emplacement.id_emplacement} className="emplacement-card">
                                    <div className="emplacement-header">
                                        <h3>Emplacement #{emplacement.id_emplacement}</h3>
                                        <span className={`statut-badge ${statut.class}`}>
                                            {statut.text}
                                        </span>
                                    </div>
                                    
                                    <div className="emplacement-details">
                                        <div className="detail-row">
                                            <span className="label">Zone:</span>
                                            <span className="value">{emplacement.zone_physique}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Rack:</span>
                                            <span className="value">{emplacement.rack}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Étagère:</span>
                                            <span className="value">{emplacement.etagere}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Article:</span>
                                            <span className="value">{articleInfo.nom}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Classe ABC:</span>
                                            <span className="value">{articleInfo.classe_abc}</span>
                                        </div>
                                        
                                        {/* Capacités */}
                                        <div className="capacities-section">
                                            <div className="capacity-row">
                                                <span className="label">Capacité max:</span>
                                                <span className="value">{emplacement.capacite_max} unités</span>
                                            </div>
                                            <div className="capacity-row">
                                                <span className="label">Capacité actuelle:</span>
                                                <span className="value">{emplacement.capacite_actuelle} unités</span>
                                            </div>
                                            <div className="capacity-row">
                                                <span className="label">Occupation:</span>
                                                <div className="progress-container">
                                                    <div 
                                                        className={`progress-bar ${statut.class}`}
                                                        style={{ width: `${Math.min(pourcentage, 100)}%` }}
                                                    ></div>
                                                    <span className="progress-text">{pourcentage.toFixed(1)}%</span>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                    
                                    <div className="emplacement-footer">
                                        <div style={{display: 'flex', gap: '0.3rem'}}>
                                            <button 
                                                onClick={() => onViewDetails && onViewDetails(emplacement)}
                                                className="btn btn-outline" 
                                                
                                                title="Voir détails"
                                            >
                                                👁️ details
                                            </button>
                                            <button 
                                                onClick={() => onEditEmplacement && onEditEmplacement(emplacement)}
                                                className="btn btn-outline" 
                                               
                                                title="Modifier"
                                            >
                                                ✏️Modifier
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(
                                                    emplacement.id_emplacement, 
                                                    `Emplacement #${emplacement.id_emplacement} - ${articleInfo.nom}`
                                                )}
                                                className="btn btn-outline" 
                                               
                                                title="Supprimer"
                                            >
                                                🗑️ supprimer
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </>
            )}
        </div>
    );
};

export default EmplacementsList;
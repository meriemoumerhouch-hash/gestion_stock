import React, { useState, useEffect } from 'react';
import { mouvementsEntreeAPI, articlesAPI, lotsAPI } from '../../../services/api';
import './MouvementsEntreeList.css';

const MouvementsEntreeList = ({ onAddMouvement, onEditMouvement, onViewDetails, refreshTrigger = 0 }) => {
    const [mouvements, setMouvements] = useState([]);
    const [articles, setArticles] = useState([]);
    const [lots, setLots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filters, setFilters] = useState({
        date_debut: '',
        date_fin: '',
        type_entree: '',
        search: ''
    });

    useEffect(() => {
        loadMouvements();
        loadArticlesAndLots();
    }, [refreshTrigger, filters]);

    const loadMouvements = async () => {
        try {
            setLoading(true);
            setError('');
            
            console.log('🔄 Chargement des mouvements d\'entrée...');
            const response = await mouvementsEntreeAPI.getMouvementsEntree(filters);
            console.log('✅ Réponse API mouvements entrée:', response);
            
            setMouvements(response);
            
        } catch (err) {
            console.error('❌ Erreur chargement mouvements entrée:', err);
            setError(err.response?.data?.message || err.message || 'Erreur lors du chargement des mouvements d\'entrée');
        } finally {
            setLoading(false);
        }
    };

    const loadArticlesAndLots = async () => {
        try {
            const [articlesResponse, lotsResponse] = await Promise.all([
                articlesAPI.getArticles(),
                lotsAPI.getLots()
            ]);
            setArticles(articlesResponse);
            setLots(lotsResponse);
        } catch (err) {
            console.error('❌ Erreur chargement articles/lots:', err);
        }
    };

    const handleDelete = async (mouvementId, mouvementInfo) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer le mouvement d'entrée "${mouvementInfo}" ?\nCette action est irréversible.`)) {
            return;
        }

        try {
            console.log('🗑️ Suppression mouvement entrée ID:', mouvementId);
            await mouvementsEntreeAPI.deleteMouvementEntree(mouvementId);
            
            // Mettre à jour la liste localement
            setMouvements(prev => prev.filter(mvt => mvt.id_entree !== mouvementId));
            
            console.log('✅ Mouvement d\'entrée supprimé avec succès');
            
        } catch (err) {
            console.error('❌ Erreur suppression mouvement entrée:', err);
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
        loadMouvements();
    };

    const getArticleInfo = (mouvement) => {
        if (mouvement.article_nom) {
            return {
                nom: mouvement.article_nom,
                famille: mouvement.id_article?.famille || 'N/A'
            };
        }
        else if (mouvement.id_article) {
            const article = articles.find(a => a.id_article === mouvement.id_article);
            return {
                nom: article?.nom_article || `Article #${mouvement.id_article}`,
                famille: article?.famille || 'N/A'
            };
        }
        return {
            nom: 'Article inconnu',
            famille: 'N/A'
        };
    };

    const getLotInfo = (mouvement) => {
        if (mouvement.lot_info) {
            return mouvement.lot_info;
        }
        else if (mouvement.id_lot) {
            const lot = lots.find(l => l.id_lot === mouvement.id_lot);
            return lot ? `Lot #${lot.id_lot}` : `Lot #${mouvement.id_lot}`;
        }
        return 'Lot non spécifié';
    };

    const getTypeEntreeColor = (type) => {
        const colors = {
            'achat': '#27ae60',
            'transfert': '#3498db',
            'retour': '#f39c12'
        };
        return colors[type] || '#95a5a6';
    };

    if (loading) {
        return (
            <div className="mouvements-entree-list-container">
                <div className="loading">
                    <div className="spinner"></div>
                    Chargement des mouvements d'entrée...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mouvements-entree-list-container">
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
        <div className="mouvements-entree-list-container">
            <div className="mouvements-entree-header">
                <h1>📥 Mouvements d'Entrée de Stock ({mouvements.length})</h1>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    <button onClick={handleRefresh} className="btn btn-outline">
                        🔄 Actualiser
                    </button>
                    <button onClick={onAddMouvement} className="btn btn-primary">
                        ➕ Nouvelle Entrée
                    </button>
                </div>
            </div>

            {/* Filtres */}
            <div className="filters-section">
                <div className="filter-group">
                    <label>Date début:</label>
                    <input 
                        type="date" 
                        value={filters.date_debut}
                        onChange={(e) => handleFilterChange('date_debut', e.target.value)}
                    />
                </div>

                <div className="filter-group">
                    <label>Date fin:</label>
                    <input 
                        type="date" 
                        value={filters.date_fin}
                        onChange={(e) => handleFilterChange('date_fin', e.target.value)}
                    />
                </div>

                <div className="filter-group">
                    <label>Type entrée:</label>
                    <select 
                        value={filters.type_entree} 
                        onChange={(e) => handleFilterChange('type_entree', e.target.value)}
                    >
                        <option value="">Tous les types</option>
                        <option value="achat">Achat</option>
                        <option value="transfert">Transfert</option>
                        <option value="retour">Retour</option>
                    </select>
                </div>

                <div className="filter-group">
                    <label>Recherche:</label>
                    <input 
                        type="text" 
                        placeholder="Rechercher par article..."
                        value={filters.search}
                        onChange={(e) => handleFilterChange('search', e.target.value)}
                    />
                </div>
            </div>

            {mouvements.length === 0 ? (
                <div className="empty-state">
                    <h3>📭 Aucun mouvement d'entrée trouvé</h3>
                    <p>{filters.date_debut || filters.type_entree || filters.search ? 'Aucun résultat pour vos critères de recherche.' : 'Créez votre premier mouvement d\'entrée.'}</p>
                    <button onClick={onAddMouvement} className="btn btn-success">
                        Créer une entrée
                    </button>
                </div>
            ) : (
                <>
                    <div className="stats-bar">
                        <span>Total: <strong>{mouvements.length}</strong> mouvements</span>
                        <span>Période: <strong>
                            {filters.date_debut ? `${filters.date_debut} à ${filters.date_fin || 'aujourd\'hui'}` : 'Toutes dates'}
                        </strong></span>
                    </div>

                    <div className="mouvements-entree-grid">
                        {mouvements.map(mouvement => {
                            const articleInfo = getArticleInfo(mouvement);
                            const lotInfo = getLotInfo(mouvement);
                            
                            return (
                                <div key={mouvement.id_entree} className="mouvement-entree-card">
                                    <div className="mouvement-entree-header">
                                        <h3>Entrée #{mouvement.id_entree}</h3>
                                        <span 
                                            className="type-badge"
                                            style={{ backgroundColor: getTypeEntreeColor(mouvement.type_entree) }}
                                        >
                                            {mouvement.type_entree}
                                        </span>
                                    </div>
                                    
                                    <div className="mouvement-entree-details">
                                        <div className="detail-row">
                                            <span className="label">Article:</span>
                                            <span className="value">{articleInfo.nom}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Famille:</span>
                                            <span className="value">{articleInfo.famille}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Lot:</span>
                                            <span className="value">{lotInfo}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Date entrée:</span>
                                            <span className="value">{mouvement.date_entree}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Type:</span>
                                            <span className="value" style={{ color: getTypeEntreeColor(mouvement.type_entree) }}>
                                                {mouvement.type_entree}
                                            </span>
                                        </div>
                                        {mouvement.documents_reglementaires && (
                                            <div className="detail-row">
                                                <span className="label">Documents:</span>
                                                <span className="value" style={{fontStyle: 'italic'}}>
                                                    {mouvement.documents_reglementaires}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="mouvement-entree-footer">
                                        <div style={{display: 'flex', gap: '0.3rem'}}>
                                            <button 
                                                onClick={() => onViewDetails && onViewDetails(mouvement)}
                                                className="btn btn-outline" 
                                               
                                                title="Voir détails"
                                            >
                                                👁️ Détails
                                            </button>
                                            <button 
                                                onClick={() => onEditMouvement && onEditMouvement(mouvement)}
                                                className="btn btn-outline" 
                                              
                                                title="Modifier"
                                            >
                                                ✏️ Modifier
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(
                                                    mouvement.id_entree, 
                                                    `Entrée #${mouvement.id_entree} - ${articleInfo.nom}`
                                                )}
                                                className="btn btn-outline" 
                                                
                                                title="Supprimer"
                                            >
                                                🗑️ Supprimer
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

export default MouvementsEntreeList;
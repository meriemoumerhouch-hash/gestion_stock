import React, { useState, useEffect } from 'react';
import { mouvementsSortieExterneAPI, articlesAPI, lotsAPI } from '../../../services/api';
import './MouvementsSortieExterneList.css';

const MouvementsSortieExterneList = ({ onAddMouvement, onEditMouvement, refreshTrigger = 0 }) => {
    const [mouvements, setMouvements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [articles, setArticles] = useState([]);
    const [lots, setLots] = useState([]);

    useEffect(() => {
        loadMouvements();
        loadArticlesAndLots();
    }, [refreshTrigger]);

    const loadMouvements = async () => {
        try {
            setLoading(true);
            setError('');
            
            console.log('🔄 Chargement des mouvements sortie externe...');
            const response = await mouvementsSortieExterneAPI.getMouvements();
            console.log('✅ Réponse API mouvements COMPLÈTE:', response);
            
            // 🔥 DEBUG : Afficher la structure des données
            if (response && response.length > 0) {
                console.log('📊 Premier mouvement:', response[0]);
                console.log('🔍 Clés du premier mouvement:', Object.keys(response[0]));
            }
            
            setMouvements(response);
            
        } catch (err) {
            console.error('❌ Erreur chargement mouvements:', err);
            setError(err.response?.data?.message || err.message || 'Erreur lors du chargement des mouvements');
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
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer le mouvement "${mouvementInfo}" ?\nCette action est irréversible.`)) {
            return;
        }

        try {
            console.log('🗑️ Suppression mouvement ID:', mouvementId);
            await mouvementsSortieExterneAPI.deleteMouvement(mouvementId);
            
            // Mettre à jour la liste localement
            setMouvements(prev => prev.filter(mouvement => mouvement.id_sortie_externe !== mouvementId)); // ✅ CORRIGÉ
            
            console.log('✅ Mouvement supprimé avec succès');
            
        } catch (err) {
            console.error('❌ Erreur suppression mouvement:', err);
            alert('Erreur lors de la suppression: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleEdit = (mouvement) => {
        console.log('✏️ Modification mouvement:', mouvement);
        if (onEditMouvement) {
            onEditMouvement(mouvement);
        }
    };

    const handleViewDetails = (mouvement) => {
        console.log('👁️ Détails mouvement:', mouvement);
        alert(`Détails du mouvement:\n\nID: ${mouvement.id_sortie_externe}\nArticle: ${mouvement.article_nom || 'N/A'}\nQuantité: ${mouvement.quantite_sortie}\nValeur: ${mouvement.valeur_sortie || '0'} €\nDate: ${mouvement.date_sortie}\nType: ${mouvement.type_sortie}`);
    };

    const getArticleInfo = (mouvement) => {
        // ✅ CORRECTION : Utiliser les champs du serializer Django
        if (mouvement.article_nom) {
            return {
                nom: mouvement.article_nom,
                famille: mouvement.article_famille || 'N/A'
            };
        }
        // Fallback si article_nom n'existe pas
        else if (mouvement.id_article) {
            const article = articles.find(a => a.id_article === mouvement.id_article);
            return {
                nom: article?.nom_article || `Article #${mouvement.id_article}`,
                famille: article?.famille || 'N/A'
            };
        }
        else {
            return {
                nom: 'Article inconnu',
                famille: 'N/A'
            };
        }
    };

    const getLotInfo = (mouvement) => {
        // ✅ CORRECTION : Utiliser les champs du serializer Django
        if (mouvement.lot_info) {
            return mouvement.lot_info;
        }
        else if (mouvement.id_lot) {
            const lot = lots.find(l => l.id_lot === mouvement.id_lot);
            return lot ? `Lot #${lot.id_lot}` : `Lot #${mouvement.id_lot}`;
        }
        else {
            return 'Lot non spécifié';
        }
    };

    const formatValeur = (valeur) => {
        if (!valeur) return '0.00 €';
        return `${parseFloat(valeur).toFixed(2)} €`;
    };

    const handleRefresh = () => {
        loadMouvements();
        loadArticlesAndLots();
    };

    // ✅ FONCTION DE DEBUG : Afficher la structure des données
    const debugData = () => {
        console.log('=== DEBUG DONNÉES ===');
        console.log('Nombre de mouvements:', mouvements.length);
        if (mouvements.length > 0) {
            console.log('Structure du premier mouvement:', mouvements[0]);
        }
        console.log('Articles chargés:', articles.length);
        console.log('Lots chargés:', lots.length);
        console.log('====================');
    };

    // Calculer les statistiques de valeur
    const totalValeur = mouvements.reduce((sum, mvt) => sum + (parseFloat(mvt.valeur_sortie) || 0), 0);
    const moyenneValeur = mouvements.length > 0 ? totalValeur / mouvements.length : 0;

    if (loading) {
        return (
            <div className="mouvements-list-container">
                <div className="loading">
                    <div className="spinner"></div>
                    Chargement des mouvements de sortie externe...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="mouvements-list-container">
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
        <div className="mouvements-list-container">
            <div className="mouvements-header">
                <h1>📤 Mouvements de Sortie Externe ({mouvements.length})</h1>
                <div style={{ display: 'flex', gap: '1rem' }}>
                    {/* ✅ BOUTON DEBUG */}
                    <button onClick={debugData} className="btn btn-outline" style={{background: '#f39c12'}}>
                        🐛 Debug
                    </button>
                    <button onClick={handleRefresh} className="btn btn-outline">
                        🔄 Actualiser
                    </button>
                    <button onClick={onAddMouvement} className="btn btn-primary">
                        ➕ Nouvelle Sortie
                    </button>
                </div>
            </div>

            {mouvements.length === 0 ? (
                <div className="empty-state">
                    <h3>📭 Aucun mouvement de sortie externe</h3>
                    <p>Créez votre premier mouvement de sortie.</p>
                    <button onClick={onAddMouvement} className="btn btn-success">
                        Créer une sortie
                    </button>
                </div>
            ) : (
                <>
                    <div className="stats-bar">
                        <span>Total: <strong>{mouvements.length}</strong> mouvements</span>
                        <span>Quantité totale: <strong>
                            {mouvements.reduce((sum, mvt) => sum + (mvt.quantite_sortie || 0), 0)} unités
                        </strong></span>
                        <span>Valeur totale: <strong style={{color: '#27ae60'}}>
                            {formatValeur(totalValeur)}
                        </strong></span>
                        <span>Moyenne/valeur: <strong>
                            {formatValeur(moyenneValeur)}
                        </strong></span>
                        <span>Articles différents: <strong>
                            {[...new Set(mouvements.map(mvt => mvt.id_article))].length}
                        </strong></span>
                    </div>

                    <div className="mouvements-grid">
                        {mouvements.map(mouvement => {
                            const articleInfo = getArticleInfo(mouvement);
                            const lotInfo = getLotInfo(mouvement);
                            
                            // ✅ CORRECTION : Utiliser id_sortie_externe au lieu de id_mouvement
                            const mouvementId = mouvement.id_sortie_externe || mouvement.id;
                            
                            return (
                                <div key={mouvementId} className="mouvement-card">
                                    <div className="mouvement-header">
                                        {/* ✅ CORRECTION : id_sortie_externe */}
                                        <h3>Sortie #{mouvement.id_sortie_externe}</h3>
                                        <span className="date-badge">
                                            {mouvement.date_sortie}
                                        </span>
                                    </div>
                                    
                                    <div className="mouvement-details">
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
                                            <span className="label">Quantité:</span>
                                            <span className="value" style={{
                                                color: '#e74c3c',
                                                fontWeight: 'bold'
                                            }}>
                                                {mouvement.quantite_sortie} unités
                                            </span>
                                        </div>
                                        {/* ✅ AJOUT : Champ valeur_sortie */}
                                        <div className="detail-row">
                                            <span className="label">Valeur:</span>
                                            <span className="value" style={{
                                                color: '#27ae60',
                                                fontWeight: 'bold',
                                                fontSize: '1.1em'
                                            }}>
                                                {formatValeur(mouvement.valeur_sortie)}
                                            </span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Type:</span>
                                            <span className="value">{mouvement.type_sortie || 'Non spécifié'}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Date sortie:</span>
                                            <span className="value">{mouvement.date_sortie}</span>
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
                                    
                                    <div className="mouvement-footer">
                                        <div className="mouvement-actions">
                                            <button 
                                                onClick={() => handleViewDetails(mouvement)}
                                                className="btn btn-outline" 
                                                title="Voir détails"
                                            >
                                                👁️ Détails
                                            </button>
                                            <button 
                                                onClick={() => handleEdit(mouvement)}
                                                className="btn btn-outline" 
                                                title="Modifier"
                                            >
                                                ✏️ Modifier
                                            </button>
                                            <button 
                                                // ✅ CORRECTION : id_sortie_externe
                                                onClick={() => handleDelete(mouvement.id_sortie_externe, `Sortie #${mouvement.id_sortie_externe} - ${articleInfo.nom}`)}
                                                className="btn btn-danger" 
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

export default MouvementsSortieExterneList;
import React, { useState, useEffect } from 'react';
import { mouvementsAPI } from '../../../services/api';
import './MouvementsSortieList.css';

const MouvementsSortieList = ({ onAddMouvement, onEditMouvement }) => {
    const [mouvements, setMouvements] = useState([]);
    const [filteredMouvements, setFilteredMouvements] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadMouvements();
    }, []);

    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredMouvements(mouvements);
        } else {
            const filtered = mouvements.filter(mouvement =>
                mouvement.article_nom?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                mouvement.lot_info?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                mouvement.type_sortie?.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredMouvements(filtered);
        }
    }, [searchTerm, mouvements]);

    const loadMouvements = async () => {
        try {
            setLoading(true);
            setError('');
            
            console.log('🔄 Chargement des mouvements de sortie...');
            const response = await mouvementsAPI.getSorties();
            console.log('✅ Réponse API avec relations:', response);
            
            // Vérifiez la structure des données
            if (Array.isArray(response) && response.length > 0) {
                console.log('🎯 Premier élément avec relations:', response[0]);
            }
            
            const adaptedData = Array.isArray(response) ? response.map(adaptMouvementData) : [];
            
            setMouvements(adaptedData);
            setFilteredMouvements(adaptedData);
            
        } catch (err) {
            console.error('❌ Erreur chargement mouvements:', err);
            setError(err.response?.data?.message || err.message || 'Erreur lors du chargement des mouvements');
        } finally {
            setLoading(false);
        }
    };

    // 🔥 CORRECTION FINALE : Adapter aux champs du serializer Django
    const adaptMouvementData = (mouvement) => {
        return {
            // ID
            id_mouvement: mouvement.id_sortie || mouvement.id,
            
            // Article - Maintenant fourni par le serializer
            article_nom: mouvement.article_nom || 'Article inconnu',
            
            // Lot - Maintenant fourni par le serializer
            lot_info: mouvement.lot_info || 'Lot inconnu',
            
            // Quantité
            quantite: mouvement.quantite_sortie || 0,
            
            // Type de sortie
            type_sortie: mouvement.type_sortie || 'transfert_interne',
            
            // Date
            date_mouvement: mouvement.date_sortie || new Date().toISOString(),
            
            // Valeur
            valeur_sortie: mouvement.valeur_sortie || 0,
            
            // Statut
            statut: 'terminé'
        };
    };

    const getTypeSortieText = (typeSortie) => {
        const types = {
            'transfert_interne': '🔄 Transfert Interne',
            'consommation_interne': '🏭 Consommation Interne',
            'ajustement': '📊 Ajustement',
            'destruction': '🗑️ Destruction',
            'échantillon': '🔬 Échantillon'
        };
        return types[typeSortie] || typeSortie;
    };

    const handleDelete = async (mouvementId, articleNom) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer le mouvement pour "${articleNom}" ?`)) {
            return;
        }

        try {
            console.log('🗑️ Suppression mouvement ID:', mouvementId);
            await mouvementsAPI.deleteSortie(mouvementId);
            
            setMouvements(prev => prev.filter(m => m.id_mouvement !== mouvementId));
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
        alert(`Détails du mouvement:\n\n
Article: ${mouvement.article_nom}
Lot: ${mouvement.lot_info}
Quantité: ${mouvement.quantite} unités
Type: ${getTypeSortieText(mouvement.type_sortie)}
Valeur: ${mouvement.valeur_sortie} €
Date: ${new Date(mouvement.date_mouvement).toLocaleDateString()}
        `);
    };

    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    const clearSearch = () => {
        setSearchTerm('');
    };

    const getStatutColor = (statut) => {
        return 'statut-termine';
    };

    const getStatutText = (statut) => {
        return '✅ Terminé';
    };

    const handleRefresh = () => {
        setSearchTerm('');
        loadMouvements();
    };

    if (loading) {
        return (
            <div className="mouvements-list-container">
                <div className="loading">
                    <div className="spinner"></div>
                    Chargement des mouvements de sortie...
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
                <h1>📤 Sorties Internes ({filteredMouvements.length})</h1>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {/* BARRE DE RECHERCHE */}
                    <div className="search-container" style={{ position: 'relative' }}>
                        <input
                            type="text"
                            placeholder="🔍 Rechercher par article, lot, type..."
                            value={searchTerm}
                            onChange={handleSearch}
                            style={{
                                padding: '0.5rem 2.5rem 0.5rem 1rem',
                                border: '1px solid #ddd',
                                borderRadius: '4px',
                                fontSize: '0.9rem',
                                width: '300px'
                            }}
                        />
                        {searchTerm && (
                            <button
                                onClick={clearSearch}
                                style={{
                                    position: 'absolute',
                                    right: '8px',
                                    top: '50%',
                                    transform: 'translateY(-50%)',
                                    background: 'none',
                                    border: 'none',
                                    cursor: 'pointer',
                                    color: '#999',
                                    fontSize: '1.2rem'
                                }}
                                title="Effacer la recherche"
                            >
                                ×
                            </button>
                        )}
                    </div>

                    <button onClick={handleRefresh} className="btn btn-outline">
                        🔄 Actualiser
                    </button>
                    <button onClick={onAddMouvement} className="btn btn-primary">
                        📤 Nouvelle Sortie
                    </button>
                </div>
            </div>

            {/* INDICATEUR DE RECHERCHE */}
            {searchTerm && (
                <div style={{
                    background: '#e8f4fd',
                    padding: '0.75rem 1rem',
                    borderRadius: '4px',
                    marginBottom: '1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                }}>
                    <span>
                        🔍 Recherche: "<strong>{searchTerm}</strong>" 
                        ({filteredMouvements.length} résultat{filteredMouvements.length !== 1 ? 's' : ''})
                    </span>
                    <button 
                        onClick={clearSearch}
                        className="btn btn-outline"
                        style={{ padding: '0.25rem 0.75rem', fontSize: '0.8rem' }}
                    >
                        ✕ Effacer
                    </button>
                </div>
            )}

            {filteredMouvements.length === 0 ? (
                <div className="empty-state">
                    {searchTerm ? (
                        <>
                            <h3>🔍 Aucun mouvement trouvé</h3>
                            <p>Aucun mouvement ne correspond à votre recherche "<strong>{searchTerm}</strong>"</p>
                            <button onClick={clearSearch} className="btn btn-success">
                                Afficher tous les mouvements
                            </button>
                        </>
                    ) : (
                        <>
                            <h3>📭 Aucun mouvement de sortie</h3>
                            <p>Commencez par créer votre premier mouvement de sortie.</p>
                            <button onClick={onAddMouvement} className="btn btn-success">
                                Créer une sortie
                            </button>
                        </>
                    )}
                </div>
            ) : (
                <>
                    <div className="stats-bar">
                        <span>Total: <strong>{filteredMouvements.length}</strong> mouvement{filteredMouvements.length !== 1 ? 's' : ''}</span>
                        <span>Transferts: <strong style={{color: '#3498db'}}>{filteredMouvements.filter(m => m.type_sortie === 'transfert_interne').length}</strong></span>
                        <span>Consommations: <strong style={{color: '#e67e22'}}>{filteredMouvements.filter(m => m.type_sortie === 'consommation_interne').length}</strong></span>
                        <span>Ajustements: <strong style={{color: '#9b59b6'}}>{filteredMouvements.filter(m => m.type_sortie === 'ajustement').length}</strong></span>
                    </div>

                    <div className="mouvements-grid">
                        {filteredMouvements.map(mouvement => (
                            <div key={mouvement.id_mouvement} className="mouvement-card">
                                <div className="mouvement-header">
                                    <h3>{mouvement.article_nom}</h3>
                                    <span className={`statut-badge ${getStatutColor(mouvement.statut)}`}>
                                        {getStatutText(mouvement.statut)}
                                    </span>
                                </div>
                                
                                <div className="mouvement-details">
                                    <div className="detail-row">
                                        <span className="label">Type:</span>
                                        <span className="value">{getTypeSortieText(mouvement.type_sortie)}</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="label">Quantité:</span>
                                        <span className="value">{mouvement.quantite} unités</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="label">Lot:</span>
                                        <span className="value">{mouvement.lot_info}</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="label">Valeur:</span>
                                        <span className="value">{mouvement.valeur_sortie} €</span>
                                    </div>
                                    <div className="detail-row">
                                        <span className="label">Date:</span>
                                        <span className="value">{new Date(mouvement.date_mouvement).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                
                                <div className="mouvement-footer">
                                    <span className="mouvement-id">
                                       
                                    </span>
                                    <div style={{display: 'flex', gap: '0.3rem'}}>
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
                                            onClick={() => handleDelete(mouvement.id_mouvement, mouvement.article_nom)}
                                            className="btn btn-outline" 
                                           
                                            title="Supprimer"
                                        >
                                            🗑️ Supprimer
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
};

export default MouvementsSortieList;
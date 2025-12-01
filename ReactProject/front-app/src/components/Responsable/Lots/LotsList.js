import React, { useState, useEffect } from 'react';
import { lotsAPI } from '../../../services/api';
import './LotsList.css';

const LotsList = ({ onAddLot, onEditLot }) => {
    const [lots, setLots] = useState([]);
    const [filteredLots, setFilteredLots] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadLots();
    }, []);

    // Effet pour filtrer les lots quand la recherche change
    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredLots(lots);
        } else {
            const filtered = lots.filter(lot => {
                const articleNom = lot.article_nom || `Article #${lot.id_article}` || 'Article inconnu';
                return articleNom.toLowerCase().includes(searchTerm.toLowerCase());
            });
            setFilteredLots(filtered);
        }
    }, [searchTerm, lots]);

    const loadLots = async () => {
        try {
            setLoading(true);
            setError('');
            
            console.log('🔄 Chargement des lots depuis API...');
            const response = await lotsAPI.getLots();
            console.log('✅ Réponse API lots:', response);
            
            setLots(response);
            setFilteredLots(response); // Initialiser les lots filtrés
            
        } catch (err) {
            console.error('❌ Erreur chargement lots:', err);
            setError(err.response?.data?.message || err.message || 'Erreur lors du chargement des lots');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (lotId, lotInfo) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer le lot "${lotInfo}" ?\nCette action est irréversible.`)) {
            return;
        }

        try {
            console.log('🗑️ Suppression lot ID:', lotId);
            await lotsAPI.deleteLot(lotId);
            
            // Mettre à jour la liste localement
            setLots(prev => prev.filter(lot => lot.id_lot !== lotId));
            
            console.log('✅ Lot supprimé avec succès');
            
        } catch (err) {
            console.error('❌ Erreur suppression lot:', err);
            alert('Erreur lors de la suppression: ' + (err.response?.data?.message || err.message));
        }
    };

    const handleEdit = (lot) => {
        console.log('✏️ Modification lot:', lot);
        if (onEditLot) {
            onEditLot(lot);
        }
    };

    const handleViewDetails = (lot) => {
        console.log('👁️ Détails lot:', lot);
        alert(`Détails du lot:\n\nID: ${lot.id_lot}\nArticle: ${lot.id_article?.nom_article || 'N/A'}\nQuantité: ${lot.quantite_lot}\nRestant: ${lot.quantite_restante}\nProche: ${lot.proche}\nStatut: ${lot.statut}`);
    };

    // RECHERCHE
    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    // EFFACER LA RECHERCHE
    const clearSearch = () => {
        setSearchTerm('');
    };

    const getStatutColor = (statut) => {
        switch (statut) {
            case 'disponible': return 'statut-disponible';
            case 'bloqué': return 'statut-bloque';
            case 'réservé': return 'statut-reserve';
            case 'en contrôle': return 'statut-controle';
            default: return '';
        }
    };

    const getProcheInfo = (proche) => {
        const capacites = { 1: 5, 20: 50, 100: 300 };
        return `Proche ${proche} (Cap: ${capacites[proche]})`;
    };

    const handleRefresh = () => {
        setSearchTerm(''); // Réinitialiser la recherche
        loadLots();
    };

    if (loading) {
        return (
            <div className="lots-list-container">
                <div className="loading">
                    <div className="spinner"></div>
                    Chargement des lots depuis la base de données...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="lots-list-container">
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
        <div className="lots-list-container">
            <div className="lots-header">
                <h1>📦 Liste des Lots ({filteredLots.length})</h1>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {/* BARRE DE RECHERCHE */}
                    <div className="search-container" style={{ position: 'relative' }}>
                        <input
                            type="text"
                            placeholder="🔍 Rechercher par nom d'article..."
                            value={searchTerm}
                            onChange={handleSearch}
                            style={{
                                padding: '0.5rem 2.5rem 0.5rem 1rem',
                                border: '1px solid #ddd',
                                borderRadius: '4px',
                                fontSize: '0.9rem',
                                width: '250px'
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
                    <button onClick={onAddLot} className="btn btn-primary">
                        ➕ Nouveau Lot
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
                        ({filteredLots.length} résultat{filteredLots.length !== 1 ? 's' : ''})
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

            {filteredLots.length === 0 ? (
                <div className="empty-state">
                    {searchTerm ? (
                        <>
                            <h3>🔍 Aucun lot trouvé</h3>
                            <p>Aucun lot ne correspond à votre recherche "<strong>{searchTerm}</strong>"</p>
                            <button onClick={clearSearch} className="btn btn-success">
                                Afficher tous les lots
                            </button>
                        </>
                    ) : (
                        <>
                            <h3>📭 Aucun lot dans la base de données</h3>
                            <p>Commencez par créer votre premier lot.</p>
                            <button onClick={onAddLot} className="btn btn-success">
                                Créer votre premier lot
                            </button>
                        </>
                    )}
                </div>
            ) : (
                <>
                    <div className="stats-bar">
                        <span>Total: <strong>{filteredLots.length}</strong> lots</span>
                        <span>Disponibles: <strong style={{color: '#27ae60'}}>
                            {filteredLots.filter(l => l.statut === 'disponible').length}
                        </strong></span>
                        <span>Bloqués: <strong style={{color: '#e74c3c'}}>
                            {filteredLots.filter(l => l.statut === 'bloqué').length}
                        </strong></span>
                        <span>En contrôle: <strong style={{color: '#f39c12'}}>
                            {filteredLots.filter(l => l.statut === 'en contrôle').length}
                        </strong></span>
                        <span>Stock total: <strong>
                            {filteredLots.reduce((sum, lot) => sum + (lot.quantite_restante || 0), 0)} unités
                        </strong></span>
                    </div>

                    <div className="lots-grid">
                        {filteredLots.map(lot => {
                              const articleNom = lot.article_nom || `Article #${lot.id_article}` || 'Article inconnu';
                              const articleFamille = lot.article_famille || 'N/A';
                            
                            return (
                                <div key={lot.id_lot || lot.id} className="lot-card">
                                    <div className="lot-header">
                                        <h3>Lot #{lot.id_lot}</h3>
                                        <span className={`statut-badge ${getStatutColor(lot.statut)}`}>
                                            {lot.statut}
                                        </span>
                                    </div>
                                    
                                    <div className="lot-details">
                                        <div className="detail-row">
                                            <span className="label">Article:</span>
                                            <span className="value">{articleNom}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Famille:</span>
                                            <span className="value">{articleFamille}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Quantité totale:</span>
                                            <span className="value">{lot.quantite_lot} unités</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Quantité restante:</span>
                                            <span className="value" style={{
                                                color: lot.quantite_restante === 0 ? '#e74c3c' : 
                                                       lot.quantite_restante < lot.quantite_lot * 0.2 ? '#f39c12' : '#27ae60',
                                                fontWeight: 'bold'
                                            }}>
                                                {lot.quantite_restante} unités
                                            </span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Coût unitaire:</span>
                                            <span className="value">{parseFloat(lot.cout_unitaire).toFixed(2)} MAD</span>
                                        </div>
                                      
                                        <div className="detail-row">
                                            <span className="label">Date entrée:</span>
                                            <span className="value">{lot.date_entree}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Date péremption:</span>
                                            <span className="value" style={{
                                                color: new Date(lot.date_peremption) < new Date() ? '#e74c3c' : 
                                                       new Date(lot.date_peremption) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) ? '#f39c12' : '#27ae60'
                                            }}>
                                                {lot.date_peremption}
                                            </span>
                                        </div>
                                    </div>
                                    
                                    <div className="lot-footer">
                                        <div style={{display: 'flex', gap: '0.3rem'}}>
                                            <button 
                                                onClick={() => handleViewDetails(lot)}
                                                className="btn btn-outline" 
                                              
                                                title="Voir détails"
                                            >
                                                👁️ détails
                                            </button>
                                            <button 
                                                onClick={() => handleEdit(lot)}
                                                className="btn btn-outline" 
                                                
                                                title="Modifier"
                                            >
                                                ✏️ Modifier
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(lot.id_lot || lot.id, `Lot #${lot.id_lot} - ${articleNom}`)}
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

export default LotsList;
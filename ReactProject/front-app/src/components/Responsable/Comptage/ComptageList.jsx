// src/components/Responsable/Inventaire/Comptage/ComptageList.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
import './ComptageList.css';
const ComptageList = () => {
    // --- États du Composant ---
    const [comptages, setComptages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showForm, setShowForm] = useState(false);
    const [editingComptage, setEditingComptage] = useState(null);
    
    // --- États pour les données de sélection (Dépendances) ---
    const [inventaires, setInventaires] = useState([]);
    const [articles, setArticles] = useState([]);
    
    // --- États pour la recherche et les filtres ---
    const [searchTerm, setSearchTerm] = useState('');
    const [filterInventaire, setFilterInventaire] = useState('');
    
    // --- Attributs du Comptage SIMPLIFIÉ ---
    const [formData, setFormData] = useState({
        id_comptage: null,
        id_inventaire: '',   
        id_article: '',      
        quantite_reel: '',   
        ecart_quantite: 0,   
        ecart_valeur: 0,     
    });

    const API_URL = "http://127.0.0.1:8000/api";

    // --- Fonctions de base (API) ---

    const getAuthToken = () => {
        return localStorage.getItem("access_token");
    };

    const fetchData = useCallback(async (endpoint, setter) => {
        try {
            const token = getAuthToken();
            const response = await axios.get(`${API_URL}/${endpoint}/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setter(response.data);
            return response.data;
        } catch (err) {
            console.error(`Erreur chargement ${endpoint}:`, err);
            // Données de secours (Mocking)
            if (endpoint === 'inventaires') setter([{ id_inventaire: 1, nom: 'Inv 2025-01' }]);
            if (endpoint === 'articles') setter([{ id_article: 101, nom_article: 'Clé 12' }]);
            return [];
        }
    }, []);

    const fetchComptages = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const token = getAuthToken();
            const response = await axios.get(`${API_URL}/comptages/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setComptages(response.data);
        } catch (err) {
            console.error('Erreur API comptages:', err);
            setError(err.response?.data?.detail || err.message);
        } finally {
            setLoading(false);
        }
    }, []);
    
    useEffect(() => {
        fetchComptages();
        fetchData('inventaires', setInventaires);
        fetchData('articles', setArticles);
    }, [fetchComptages, fetchData]);

    // ✅ CORRECTION : Fonction pour obtenir la quantité théorique depuis l'API
    const getQuantiteTheorique = (comptage) => {
        const article = articles.find(a => a.id_article === comptage.id_article);
        // ✅ CORRECTION : Utiliser le champ calculé par l'API
        return article ? (article.quantite_stock_actuel || 0) : 0;
    };

    // ✅ CORRECTION : Fonction pour calculer l'écart en valeur absolue
    const getEcartAbsolu = (comptage) => {
        const quantiteTheorique = getQuantiteTheorique(comptage);
        return Math.abs(comptage.quantite_reel - quantiteTheorique);
    };

    // ✅ CORRECTION : Fonction pour calculer la valeur d'écart en valeur absolue
    const getEcartValeurAbsolu = (comptage) => {
        const article = articles.find(a => a.id_article === comptage.id_article);
        if (!article) return 0;
        
        const ecartAbsolu = getEcartAbsolu(comptage);
        return ecartAbsolu * parseFloat(article.prix_unitaire || 0);
    };

    // ✅ CORRECTION : Fonction pour déterminer le statut
    const getStatutComptage = (comptage) => {
        const quantiteTheorique = getQuantiteTheorique(comptage);
        const ecartAbsolu = getEcartAbsolu(comptage);
        
        if (ecartAbsolu === 0) return { texte: '✅ Conforme', classe: 'conforme' };
        if (ecartAbsolu <= 5) return { texte: '⚠️ Léger écart', classe: 'leger-ecart' };
        return { texte: '❌ Écart important', classe: 'ecart-important' };
    };

    // --- Logique du Formulaire ---

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const isEditing = !!editingComptage;

        const payload = {
            ...(isEditing && { id_comptage: formData.id_comptage }), 
            id_inventaire: parseInt(formData.id_inventaire),
            id_article: parseInt(formData.id_article),
            quantite_reel: parseFloat(formData.quantite_reel),
        };

        try {
            const token = getAuthToken();
            const method = isEditing ? 'put' : 'post';
            const url = isEditing 
                ? `${API_URL}/comptages/${editingComptage.id_comptage}/` 
                : `${API_URL}/comptages/`;
            
            await axios({
                method,
                url,
                data: payload,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
            });
            
            resetFormAndState();
            fetchComptages();
        } catch (err) {
            console.error('Erreur sauvegarde comptage:', err);
            alert('Erreur: ' + (err.response?.data?.detail || err.message));
        }
    };

    const resetFormAndState = () => {
        setFormData({ 
            id_comptage: null, 
            id_inventaire: '', 
            id_article: '',      
            quantite_reel: '',   
            ecart_quantite: 0,  
            ecart_valeur: 0,   
        });
        setShowForm(false);
        setEditingComptage(null);
    };

    const handleEdit = (comptage) => {
        setEditingComptage(comptage);
        setFormData({
            ...comptage,
            id_comptage: comptage.id_comptage,
            id_inventaire: String(comptage.id_inventaire || ''),
            id_article: String(comptage.id_article || ''),
            quantite_reel: String(comptage.quantite_reel || ''),
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('Êtes-vous sûr de vouloir supprimer cet enregistrement de comptage ?')) {
            try {
                const token = getAuthToken();
                await axios.delete(`${API_URL}/comptages/${id}/`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                fetchComptages();
            } catch (err) {
                console.error('Erreur suppression comptage:', err);
                alert('Erreur: ' + (err.response?.data?.detail || err.message));
            }
        }
    };
    
    // --- Fonctions d'aide à l'affichage ---
    const getNameById = (list, id, idKey, nameKey) => {
        const numericId = typeof id === 'string' ? parseInt(id) : id;
        const item = list.find(item => item[idKey] === numericId);
        return item ? item[nameKey] : 'N/A';
    };
    
    // ✅ CORRECTION : Fonction pour vérifier si l'article est dans l'inventaire
    const isArticleInInventaire = (inventaireId, articleId) => {
        const inventaire = inventaires.find(inv => inv.id_inventaire === inventaireId);
        if (!inventaire || !inventaire.articles_a_inventorier) return true; // Fallback
        
        return inventaire.articles_a_inventorier.some(
            article => article.id_article === articleId
        );
    };
    
    // --- Filtrage et Recherche ---
    const filteredComptages = comptages.filter(comp => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();

        if (filterInventaire && comp.id_inventaire !== parseInt(filterInventaire)) {
            return false;
        }

        const articleNom = getNameById(articles, comp.id_article, 'id_article', 'nom_article');
        
        return (
            articleNom.toLowerCase().includes(lowerCaseSearchTerm) ||
            String(comp.id_comptage).includes(lowerCaseSearchTerm)
        );
    });

    if (loading && comptages.length === 0) return (
        <div className="loading-container"><p>Chargement des comptages...</p></div>
    );
    if (error) return (
        <div className="error-container"><h3>Erreur de Chargement</h3><p>Impossible de charger les données: {error}</p></div>
    );
    
    // --- Rendu du Composant ---

    return (
        <div className="inventaire-page-container">
            
            {/* EN-TÊTE ET ACTIONS */}
            <div className="page-header-container">
                <div className="header-top">
                    <h1>📝 Gestion des Comptages ({filteredComptages.length})</h1>
                    <div className="header-actions">
                        <button className="btn-actualiser" onClick={fetchComptages}>
                            🔄 Actualiser
                        </button>
                        <button 
                            onClick={() => { resetFormAndState(); setShowForm(true); }}
                            className="btn-nouvel-inventaire"
                        >
                            ➕ Nouveau Comptage
                        </button>
                    </div>
                </div>

                {/* FILTRES ET RECHERCHE */}
                <div className="filters-search-bar">
                    <div className="filter-group">
                        <label htmlFor="filter-inventaire">Filtrer par Inventaire:</label>
                        <select 
                            id="filter-inventaire" 
                            value={filterInventaire} 
                            onChange={(e) => setFilterInventaire(e.target.value)}
                        >
                            <option value="">Tous les inventaires</option>
                            {inventaires.map(inv => (
                                <option key={inv.id_inventaire} value={inv.id_inventaire}>
                                    {inv.nom || `Inventaire #${inv.id_inventaire}`}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="filter-group search-input-container">
                        <label htmlFor="search-input">Recherche (Article, ID):</label>
                        <input 
                            type="search" 
                            id="search-input" 
                            placeholder="Rechercher par article ou ID..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            {/* GRILLE DES COMPTAGES (Cartes) */}
            <div className="inventaires-grid">
                {filteredComptages.length > 0 ? (
                    filteredComptages.map(comp => {
                        const statut = getStatutComptage(comp);
                        const quantiteTheorique = getQuantiteTheorique(comp);
                        const ecartAbsolu = getEcartAbsolu(comp);
                        const ecartValeurAbsolu = getEcartValeurAbsolu(comp);
                        const articleValide = isArticleInInventaire(comp.id_inventaire, comp.id_article);

                        return (
                            <div className="inventaire-card" key={comp.id_comptage}>
                                
                                <div className="inventaire-header">
                                    <h2>{getNameById(articles, comp.id_article, 'id_article', 'nom_article')}</h2>
                                    <span className={`statut-badge ${statut.classe}`}>
                                        {statut.texte}
                                    </span>
                                </div>

                                {!articleValide && (
                                    <div className="warning-banner">
                                        ⚠️ Cet article n'est pas dans l'inventaire programmé
                                    </div>
                                )}

                                <div className="detail-row">
                                    <span className="detail-label">ID Comptage:</span>
                                    <span className="detail-value" style={{ fontWeight: 700 }}>
                                        {comp.id_comptage}
                                    </span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Inventaire:</span>
                                    <span className="detail-value">
                                        {getNameById(inventaires, comp.id_inventaire, 'id_inventaire', 'nom') || `Inventaire #${comp.id_inventaire}`}
                                    </span>
                                </div>
                                
                                <hr style={{ margin: '10px 0', border: 'none', borderTop: '1px dotted #ccc' }}/>

                                <div className="detail-row">
                                    <span className="detail-label">Quantité Théorique:</span>
                                    <span className="detail-value">
                                        {quantiteTheorique}
                                    </span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Quantité Réelle:</span>
                                    <span className="detail-value" style={{ fontWeight: 700 }}>
                                        {comp.quantite_reel}
                                    </span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Écart Quantité:</span>
                                    <span className="detail-value" style={{ 
                                        color: ecartAbsolu === 0 ? 'var(--success-color)' : 'var(--warning-color)',
                                        fontWeight: ecartAbsolu > 0 ? 700 : 400
                                    }}>
                                        {ecartAbsolu} unités
                                    </span>
                                </div>
                                <div className="detail-row">
                                    <span className="detail-label">Écart Valeur:</span>
                                    <span className="detail-value" style={{ 
                                        color: ecartValeurAbsolu === 0 ? 'var(--success-color)' : 'var(--warning-color)',
                                        fontWeight: ecartValeurAbsolu > 0 ? 700 : 400
                                    }}>
                                        {ecartValeurAbsolu.toFixed(2)} €
                                    </span>
                                </div>

                                <div className="card-footer-actions">
                                    <button className="btn-modifier" onClick={() => handleEdit(comp)}>Modifier</button>
                                    <button className="btn-supprimer" onClick={() => handleDelete(comp.id_comptage)}>Supprimer</button>
                                </div>
                            </div>
                        );
                    })
                ) : (
                    <div className="no-data">
                        <h3>Aucun enregistrement de comptage trouvé.</h3>
                        <p>Lancez un nouveau comptage ou ajustez vos filtres.</p>
                    </div>
                )}
            </div>

            {/* --- Modale/Formulaire de Comptage SIMPLIFIÉ --- */}
            {showForm && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-form-header">
                            <h3>{editingComptage ? `✏️ Modifier Comptage #${formData.id_comptage}` : '✨ Enregistrer un Nouveau Comptage'}</h3>
                        </div>
                        <form onSubmit={handleSubmit} className="form-content-body">
                            
                            <div className="form-group">
                                <label>Inventaire lié *</label>
                                <select name="id_inventaire" value={formData.id_inventaire} onChange={handleInputChange} required >
                                    <option value="">Sélectionner un inventaire</option>
                                    {inventaires.map(inv => (
                                        <option key={inv.id_inventaire} value={inv.id_inventaire}>
                                            {inv.nom || `Inventaire #${inv.id_inventaire}`}
                                        </option>
                                    ))}
                                </select>
                            </div>
                            
                            <div className="form-group">
                                <label>Article *</label>
                                <select name="id_article" value={formData.id_article} onChange={handleInputChange} required >
                                    <option value="">Sélectionner l'article</option>
                                    {articles.map(art => (
                                        <option key={art.id_article} value={art.id_article}>
                                            {art.nom_article} 
                                            {/* ✅ CORRECTION : Utiliser le champ calculé par l'API */}
                                            {art.quantite_stock_actuel && ` (Stock: ${art.quantite_stock_actuel})`}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="form-group">
                                <label>Quantité Réelle Comptée *</label>
                                <input 
                                    type="number" 
                                    name="quantite_reel" 
                                    value={formData.quantite_reel} 
                                    onChange={handleInputChange} 
                                    required 
                                    step="1"
                                    min="0"
                                    placeholder="Saisir la quantité trouvée..."
                                />
                            </div>
                            
                            {/* Affichage des écarts calculés */}
                            {editingComptage && (
                                <>
                                    <div className="form-group">
                                        <label>Quantité Théorique (Calculé)</label>
                                        <input 
                                            type="text" 
                                            value={getQuantiteTheorique(editingComptage)} 
                                            readOnly 
                                            className="read-only-input" 
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Écart Quantité (Valeur Absolue)</label>
                                        <input 
                                            type="text" 
                                            value={`${getEcartAbsolu(editingComptage)} unités`} 
                                            readOnly 
                                            className="read-only-input" 
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Écart Valeur (Valeur Absolue)</label>
                                        <input 
                                            type="text" 
                                            value={`${getEcartValeurAbsolu(editingComptage).toFixed(2)} €`} 
                                            readOnly 
                                            className="read-only-input" 
                                        />
                                    </div>
                                </>
                            )}

                            <div className="form-buttons">
                                <button type="submit" className="btn-save">
                                    {editingComptage ? '💾 Sauvegarder' : '➕ Enregistrer'}
                                </button>
                                <button type="button" className="btn-cancel" onClick={resetFormAndState}>
                                    ❌ Annuler
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ComptageList;
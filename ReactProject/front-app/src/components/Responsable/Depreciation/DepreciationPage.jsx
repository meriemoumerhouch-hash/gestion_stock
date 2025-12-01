// src/components/Responsable/Stock/Depreciation/DepreciationPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import axios from 'axios';
// Assurez-vous d'importer vos styles pour les cartes, le header et la modale ici

const DepreciationPage = () => {
    // --- États du Composant ---
    const [depreciations, setDepreciations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [showForm, setShowForm] = useState(false);
    
    // --- État pour l'édition ---
    const [editingDepreciation, setEditingDepreciation] = useState(null); // Contient l'objet si on est en mode édition
    
    // --- États pour les données de sélection (Dépendances) ---
    const [lots, setLots] = useState([]);
    const [articles, setArticles] = useState([]);
    
    // --- États pour la recherche et les filtres ---
    const [searchTerm, setSearchTerm] = useState('');

    // --- États pour le Formulaire (Les attributs de la Dépréciation) ---
    const [formData, setFormData] = useState({
        id_depreciation: null, 
        id_lot: '', 
        date_depreciation: new Date().toISOString().slice(0, 10),
        montant_depreciation: '',
        nouveau_cout_unitaire: '', // Nouveau champ pour la saisie manuelle
        justification: '',
    });
    const [selectedLotDetails, setSelectedLotDetails] = useState(null); 

    const API_URL = "http://127.0.0.1:8000/api";

    // --- Fonctions de base (API & Utilitaires) ---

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
            return [];
        }
    }, []);

    const fetchDepreciations = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const token = getAuthToken();
            const response = await axios.get(`${API_URL}/depreciations/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            setDepreciations(response.data);
        } catch (err) {
            console.error('Erreur API dépréciations:', err);
            setError(err.response?.data?.detail || err.message);
        } finally {
            setLoading(false);
        }
    }, []);
    
    // Chargement initial
    useEffect(() => {
        fetchDepreciations();
        fetchData('lots', setLots);
        fetchData('articles', setArticles);
    }, [fetchDepreciations, fetchData]);


    // --- Logique du Formulaire ---

    const getArticleName = (id) => {
        const article = articles.find(a => a.id_article === id);
        return article ? article.nom_article : 'Article Inconnu';
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        if (name === 'id_lot') {
            const lot = lots.find(l => l.id_lot === parseInt(value));
            setSelectedLotDetails(lot);
        }
    };

    const resetFormAndState = () => {
        setFormData({
            id_depreciation: null,
            id_lot: '',
            date_depreciation: new Date().toISOString().slice(0, 10),
            montant_depreciation: '',
            nouveau_cout_unitaire: '',
            justification: '',
        });
        setEditingDepreciation(null);
        setSelectedLotDetails(null);
        setShowForm(false);
        setError(null);
    };


    const handleSubmit = async (e) => {
        e.preventDefault();
        
        const isEditing = !!editingDepreciation;
        const payload = {
            id_lot: parseInt(formData.id_lot),
            date_depreciation: formData.date_depreciation,
            montant_depreciation: parseFloat(formData.montant_depreciation),
            justification: formData.justification,
            // Inclure le nouveau coût unitaire s'il est fourni
            nouveau_cout_unitaire: formData.nouveau_cout_unitaire ? parseFloat(formData.nouveau_cout_unitaire) : null,
        };

        try {
            const token = getAuthToken();
            const method = isEditing ? 'put' : 'post';
            const url = isEditing 
                ? `${API_URL}/depreciations/${formData.id_depreciation}/` 
                : `${API_URL}/depreciations/`;

            await axios({
                method,
                url,
                data: payload,
                headers: { 'Authorization': `Bearer ${token}`, 'Content-Type': 'application/json' }
            });
            
            alert(`Dépréciation ${isEditing ? 'modifiée' : 'enregistrée'} avec succès !`);
            resetFormAndState();
            fetchDepreciations(); // Recharger la liste
        } catch (err) {
            console.error('Erreur enregistrement dépréciation:', err.response?.data || err.message);
            const errorMsg = err.response?.data?.detail || err.response?.data?.id_lot?.[0] || "Échec de l'enregistrement/modification. Vérifiez la logique côté serveur.";
            setError('Erreur: ' + errorMsg);
        }
    };
    
    // --- Logique d'Édition et Suppression ---

    const handleEdit = (depreciation) => {
        setEditingDepreciation(depreciation);
        
        // Trouver les détails du lot pour l'affichage/la référence
        const lot = lots.find(l => l.id_lot === depreciation.id_lot);
        setSelectedLotDetails(lot);

        setFormData({
            id_depreciation: depreciation.id_depreciation,
            id_lot: String(depreciation.id_lot), 
            date_depreciation: depreciation.date_depreciation,
            montant_depreciation: String(depreciation.montant_depreciation),
            // IMPORTANT : Remplir le nouveau champ si une valeur par défaut existe, sinon laisser vide
            nouveau_cout_unitaire: '', 
            justification: depreciation.justification || '',
        });
        setShowForm(true);
    };

    const handleDelete = async (id) => {
        if (window.confirm('ATTENTION : Supprimer cette dépréciation annulera l\'ajustement de coût sur le lot associé. Confirmez-vous la suppression ?')) {
            try {
                const token = getAuthToken();
                await axios.delete(`${API_URL}/depreciations/${id}/`, {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                fetchDepreciations();
                alert('Dépréciation supprimée avec succès et coût du lot réajusté.');
            } catch (err) {
                console.error('Erreur suppression dépréciation:', err);
                alert('Erreur: ' + (err.response?.data?.detail || err.message));
            }
        }
    };
    
    // --- Fonctions d'aide à l'affichage de la Liste ---

    const getArticleDetails = (depr) => {
        const lot = lots.find(l => l.id_lot === depr.id_lot);
        const articleId = lot ? lot.id_article : 'N/A';
        const article = articles.find(a => a.id_article === articleId);
        return { 
            name: article ? article.nom_article : 'Article Inconnu', 
            id: articleId 
        };
    };
    
    // --- Filtrage et Recherche ---
    const filteredDepreciations = depreciations.filter(depr => {
        const lowerCaseSearchTerm = searchTerm.toLowerCase();

        const lot = lots.find(l => l.id_lot === depr.id_lot);
        const lotArticleId = lot ? lot.id_article : null;
        const articleName = getArticleName(lotArticleId);
        
        return (
            String(depr.id_depreciation).includes(lowerCaseSearchTerm) ||
            String(depr.id_lot).includes(lowerCaseSearchTerm) ||
            String(depr.montant_depreciation).includes(lowerCaseSearchTerm) ||
            articleName.toLowerCase().includes(lowerCaseSearchTerm)
        );
    });
    
    if (loading && depreciations.length === 0) return (
        <div className="loading-container"><p>Chargement des dépréciations...</p></div>
    );

    const articleIdDisplay = selectedLotDetails ? selectedLotDetails.id_article : 'N/A';
    const currentCostDisplay = selectedLotDetails ? parseFloat(selectedLotDetails.cout_unitaire).toFixed(2) : 'N/A';
    
    // --- Rendu du Composant ---

    return (
        <div className="depreciation-page-container">
            
            {/* EN-TÊTE ET ACTIONS */}
            <div className="page-header-container">
                <div className="header-top">
                    <h1>💸 Historique des Dépréciations ({filteredDepreciations.length})</h1>
                    <div className="header-actions">
                        <button className="btn-actualiser" onClick={fetchDepreciations}>
                            🔄 Actualiser
                        </button>
                        <button 
                            onClick={() => { resetFormAndState(); setShowForm(true); }}
                            className="btn-nouvel-inventaire" 
                        >
                            ➕ Enregistrer une Dépréciation
                        </button>
                    </div>
                </div>

                {/* FILTRES ET RECHERCHE */}
                <div className="filters-search-bar">
                    <div className="filter-group search-input-container">
                        <label htmlFor="search-input">Recherche (Article, Lot, ID Dépréciation):</label>
                        <input 
                            type="search" 
                            id="search-input" 
                            placeholder="Rechercher une dépréciation..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                        />
                    </div>
                </div>
            </div>

            <hr/>

            {/* GRILLE DES DÉPRÉCIATIONS (Cartes) */}
            <div className="inventaires-grid">
                {filteredDepreciations.length > 0 ? (
                    filteredDepreciations.map(depr => {
                        const articleInfo = getArticleDetails(depr);
                        return (
                        <div className="inventaire-card" key={depr.id_depreciation}>
                            
                            <div className="inventaire-header">
                                <h2>{articleInfo.name}</h2>
                                <span className="statut-badge en-cours" style={{ fontWeight: 700 }}>
                                    ID Dépréciation: #{depr.id_depreciation}
                                </span>
                            </div>

                            {/* ATTRIBUT: Id article (dans sa propre ligne) */}
                            <div className="detail-row">
                                <span className="detail-label">ID Article:</span>
                                <span className="detail-value">
                                    {articleInfo.id}
                                </span>
                            </div>
                            
                            {/* ATTRIBUT: Id lot (dans sa propre ligne) */}
                            <div className="detail-row">
                                <span className="detail-label">ID Lot:</span>
                                <span className="detail-value">
                                    #{depr.id_lot}
                                </span>
                            </div>

                            {/* ATTRIBUT: Date depreciation */}
                            <div className="detail-row">
                                <span className="detail-label">Date Dépréciation:</span>
                                <span className="detail-value">
                                    {new Date(depr.date_depreciation).toLocaleDateString('fr-FR')}
                                </span>
                            </div>
                            
                            <hr style={{ margin: '10px 0', border: 'none', borderTop: '1px dotted #ccc' }}/>

                            {/* ATTRIBUT: Montant depreciation */}
                            <div className="detail-row">
                                <span className="detail-label">Montant Déprécié:</span>
                                <span className="detail-value" style={{ fontWeight: 700, color: 'var(--danger-color)' }}>
                                    {parseFloat(depr.montant_depreciation).toFixed(2)} €
                                </span>
                            </div>
                            
                            {/* Justification */}
                            <div className="detail-row">
                                <span className="detail-label">Justification:</span>
                                <span className="detail-value">
                                    {depr.justification || "N/A"}
                                </span>
                            </div>

                            {/* BOUTONS MODIFIER ET SUPPRIMER */}
                            <div className="card-footer-actions">
                                <button 
                                    className="btn-modifier" 
                                    onClick={() => handleEdit(depr)}
                                >
                                    ✏️ Modifier
                                </button>
                                <button 
                                    className="btn-supprimer" 
                                    onClick={() => handleDelete(depr.id_depreciation)}
                                >
                                    🗑️ Supprimer
                                </button>
                            </div>
                        </div>
                    )})
                ) : (
                    <div className="no-data">
                        <h3>Aucune dépréciation enregistrée.</h3>
                        <p>Enregistrez une dépréciation pour ajuster la valeur d'un lot.</p>
                    </div>
                )}
            </div>

            {/* --- Modale/Formulaire de Dépréciation --- */}
            {showForm && (
                <div className="modal-overlay">
                    <div className="modal-content">
                        <div className="modal-form-header">
                            <h3>{editingDepreciation ? `✏️ Modifier Dépréciation #${formData.id_depreciation}` : '💸 Enregistrer une Dépréciation de Lot'}</h3>
                        </div>
                        <form onSubmit={handleSubmit} className="form-content-body">
                            
                            {/* ATTRIBUT: Id lot */}
                            <div className="form-group">
                                <label>Lot concerné (Id lot) *</label>
                                <select 
                                    name="id_lot" 
                                    value={formData.id_lot} 
                                    onChange={handleInputChange} 
                                    required
                                   
                                >
                                    <option value="">Sélectionner un lot</option>
                                    {lots.map(lot => (
                                        <option key={lot.id_lot} value={lot.id_lot}>
                                            Lot #{lot.id_lot} - {getArticleName(lot.id_article)} (Restant: {lot.quantite_restante})
                                        </option>
                                    ))}
                                </select>
                                {editingDepreciation && <small>Le lot ne peut pas être modifié.</small>}
                            </div>

                            {/* ATTRIBUT: Id article (Affiché, non modifiable) */}
                            <div className="form-group">
                                <label>Article associé (Id article)</label>
                                <input 
                                    type="text" 
                                    value={articleIdDisplay} 
                                    readOnly 
                                    className="read-only-input"
                                    placeholder="Sélectionner un lot d'abord"
                                />
                            </div>
                            
                            {/* ATTRIBUT: Date depreciation */}
                            <div className="form-group">
                                <label>Date de la Dépréciation *</label>
                                <input 
                                    type="date" 
                                    name="date_depreciation" 
                                    value={formData.date_depreciation} 
                                    onChange={handleInputChange} 
                                    required 
                                />
                            </div>

                            {/* ATTRIBUT: Montant depreciation */}
                            <div className="form-group">
                                <label>Montant total de la Dépréciation (en €) *</label>
                                <input 
                                    type="number" 
                                    name="montant_depreciation" 
                                    value={formData.montant_depreciation} 
                                    onChange={handleInputChange} 
                                    required 
                                    step="0.01"
                                    min="0.01"
                                    placeholder="Ex: 50.00"
                                />
                                <small>Montant total perdu sur la valeur du lot.</small>
                            </div>
                            
                            {/* ATTRIBUT: Nouveau Cout Unitaire (MODIFIABLE) */}
                            <div className="form-group">
                                <label>Nouveau Coût Unitaire après Dépréciation (en €)</label>
                                <input 
                                    type="number" 
                                    name="nouveau_cout_unitaire"
                                    value={formData.nouveau_cout_unitaire}
                                    onChange={handleInputChange} 
                                    step="0.01"
                                    min="0.00"
                                    placeholder={currentCostDisplay !== 'N/A' ? `Coût actuel: ${currentCostDisplay} €` : 'Entrez le nouveau coût unitaire'}
                                />
                                <small>Optionnel. Laissez vide si le système doit calculer.</small>
                            </div>
                            
                            {/* Justification (Champ supplémentaire) */}
                            <div className="form-group">
                                <label>Justification (Optionnel)</label>
                                <textarea 
                                    name="justification" 
                                    value={formData.justification} 
                                    onChange={handleInputChange} 
                                    placeholder="Dommages, obsolescence, etc."
                                />
                            </div>

                            {/* Actions */}
                            <div className="form-buttons">
                                <button type="submit" className="btn-save" disabled={!formData.id_lot}>
                                    {editingDepreciation ? '💾 Sauvegarder Modification' : '✅ Enregistrer la Dépréciation'}
                                </button>
                                <button type="button" className="btn-cancel" onClick={resetFormAndState}>
                                    ❌ Annuler
                                </button>
                            </div>
                            {error && <div className="error-message">{error}</div>}
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DepreciationPage;
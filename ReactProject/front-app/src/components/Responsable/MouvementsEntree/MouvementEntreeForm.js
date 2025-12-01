import React, { useState, useEffect } from 'react';
import { mouvementsEntreeAPI, articlesAPI, lotsAPI } from '../../../services/api';
import './MouvementEntreeForm.css';

const MouvementEntreeForm = ({ mouvement, mode = 'add', onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        id_article: '',
        id_lot: '',
        date_entree: new Date().toISOString().split('T')[0],
        type_entree: '',
        documents_reglementaires: ''
    });
    
    const [articles, setArticles] = useState([]);
    const [lots, setLots] = useState([]);
    const [filteredLots, setFilteredLots] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [articlesLoading, setArticlesLoading] = useState(true);
    const [lotsLoading, setLotsLoading] = useState(true);

    // Charger les articles et lots
    useEffect(() => {
        loadArticlesAndLots();
    }, []);

    // Pré-remplir en mode édition
    useEffect(() => {
        if (mode === 'edit' && mouvement) {
            console.log('📝 Pré-remplissage formulaire mouvement entrée édition:', mouvement);
            setFormData({
                id_article: mouvement.id_article?.id_article || mouvement.id_article || '',
                id_lot: mouvement.id_lot?.id_lot || mouvement.id_lot || '',
                date_entree: mouvement.date_entree || new Date().toISOString().split('T')[0],
                type_entree: mouvement.type_entree || '',
                documents_reglementaires: mouvement.documents_reglementaires || ''
            });

            // Charger les lots pour l'article sélectionné
            if (mouvement.id_article && lots.length > 0) {
                const articleId = mouvement.id_article?.id_article || mouvement.id_article;
                const articleLots = lots.filter(lot => 
                    lot.id_article === parseInt(articleId) || 
                    lot.id_article?.id_article === parseInt(articleId)
                );
                setFilteredLots(articleLots);
            }
        }
    }, [mode, mouvement, lots]);

    // Filtrer les lots quand l'article change
    useEffect(() => {
        if (formData.id_article) {
            const articleLots = lots.filter(lot => 
                lot.id_article === parseInt(formData.id_article) || 
                lot.id_article?.id_article === parseInt(formData.id_article)
            );
            setFilteredLots(articleLots);
            
            // Réinitialiser le lot sélectionné si incompatible
            if (formData.id_lot && !articleLots.some(lot => 
                lot.id_lot === parseInt(formData.id_lot) || 
                lot.id_lot?.id_lot === parseInt(formData.id_lot)
            )) {
                setFormData(prev => ({ ...prev, id_lot: '' }));
            }
        } else {
            setFilteredLots([]);
            setFormData(prev => ({ ...prev, id_lot: '' }));
        }
    }, [formData.id_article, lots]);

    const loadArticlesAndLots = async () => {
        try {
            setArticlesLoading(true);
            setLotsLoading(true);
            
            const [articlesResponse, lotsResponse] = await Promise.all([
                articlesAPI.getArticles(),
                lotsAPI.getLots()
            ]);
            
            setArticles(articlesResponse);
            setLots(lotsResponse);
            
        } catch (err) {
            console.error('❌ Erreur chargement données:', err);
            setError('Erreur lors du chargement des articles et lots');
        } finally {
            setArticlesLoading(false);
            setLotsLoading(false);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const submitData = {
                id_article: parseInt(formData.id_article),
                id_lot: parseInt(formData.id_lot),
                date_entree: formData.date_entree,
                type_entree: formData.type_entree,
                documents_reglementaires: formData.documents_reglementaires || '',
            };

            console.log('📤 Données envoyées à Django:', submitData);

            let response;
            
            if (mode === 'add') {
                response = await mouvementsEntreeAPI.createMouvementEntree(submitData);
                console.log('✅ Mouvement d\'entrée créé avec succès:', response);
            } else if (mode === 'edit' && mouvement) {
                const mouvementId = mouvement.id_entree;
                response = await mouvementsEntreeAPI.updateMouvementEntree(mouvementId, submitData);
                console.log('✅ Mouvement d\'entrée modifié avec succès:', response);
            }
            
            if (onSuccess) {
                onSuccess(response);
            }
            
        } catch (err) {
            console.error(`❌ Erreur ${mode === 'add' ? 'création' : 'modification'} mouvement entrée:`, err);
            console.error('❌ Détails erreur:', err.response?.data);
            
            if (err.response?.data) {
                const errorDetails = Object.entries(err.response.data)
                    .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
                    .join(' | ');
                setError(`Erreur de validation: ${errorDetails}`);
            } else {
                setError(err.message || `Erreur lors de la ${mode === 'add' ? 'création' : 'modification'} du mouvement d'entrée`);
            }
        } finally {
            setLoading(false);
        }
    };

    const getSelectedArticle = () => {
        return articles.find(article => 
            article.id_article === parseInt(formData.id_article)
        );
    };

    const getSelectedLot = () => {
        return lots.find(lot => 
            lot.id_lot === parseInt(formData.id_lot)
        );
    };

    return (
        <div className="mouvement-entree-form-container">
            <div className="mouvement-entree-form-header">
                <h2>{mode === 'add' ? '📥 Nouvelle Entrée de Stock' : '✏️ Modifier l\'Entrée'}</h2>
                <p>{mode === 'add' ? 'Enregistrez un nouveau mouvement d\'entrée de stock' : 'Modifiez les informations de l\'entrée'}</p>
            </div>

            {error && (
                <div className="error-message">
                    ❌ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="mouvement-entree-form">
                {/* Section Article et Lot */}
                <fieldset className="form-section">
                    <legend>📦 Sélection de l'Article et du Lot</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="id_article">Article *</label>
                            <select
                                id="id_article"
                                name="id_article"
                                value={formData.id_article}
                                onChange={handleChange}
                                required
                                disabled={articlesLoading}
                            >
                                <option value="">Sélectionnez un article</option>
                                {articles.map(article => (
                                    <option key={article.id_article} value={article.id_article}>
                                        {article.nom_article} ({article.famille}) - Stock: {article.quantite_stock_actuel || 0}
                                    </option>
                                ))}
                            </select>
                            {articlesLoading && <small>Chargement des articles...</small>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="id_lot">Lot *</label>
                            <select
                                id="id_lot"
                                name="id_lot"
                                value={formData.id_lot}
                                onChange={handleChange}
                                required
                                disabled={!formData.id_article || lotsLoading}
                            >
                                <option value="">Sélectionnez un lot</option>
                                {filteredLots.map(lot => (
                                    <option key={lot.id_lot} value={lot.id_lot}>
                                        Lot #{lot.id_lot} - Restant: {lot.quantite_restante} - Péremption: {lot.date_peremption}
                                    </option>
                                ))}
                            </select>
                            {!formData.id_article && <small>Sélectionnez d'abord un article</small>}
                            {formData.id_article && filteredLots.length === 0 && !lotsLoading && (
                                <small className="warning-text">Aucun lot disponible pour cet article</small>
                            )}
                        </div>
                    </div>
                </fieldset>

                {/* Section Date et Type */}
                <fieldset className="form-section">
                    <legend>📅 Informations de l'Entrée</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="date_entree">Date d'entrée *</label>
                            <input
                                type="date"
                                id="date_entree"
                                name="date_entree"
                                value={formData.date_entree}
                                onChange={handleChange}
                                required
                            />
                            <small>Date à laquelle les articles sont entrés en stock</small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="type_entree">Type d'entrée *</label>
                            <select
                                id="type_entree"
                                name="type_entree"
                                value={formData.type_entree}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Sélectionnez un type</option>
                                <option value="achat">Achat</option>
                                <option value="transfert">Transfert</option>
                                <option value="retour">Retour</option>
                            </select>
                            <small>Origine de l'entrée en stock</small>
                        </div>
                    </div>
                </fieldset>

                {/* Section Documents */}
                <fieldset className="form-section">
                    <legend>📄 Documents Règlementaires</legend>
                    
                    <div className="form-group">
                        <label htmlFor="documents_reglementaires">Référence documents (optionnel)</label>
                        <textarea
                            id="documents_reglementaires"
                            name="documents_reglementaires"
                            value={formData.documents_reglementaires}
                            onChange={handleChange}
                            placeholder="Ex: Facture #12345, Bon de livraison, etc."
                            rows="3"
                        />
                        <small>Référence des documents justificatifs (facture, bon de livraison, etc.)</small>
                    </div>
                </fieldset>

                {/* Résumé */}
                {formData.id_article && formData.id_lot && (
                    <div className="summary-section">
                        <h4>📋 Récapitulatif</h4>
                        <div className="summary-grid">
                            <div className="summary-item">
                                <span>Article:</span>
                                <strong>{getSelectedArticle()?.nom_article || 'N/A'}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Lot:</span>
                                <strong>#{formData.id_lot}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Date:</span>
                                <strong>{formData.date_entree}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Type:</span>
                                <strong>{formData.type_entree || 'Non spécifié'}</strong>
                            </div>
                        </div>
                    </div>
                )}

                {/* Actions */}
                <div className="form-actions">
                    <button 
                        type="button" 
                        onClick={onCancel}
                        className="btn btn-secondary"
                        disabled={loading}
                    >
                        Annuler
                    </button>
                    <button 
                        type="submit" 
                        disabled={loading || !formData.id_article || !formData.id_lot || !formData.date_entree || !formData.type_entree}
                        className="btn btn-primary"
                    >
                        {loading 
                            ? (mode === 'add' ? 'Création en cours...' : 'Modification en cours...')
                            : (mode === 'add' ? 'Enregistrer l\'entrée' : 'Modifier l\'entrée')
                        }
                    </button>
                </div>
            </form>
        </div>
    );
};

export default MouvementEntreeForm;
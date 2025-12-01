import React, { useState, useEffect } from 'react';
import { mouvementsSortieExterneAPI, articlesAPI, lotsAPI } from '../../../services/api';
import './MouvementSortieExterneForm.css';

const MouvementSortieExterneForm = ({ mouvement, mode = 'add', onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        id_article: '',
        id_lot: '',
        quantite_sortie: '1',  // ✅ CORRIGÉ
        date_sortie: new Date().toISOString().split('T')[0],
        type_sortie: '',       // ✅ CORRIGÉ
        documents_reglementaires: ''  // ✅ CORRIGÉ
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
            console.log('📝 Pré-remplissage formulaire mouvement édition:', mouvement);
            setFormData({
                id_article: mouvement.id_article?.id_article || mouvement.id_article || '',
                id_lot: mouvement.id_lot?.id_lot || mouvement.id_lot || '',
                quantite_sortie: mouvement.quantite_sortie?.toString() || '1',  // ✅ CORRIGÉ
                date_sortie: mouvement.date_sortie || new Date().toISOString().split('T')[0],
                type_sortie: mouvement.type_sortie || '',  // ✅ CORRIGÉ
                documents_reglementaires: mouvement.documents_reglementaires || ''  // ✅ CORRIGÉ
            });

            // Charger les lots pour l'article sélectionné en mode édition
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

    const getAvailableQuantity = () => {
        if (!formData.id_lot) return 0;
        
        const selectedLot = lots.find(lot => 
            lot.id_lot === parseInt(formData.id_lot) || 
            lot.id_lot?.id_lot === parseInt(formData.id_lot)
        );
        
        if (!selectedLot) return 0;
        
        // En mode édition, ajouter la quantité actuelle
        if (mode === 'edit' && mouvement) {
            const quantiteActuelle = mouvement.quantite_sortie || 0;
            return selectedLot.quantite_restante + quantiteActuelle;
        }
        
        return selectedLot.quantite_restante;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Validation
            const availableQty = getAvailableQuantity();
            if (parseInt(formData.quantite_sortie) > availableQty) {  // ✅ CORRIGÉ
                setError(`Quantité insuffisante! Stock disponible: ${availableQty} unités`);
                setLoading(false);
                return;
            }

            // ✅ CORRECTION: Préparer les données avec les BONS noms de champs
            const submitData = {
                id_article: parseInt(formData.id_article),
                id_lot: parseInt(formData.id_lot),
                quantite_sortie: parseInt(formData.quantite_sortie),  // ✅ CORRIGÉ
                date_sortie: formData.date_sortie,
                type_sortie: formData.type_sortie,  // ✅ CORRIGÉ
                documents_reglementaires: formData.documents_reglementaires || '',  // ✅ CORRIGÉ
            };

            console.log('📤 Données CORRIGÉES envoyées à Django:', submitData);

            let response;
            
            if (mode === 'add') {
                response = await mouvementsSortieExterneAPI.createMouvement(submitData);
                console.log('✅ Mouvement créé avec succès:', response);
            } else if (mode === 'edit' && mouvement) {
                const mouvementId = mouvement.id_sortie_externe || mouvement.id;
                response = await mouvementsSortieExterneAPI.updateMouvement(mouvementId, submitData);
                console.log('✅ Mouvement modifié avec succès:', response);
            }
            
            if (onSuccess) {
                onSuccess(response);
            }
            
        } catch (err) {
            console.error(`❌ Erreur ${mode === 'add' ? 'création' : 'modification'} mouvement:`, err);
            console.error('❌ Détails erreur:', err.response?.data);
            
            // Affichage détaillé des erreurs Django
            if (err.response?.data) {
                const errorDetails = Object.entries(err.response.data)
                    .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
                    .join(' | ');
                setError(`Erreur de validation: ${errorDetails}`);
            } else {
                setError(err.message || `Erreur lors de la ${mode === 'add' ? 'création' : 'modification'} du mouvement`);
            }
        } finally {
            setLoading(false);
        }
    };

    const getSelectedArticle = () => {
        return articles.find(article => 
            article.id_article === parseInt(formData.id_article) ||
            article.id === parseInt(formData.id_article)
        );
    };

    const getSelectedLot = () => {
        return lots.find(lot => 
            lot.id_lot === parseInt(formData.id_lot) ||
            lot.id === parseInt(formData.id_lot)
        );
    };

    return (
        <div className="mouvement-form-container">
            <div className="mouvement-form-header">
                <h2>{mode === 'add' ? '📤 Nouvelle Sortie Externe' : '✏️ Modifier la Sortie'}</h2>
                <p>{mode === 'add' ? 'Enregistrez un nouveau mouvement de sortie externe' : 'Modifiez les informations de la sortie'}</p>
            </div>

            {error && (
                <div className="error-message">
                    ❌ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="mouvement-form">
                {/* Section Article et Lot */}
                <fieldset className="form-section">
                    <legend>📦 Sélection de l&#39;Article et du Lot</legend>
                    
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
                                    <option key={article.id_article || article.id} value={article.id_article || article.id}>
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
                                    <option key={lot.id_lot || lot.id} value={lot.id_lot || lot.id}>
                                        Lot #{lot.id_lot} - Restant: {lot.quantite_restante} - Péremption: {lot.date_peremption}
                                    </option>
                                ))}
                            </select>
                            {!formData.id_article && <small>Sélectionnez d&#39;abord un article</small>}
                            {formData.id_article && filteredLots.length === 0 && !lotsLoading && (
                                <small className="warning-text">Aucun lot disponible pour cet article</small>
                            )}
                        </div>
                    </div>

                    {formData.id_lot && (
                        <div className="stock-info">
                            <div className="info-item">
                                <span className="info-label">Quantité disponible:</span>
                                <span className="info-value">{getAvailableQuantity()} unités</span>
                            </div>
                            <div className="info-item">
                                <span className="info-label">Date de péremption:</span>
                                <span className="info-value">{getSelectedLot()?.date_peremption || 'N/A'}</span>
                            </div>
                        </div>
                    )}
                </fieldset>

                {/* Section Quantité et Date */}
                <fieldset className="form-section">
                    <legend>📊 Détails de la Sortie</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="quantite_sortie">Quantité *</label>  {/* ✅ CORRIGÉ */}
                            <input
                                type="number"
                                id="quantite_sortie"
                                name="quantite_sortie"  /* ✅ CORRIGÉ */
                                value={formData.quantite_sortie}  /* ✅ CORRIGÉ */
                                onChange={handleChange}
                                min="1"
                                max={getAvailableQuantity()}
                                required
                                disabled={!formData.id_lot}
                            />
                            <small>
                                Maximum: {getAvailableQuantity()} unités
                                {parseInt(formData.quantite_sortie) > getAvailableQuantity() && ( /* ✅ CORRIGÉ */
                                    <span className="warning-text"> - Quantité trop élevée!</span>
                                )}
                            </small>
                        </div>

                        <div className="form-group">
                            <label htmlFor="date_sortie">Date de sortie *</label>
                            <input
                                type="date"
                                id="date_sortie"
                                name="date_sortie"
                                value={formData.date_sortie}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>
                </fieldset>

                {/* Section Type et Documents */}
                <fieldset className="form-section">
                    <legend>👤 Information de la Sortie</legend>
                    
                    <div className="form-group">
                        <label htmlFor="type_sortie">Type de sortie *</label>  {/* ✅ CORRIGÉ */}
                        <select
                            id="type_sortie"
                            name="type_sortie" /* ✅ CORRIGÉ */
                            value={formData.type_sortie} /* ✅ CORRIGÉ */
                            onChange={handleChange}
                            required
                        >
                            <option value="">Sélectionnez un type</option>
                            <option value="vente">Vente</option>
                            <option value="transfert">Transfert</option>
                            <option value="consommation">Consommation</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="documents_reglementaires">Documents réglementaires (optionnel)</label>  {/* ✅ CORRIGÉ */}
                        <textarea
                            id="documents_reglementaires"
                            name="documents_reglementaires"  /* ✅ CORRIGÉ */
                            value={formData.documents_reglementaires}  /* ✅ CORRIGÉ */
                            onChange={handleChange}
                            placeholder="Référence des documents..."
                            rows="3"
                        />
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
                                <span>Quantité:</span>
                                <strong>{formData.quantite_sortie} unités</strong>  {/* ✅ CORRIGÉ */}
                            </div>
                            <div className="summary-item">
                                <span>Type:</span>
                                <strong>{formData.type_sortie || 'Non spécifié'}</strong>  {/* ✅ CORRIGÉ */}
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
                        disabled={loading || !formData.id_article || !formData.id_lot}
                        className="btn btn-primary"
                    >
                        {loading 
                            ? (mode === 'add' ? 'Création en cours...' : 'Modification en cours...')
                            : (mode === 'add' ? 'Enregistrer la sortie' : 'Modifier la sortie')
                        }
                    </button>
                </div>
            </form>
        </div>
    );
};

export default MouvementSortieExterneForm;
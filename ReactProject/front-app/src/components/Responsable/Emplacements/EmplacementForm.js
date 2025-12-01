import React, { useState, useEffect } from 'react';
import { emplacementsAPI, articlesAPI, lotsAPI } from '../../../services/api';
import './EmplacementForm.css';

const EmplacementForm = ({ emplacement, mode = 'add', onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        zone_physique: '',
        rack: '',
        etagere: '',
        id_article: '',
        capacite_max: '',
        capacite_actuelle: ''
    });
    
    const [articles, setArticles] = useState([]);
    const [lots, setLots] = useState([]);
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
        if (mode === 'edit' && emplacement) {
            console.log('📝 Pré-remplissage formulaire emplacement édition:', emplacement);
            setFormData({
                zone_physique: emplacement.zone_physique || '',
                rack: emplacement.rack?.toString() || '',
                etagere: emplacement.etagere || '',
                id_article: emplacement.id_article || '',
                capacite_max: emplacement.capacite_max?.toString() || '',
                capacite_actuelle: emplacement.capacite_actuelle?.toString() || ''
            });
        }
    }, [mode, emplacement]);

    // Calculer la capacité auto quand l'article change
    useEffect(() => {
        if (formData.id_article) {
            calculateCapaciteAuto(formData.id_article);
        } else {
            // Si aucun article sélectionné, réinitialiser la capacité max
            setFormData(prev => ({ ...prev, capacite_max: '' }));
        }
    }, [formData.id_article]);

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
            console.error('❌ Erreur chargement articles/lots:', err);
            setError('Erreur lors du chargement des données');
        } finally {
            setArticlesLoading(false);
            setLotsLoading(false);
        }
    };

    const calculateCapaciteAuto = (articleId) => {
        try {
            // Trouver le premier lot de cet article
            const lotArticle = lots.find(lot => 
                lot.id_article === parseInt(articleId) || 
                lot.id_article?.id_article === parseInt(articleId)
            );
            
            if (lotArticle) {
                // Mapping des capacités selon le PROCHÉ
                const capacites = { 
                    1: 5,     // Proche=1 → Capacité=5
                    20: 50,   // Proche=20 → Capacité=50  
                    100: 300  // Proche=100 → Capacité=300
                };
                
                const procheReel = lotArticle.proche;
                const capaciteAuto = capacites[procheReel] || 5; // Défaut 5 si proche inconnu
                
                console.log(`🎯 Calcul capacité auto: Proche=${procheReel} → Capacité=${capaciteAuto}`);
                
                // Remplir AUTOMATIQUEMENT la capacité max
                setFormData(prev => ({ 
                    ...prev, 
                    capacite_max: capaciteAuto.toString() 
                }));
            } else {
                console.warn('⚠️ Aucun lot trouvé pour cet article, utilisation capacité par défaut');
                setFormData(prev => ({ 
                    ...prev, 
                    capacite_max: '5' // Capacité par défaut
                }));
            }
        } catch (err) {
            console.error('❌ Erreur calcul capacité auto:', err);
            // En cas d'erreur, capacité par défaut
            setFormData(prev => ({ 
                ...prev, 
                capacite_max: '5' 
            }));
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        
        // Si l'article change, la capacité max sera recalculée automatiquement
        if (name === 'id_article') {
            setFormData(prev => ({
                ...prev,
                [name]: value,
                capacite_max: '' // Réinitialiser temporairement
            }));
        } else {
            setFormData(prev => ({
                ...prev,
                [name]: value
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Validation
            if (parseInt(formData.capacite_actuelle) > parseInt(formData.capacite_max)) {
                setError('La capacité actuelle ne peut pas dépasser la capacité maximale');
                setLoading(false);
                return;
            }

            const submitData = {
                zone_physique: formData.zone_physique,
                rack: parseInt(formData.rack),
                etagere: formData.etagere,
                id_article: formData.id_article ? parseInt(formData.id_article) : null,
                capacite_max: parseInt(formData.capacite_max),
                capacite_actuelle: parseInt(formData.capacite_actuelle) || 0
            };

            console.log('📤 Données envoyées à Django:', submitData);

            let response;
            
            if (mode === 'add') {
                response = await emplacementsAPI.createEmplacement(submitData);
                console.log('✅ Emplacement créé avec succès:', response);
            } else if (mode === 'edit' && emplacement) {
                const emplacementId = emplacement.id_emplacement;
                response = await emplacementsAPI.updateEmplacement(emplacementId, submitData);
                console.log('✅ Emplacement modifié avec succès:', response);
            }
            
            if (onSuccess) {
                onSuccess(response);
            }
            
        } catch (err) {
            console.error(`❌ Erreur ${mode === 'add' ? 'création' : 'modification'} emplacement:`, err);
            console.error('❌ Détails erreur:', err.response?.data);
            
            if (err.response?.data) {
                const errorDetails = Object.entries(err.response.data)
                    .map(([field, errors]) => `${field}: ${Array.isArray(errors) ? errors.join(', ') : errors}`)
                    .join(' | ');
                setError(`Erreur de validation: ${errorDetails}`);
            } else {
                setError(err.message || `Erreur lors de la ${mode === 'add' ? 'création' : 'modification'} de l'emplacement`);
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
            lot.id_article === parseInt(formData.id_article) || 
            lot.id_article?.id_article === parseInt(formData.id_article)
        );
    };

    return (
        <div className="emplacement-form-container">
            <div className="emplacement-form-header">
                <h2>{mode === 'add' ? '📍 Nouvel Emplacement' : '✏️ Modifier l\'Emplacement'}</h2>
                <p>{mode === 'add' ? 'Créez un nouvel emplacement de stockage' : 'Modifiez les informations de l\'emplacement'}</p>
            </div>

            {error && (
                <div className="error-message">
                    ❌ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="emplacement-form">
                {/* Section Informations de base */}
                <fieldset className="form-section">
                    <legend>📋 Informations de base</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="zone_physique">Zone physique *</label>
                            <select
                                id="zone_physique"
                                name="zone_physique"
                                value={formData.zone_physique}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Sélectionnez une zone</option>
                                <option value="préparation">Préparation</option>
                                <option value="stockage">Stockage</option>
                                <option value="retours">Retours</option>
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="rack">Rack *</label>
                            <input
                                type="number"
                                id="rack"
                                name="rack"
                                value={formData.rack}
                                onChange={handleChange}
                                min="1"
                                required
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="etagere">Étagère *</label>
                            <input
                                type="text"
                                id="etagere"
                                name="etagere"
                                value={formData.etagere}
                                onChange={handleChange}
                                placeholder="Ex: A1, B2, etc."
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="id_article">Article affecté</label>
                            <select
                                id="id_article"
                                name="id_article"
                                value={formData.id_article}
                                onChange={handleChange}
                                disabled={articlesLoading}
                            >
                                <option value="">Aucun article (emplacement vide)</option>
                                {articles.map(article => (
                                    <option key={article.id_article} value={article.id_article}>
                                        {article.nom_article} ({article.famille}) - Stock: {article.quantite_stock_actuel || 0}
                                    </option>
                                ))}
                            </select>
                            {articlesLoading && <small>Chargement des articles...</small>}
                        </div>
                    </div>
                </fieldset>

                {/* Section Capacités */}
                <fieldset className="form-section">
                    <legend>📊 Capacités</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="capacite_max">Capacité maximale *</label>
                            <input
                                type="number"
                                id="capacite_max"
                                name="capacite_max"
                                value={formData.capacite_max}
                                onChange={handleChange}
                                min="1"
                                required
                                readOnly={!!formData.id_article} // ✅ NON MODIFIABLE si article sélectionné
                                className={formData.id_article ? 'read-only-field' : ''}
                            />
                            {formData.id_article && (
                                <small className="info-text">
                                    🔒 Capacité automatique selon le PROCHÉ de l'article
                                    {getSelectedLot() && (
                                        <span> (Proche: {getSelectedLot().proche})</span>
                                    )}
                                </small>
                            )}
                            {!formData.id_article && (
                                <small>💡 Sélectionnez un article pour calcul automatique</small>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="capacite_actuelle">Capacité actuelle</label>
                            <input
                                type="number"
                                id="capacite_actuelle"
                                name="capacite_actuelle"
                                value={formData.capacite_actuelle}
                                onChange={handleChange}
                                min="0"
                                max={formData.capacite_max || undefined}
                            />
                            <small>
                                Maximum: {formData.capacite_max || 0} unités
                                {parseInt(formData.capacite_actuelle) > parseInt(formData.capacite_max) && (
                                    <span className="warning-text"> - Capacité trop élevée!</span>
                                )}
                            </small>
                        </div>
                    </div>

                    {/* Indicateur de taux d'occupation */}
                    {formData.capacite_max && (
                        <div className="occupation-preview">
                            <h4>Taux d'occupation:</h4>
                            <div className="progress-container">
                                <div 
                                    className="progress-bar"
                                    style={{ 
                                        width: `${Math.min(
                                            ((parseInt(formData.capacite_actuelle) || 0) / parseInt(formData.capacite_max)) * 100, 
                                            100
                                        )}%` 
                                    }}
                                ></div>
                                <span className="progress-text">
                                    {((parseInt(formData.capacite_actuelle) || 0) / parseInt(formData.capacite_max) * 100).toFixed(1)}%
                                </span>
                            </div>
                        </div>
                    )}
                </fieldset>

                {/* Résumé */}
                {(formData.zone_physique || formData.id_article) && (
                    <div className="summary-section">
                        <h4>📋 Récapitulatif</h4>
                        <div className="summary-grid">
                            <div className="summary-item">
                                <span>Zone:</span>
                                <strong>{formData.zone_physique || 'Non définie'}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Rack:</span>
                                <strong>{formData.rack || 'Non défini'}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Étagère:</span>
                                <strong>{formData.etagere || 'Non définie'}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Article:</span>
                                <strong>{getSelectedArticle()?.nom_article || 'Aucun'}</strong>
                            </div>
                            <div className="summary-item">
                                <span>Capacité max:</span>
                                <strong>
                                    {formData.capacite_max || 0} unités
                                    {formData.id_article && " (Auto)"}
                                </strong>
                            </div>
                            <div className="summary-item">
                                <span>Occupation:</span>
                                <strong>{formData.capacite_actuelle || 0} unités</strong>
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
                        disabled={loading || !formData.zone_physique || !formData.rack || !formData.etagere || !formData.capacite_max}
                        className="btn btn-primary"
                    >
                        {loading 
                            ? (mode === 'add' ? 'Création en cours...' : 'Modification en cours...')
                            : (mode === 'add' ? 'Créer l\'emplacement' : 'Modifier l\'emplacement')
                        }
                    </button>
                </div>
            </form>
        </div>
    );
};

export default EmplacementForm;
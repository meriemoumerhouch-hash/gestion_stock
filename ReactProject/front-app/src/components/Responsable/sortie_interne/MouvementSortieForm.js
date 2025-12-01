import React, { useState, useEffect } from 'react';
import { mouvementsAPI, articlesAPI, lotsAPI } from '../../../services/api';
import './MouvementSortieForm.css';

const MouvementSortieForm = ({ mouvement, mode = 'add', onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        id_article: '',
        id_lot: '',
        quantite_sortie: '',
        date_sortie: new Date().toISOString().split('T')[0],
        type_sortie: 'transfert_interne',
        valeur_sortie: 0
    });
    
    const [articles, setArticles] = useState([]);
    const [lots, setLots] = useState([]);
    const [filteredLots, setFilteredLots] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        loadArticles();
        loadLots();
    }, []);

    useEffect(() => {
        if (mode === 'edit' && mouvement) {
            console.log('📝 Pré-remplissage formulaire édition:', mouvement);
            setFormData({
                id_article: mouvement.id_article || '',
                id_lot: mouvement.id_lot || '',
                quantite_sortie: mouvement.quantite_sortie || '',
                date_sortie: mouvement.date_sortie || new Date().toISOString().split('T')[0],
                type_sortie: mouvement.type_sortie || 'transfert_interne',
                valeur_sortie: mouvement.valeur_sortie || 0
            });
        }
    }, [mode, mouvement]);

    // Quand l'article change, filtrer les lots disponibles
    useEffect(() => {
        if (formData.id_article) {
            const lotsFiltres = lots.filter(lot => 
                lot.id_article == formData.id_article && lot.quantite_restante > 0
            );
            setFilteredLots(lotsFiltres);
            
            // Réinitialiser la sélection du lot si l'article change
            if (!lotsFiltres.some(lot => lot.id_lot == formData.id_lot)) {
                setFormData(prev => ({ ...prev, id_lot: '' }));
            }
        } else {
            setFilteredLots([]);
        }
    }, [formData.id_article, lots]);

    const loadArticles = async () => {
        try {
            const articlesData = await articlesAPI.getArticles();
            setArticles(articlesData);
        } catch (err) {
            console.error('❌ Erreur chargement articles:', err);
        }
    };

    const loadLots = async () => {
        try {
            const lotsData = await lotsAPI.getLots();
            setLots(lotsData);
        } catch (err) {
            console.error('❌ Erreur chargement lots:', err);
        }
    };

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // Calculer la quantité maximale disponible dans le lot sélectionné
    const getQuantiteMaximale = () => {
        if (!formData.id_lot) return 0;
        const lotSelectionne = lots.find(lot => lot.id_lot == formData.id_lot);
        return lotSelectionne ? lotSelectionne.quantite_restante : 0;
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            const quantiteMax = getQuantiteMaximale();
            const quantiteDemandee = parseInt(formData.quantite_sortie);

            // Validation de la quantité
            if (quantiteDemandee > quantiteMax) {
                setError(`❌ Quantité insuffisante dans le lot. Disponible: ${quantiteMax} unités`);
                setLoading(false);
                return;
            }

            const submitData = {
                id_article: parseInt(formData.id_article),
                id_lot: parseInt(formData.id_lot),
                quantite_sortie: quantiteDemandee,
                date_sortie: formData.date_sortie,
                type_sortie: formData.type_sortie,
                valeur_sortie: formData.valeur_sortie || 0
            };

            console.log('📤 Données mouvement sortie:', submitData);

            let response;
            
            if (mode === 'add') {
                response = await mouvementsAPI.createSortie(submitData);
                console.log('✅ Mouvement sortie créé avec succès:', response);
            } else if (mode === 'edit' && mouvement) {
                const mouvementId = mouvement.id_sortie || mouvement.id_mouvement || mouvement.id;
                response = await mouvementsAPI.updateSortie(mouvementId, submitData);
                console.log('✅ Mouvement sortie modifié avec succès:', response);
            }
            
            if (onSuccess) {
                onSuccess(response);
            }
            
        } catch (err) {
            console.error('❌ Erreur mouvement sortie:', err);
            
            if (err.response?.status === 400) {
                const errorData = err.response.data;
                console.error('📋 Détails erreur 400:', errorData);
                
                if (typeof errorData === 'object') {
                    const errorMessages = [];
                    for (const [field, messages] of Object.entries(errorData)) {
                        errorMessages.push(`${field}: ${Array.isArray(messages) ? messages.join(', ') : messages}`);
                    }
                    setError(`Erreurs de validation:\n${errorMessages.join('\n')}`);
                } else {
                    setError(errorData || 'Données invalides. Vérifiez tous les champs.');
                }
            } else {
                setError(err.response?.data?.message || err.message || `Erreur lors de la ${mode === 'add' ? 'création' : 'modification'} du mouvement`);
            }
        } finally {
            setLoading(false);
        }
    };

    const getTypeSortieLabel = (type) => {
        const labels = {
            'transfert_interne': '🔄 Transfert Interne',
            'consommation_interne': '🏭 Consommation Interne', 
            'ajustement': '📊 Ajustement',
            'destruction': '🗑️ Destruction',
            'échantillon': '🔬 Échantillon'
        };
        return labels[type] || type;
    };

    return (
        <div className="mouvement-form-container">
            <div className="mouvement-form-header">
                <h2>{mode === 'add' ? '📤 Nouvelle Sortie Interne' : '✏️ Modifier la Sortie'}</h2>
                <p>{mode === 'add' ? 'Enregistrez un nouveau mouvement de sortie' : 'Modifiez les informations du mouvement'}</p>
            </div>

            {error && (
                <div className="error-message" style={{ whiteSpace: 'pre-line' }}>
                    ❌ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="mouvement-form">
                <fieldset className="form-section">
                    <legend>📋 Informations de base</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="id_article">Article *</label>
                            <select
                                id="id_article"
                                name="id_article"
                                value={formData.id_article}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Sélectionnez un article</option>
                                {articles.map(article => (
                                    <option key={article.id_article || article.id} value={article.id_article || article.id}>
                                        {article.nom_article} (Stock: {article.quantite_stock_actuel || 0})
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="id_lot">Lot *</label>
                            <select
                                id="id_lot"
                                name="id_lot"
                                value={formData.id_lot}
                                onChange={handleChange}
                                required
                                disabled={!formData.id_article}
                            >
                                <option value="">{formData.id_article ? 'Sélectionnez un lot' : 'Sélectionnez d\'abord un article'}</option>
                                {filteredLots.map(lot => (
                                    <option key={lot.id_lot || lot.id} value={lot.id_lot || lot.id}>
                                        {lot.numero_lot} (Disponible: {lot.quantite_restante || 0})
                                    </option>
                                ))}
                            </select>
                            {formData.id_article && filteredLots.length === 0 && (
                                <small style={{color: '#e74c3c'}}>
                                    ❌ Aucun lot disponible pour cet article
                                </small>
                            )}
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="quantite_sortie">Quantité *</label>
                            <input
                                type="number"
                                id="quantite_sortie"
                                name="quantite_sortie"
                                value={formData.quantite_sortie}
                                onChange={handleChange}
                                min="1"
                                max={getQuantiteMaximale()}
                                required
                                disabled={!formData.id_lot}
                                placeholder={formData.id_lot ? `Max: ${getQuantiteMaximale()}` : 'Sélectionnez un lot'}
                            />
                            {formData.id_lot && (
                                <small>
                                    📦 Disponible: <strong>{getQuantiteMaximale()}</strong> unités
                                </small>
                            )}
                        </div>

                        <div className="form-group">
                            <label htmlFor="date_sortie">Date sortie *</label>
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

                <fieldset className="form-section">
                    <legend>🎯 Type de sortie</legend>
                    
                    <div className="form-group">
                        <label htmlFor="type_sortie">Type de sortie *</label>
                        <select
                            id="type_sortie"
                            name="type_sortie"
                            value={formData.type_sortie}
                            onChange={handleChange}
                            required
                        >
                            <option value="transfert_interne">🔄 Transfert Interne</option>
                            <option value="consommation_interne">🏭 Consommation Interne</option>
                            <option value="ajustement">📊 Ajustement</option>
                            <option value="destruction">🗑️ Destruction</option>
                            <option value="échantillon">🔬 Échantillon</option>
                        </select>
                    </div>

                    <div className="form-group">
                        <label htmlFor="valeur_sortie">Valeur (€)</label>
                        <input
                            type="number"
                            id="valeur_sortie"
                            name="valeur_sortie"
                            value={formData.valeur_sortie}
                            onChange={handleChange}
                            step="0.01"
                            min="0"
                            placeholder="Calcul automatique si vide"
                        />
                        <small>Laissé vide pour calcul automatique</small>
                    </div>
                </fieldset>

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
                        disabled={loading || !formData.id_lot || !formData.id_article}
                        className="btn btn-primary"
                    >
                        {loading 
                            ? (mode === 'add' ? 'Création en cours...' : 'Modification en cours...')
                            : (mode === 'add' ? 'Créer la sortie' : 'Modifier la sortie')
                        }
                    </button>
                </div>
            </form>
        </div>
    );
};

export default MouvementSortieForm;
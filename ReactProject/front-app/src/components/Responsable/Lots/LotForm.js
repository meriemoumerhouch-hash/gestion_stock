import React, { useState, useEffect } from 'react';
import { lotsAPI, articlesAPI } from '../../../services/api';
import './LotForm.css';

const LotForm = ({ lot, mode = 'add', onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        id_article: '',
        date_peremption: '',
        statut: 'disponible',
        proche: 1,
        quantite_lot: '0',
        cout_unitaire: '0.00',
        date_entree: new Date().toISOString().split('T')[0],
        quantite_restante: '0'
    });
    
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const [articlesLoading, setArticlesLoading] = useState(true);

    // Charger les articles pour le select
    useEffect(() => {
        loadArticles();
    }, []);

    // Pré-remplir en mode édition
    useEffect(() => {
        if (mode === 'edit' && lot) {
            console.log('📝 Pré-remplissage formulaire lot édition:', lot);
            setFormData({
                id_article: lot.id_article?.id_article || lot.id_article || '',
                date_peremption: lot.date_peremption || '',
                statut: lot.statut || 'disponible',
                proche: lot.proche || 1,
                quantite_lot: lot.quantite_lot?.toString() || '0',
                cout_unitaire: lot.cout_unitaire?.toString() || '0.00',
                date_entree: lot.date_entree || new Date().toISOString().split('T')[0],
                quantite_restante: lot.quantite_restante?.toString() || '0'
            });
        }
    }, [mode, lot]);

    const loadArticles = async () => {
        try {
            setArticlesLoading(true);
            const response = await articlesAPI.getArticles();
            setArticles(response);
        } catch (err) {
            console.error('❌ Erreur chargement articles:', err);
            setError('Erreur lors du chargement des articles');
        } finally {
            setArticlesLoading(false);
        }
    };

    // Options pour les selects
    const statutOptions = [
        { value: 'disponible', label: 'Disponible' },
        { value: 'bloqué', label: 'Bloqué' },
        { value: 'réservé', label: 'Réservé' },
        { value: 'en contrôle', label: 'En contrôle' }
    ];

    const procheOptions = [
        { value: 1, label: '1 (Capacité: 5)' },
        { value: 20, label: '20 (Capacité: 50)' },
        { value: 100, label: '100 (Capacité: 300)' }
    ];

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));

        // Calcul automatique de la quantité restante si modification de la quantité du lot
        if (name === 'quantite_lot') {
            setFormData(prev => ({
                ...prev,
                quantite_restante: value
            }));
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            // Préparer les données pour l'API
            const submitData = {
                ...formData,
                id_article: parseInt(formData.id_article),
                proche: parseInt(formData.proche),
                quantite_lot: parseInt(formData.quantite_lot),
                cout_unitaire: parseFloat(formData.cout_unitaire),
                quantite_restante: parseInt(formData.quantite_restante)
            };

            let response;
            
            if (mode === 'add') {
                console.log('📤 Création nouveau lot:', submitData);
                response = await lotsAPI.createLot(submitData);
                console.log('✅ Lot créé avec succès:', response);
            } else if (mode === 'edit' && lot) {
                console.log('📤 Modification lot:', submitData);
                const lotId = lot.id_lot || lot.id;
                response = await lotsAPI.updateLot(lotId, submitData);
                console.log('✅ Lot modifié avec succès:', response);
            }
            
            if (onSuccess) {
                onSuccess(response);
            }
            
        } catch (err) {
            console.error(`❌ Erreur ${mode === 'add' ? 'création' : 'modification'} lot:`, err);
            setError(err.response?.data?.message || err.message || `Erreur lors de la ${mode === 'add' ? 'création' : 'modification'} du lot`);
        } finally {
            setLoading(false);
        }
    };

    const getCapaciteFromProche = (proche) => {
        const capacites = { 1: 5, 20: 50, 100: 300 };
        return capacites[parseInt(proche)] || 0;
    };

    return (
        <div className="lot-form-container">
            <div className="lot-form-header">
                <h2>{mode === 'add' ? '📦 Ajouter un Nouveau Lot' : '✏️ Modifier le Lot'}</h2>
                <p>{mode === 'add' ? 'Remplissez les informations pour créer un nouveau lot' : 'Modifiez les informations du lot'}</p>
            </div>

            {error && (
                <div className="error-message">
                    ❌ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="lot-form">
                {/* Section Informations de base */}
                <fieldset className="form-section">
                    <legend>📋 Informations du Lot</legend>
                    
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
                                        {article.nom_article} ({article.famille})
                                    </option>
                                ))}
                            </select>
                            {articlesLoading && <small>Chargement des articles...</small>}
                        </div>

                        <div className="form-group">
                            <label htmlFor="proche">Type de Proche *</label>
                            <select
                                id="proche"
                                name="proche"
                                value={formData.proche}
                                onChange={handleChange}
                                required
                            >
                                {procheOptions.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                            <small className="help-text">
                                Capacité correspondante: {getCapaciteFromProche(formData.proche)} unités
                            </small>
                        </div>
                    </div>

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
                        </div>

                        <div className="form-group">
                            <label htmlFor="date_peremption">Date de péremption *</label>
                            <input
                                type="date"
                                id="date_peremption"
                                name="date_peremption"
                                value={formData.date_peremption}
                                onChange={handleChange}
                                required
                            />
                        </div>
                    </div>
                </fieldset>

                {/* Section Quantités */}
                <fieldset className="form-section">
                    <legend>📊 Quantités et Coûts</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="quantite_lot">Quantité du Lot *</label>
                            <input
                                type="number"
                                id="quantite_lot"
                                name="quantite_lot"
                                value={formData.quantite_lot}
                                onChange={handleChange}
                                min="1"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="quantite_restante">Quantité Restante *</label>
                            <input
                                type="number"
                                id="quantite_restante"
                                name="quantite_restante"
                                value={formData.quantite_restante}
                                onChange={handleChange}
                                min="0"
                                max={formData.quantite_lot}
                                required
                            />
                        </div>
                    </div>

                    <div className="form-group">
                        <label htmlFor="cout_unitaire">Coût unitaire (MAD) *</label>
                        <input
                            type="number"
                            id="cout_unitaire"
                            name="cout_unitaire"
                            value={formData.cout_unitaire}
                            onChange={handleChange}
                            step="0.01"
                            min="0"
                            required
                        />
                    </div>
                </fieldset>

                {/* Section Statut */}
                <fieldset className="form-section">
                    <legend>📈 Statut du Lot</legend>
                    
                    <div className="form-group">
                        <label htmlFor="statut">Statut *</label>
                        <select
                            id="statut"
                            name="statut"
                            value={formData.statut}
                            onChange={handleChange}
                            required
                        >
                            {statutOptions.map(option => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </fieldset>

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
                        disabled={loading}
                        className="btn btn-primary"
                    >
                        {loading 
                            ? (mode === 'add' ? 'Création en cours...' : 'Modification en cours...')
                            : (mode === 'add' ? 'Créer le lot' : 'Modifier le lot')
                        }
                    </button>
                </div>
            </form>
        </div>
    );
};

export default LotForm;
import React, { useState, useEffect } from 'react';
import { articlesAPI } from '../../../services/api';
import './ArticleForm.css';

const ArticleForm = ({ article, mode = 'add', onSuccess, onCancel }) => {
    const [formData, setFormData] = useState({
        nom_article: '',
        description: '',
        famille: 'MP',
        sous_famille: '',
        categorie: '',
        unite_mesure: '',
        prix_unitaire: '0.00',
        date_peremption: '',
        statut: 'disponible',
        seuil_securite: '0',
        classe_abc: 'C',
        methode_valorisation: 'FIFO'
    });
    
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    // 🔥 CORRECTION : Ajoutez cet useEffect pour pré-remplir en mode édition
    useEffect(() => {
        if (mode === 'edit' && article) {
            console.log('📝 Pré-remplissage formulaire édition:', article);
            setFormData({
                nom_article: article.nom_article || '',
                description: article.description || '',
                famille: article.famille || 'MP',
                sous_famille: article.sous_famille || '',
                categorie: article.categorie || '',
                unite_mesure: article.unite_mesure || '',
                prix_unitaire: article.prix_unitaire || '0.00',
                date_peremption: article.date_peremption || '',
                statut: article.statut || 'disponible',
                seuil_securite: article.seuil_securite || '0',
                classe_abc: article.classe_abc || 'C',
                methode_valorisation: article.methode_valorisation || 'FIFO'
            });
        }
    }, [mode, article]);

    // Options pour les selects
    const familleOptions = [
        { value: 'MP', label: 'MP' },
        { value: 'PF', label: 'PF' },
        { value: 'SPF', label: 'SPF' },
        { value: 'P.RECH', label: 'P.RECH' },
        { value: 'consommable', label: 'Consommable' }
    ];

    const statutOptions = [
        { value: 'disponible', label: 'Disponible' },
        { value: 'bloqué', label: 'Bloqué' },
        { value: 'en contrôle', label: 'En contrôle' },
        { value: 'réservé', label: 'Réservé' }
    ];

    const methodeValorisationOptions = [
        { value: 'FIFO', label: 'FIFO' },
        { value: 'LIFO', label: 'LIFO' },
        { value: 'CMP', label: 'CMP' }
    ];

    const classeABCOptions = [
        { value: 'A', label: 'A' },
        { value: 'B', label: 'B' },
        { value: 'C', label: 'C' }
    ];

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({
            ...prev,
            [name]: value
        }));
    };

    // 🔥 CORRECTION : Gérez à la fois création et modification
    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');

        try {
            let response;
            
            if (mode === 'add') {
                console.log('📤 Création nouvel article:', formData);
                response = await articlesAPI.createArticle(formData);
                console.log('✅ Article créé avec succès:', response);
            } else if (mode === 'edit' && article) {
                console.log('📤 Modification article:', formData);
                const articleId = article.id_article || article.id;
                response = await articlesAPI.updateArticle(articleId, formData);
                console.log('✅ Article modifié avec succès:', response);
            }
            
            if (onSuccess) {
                onSuccess(response);
            }
            
        } catch (err) {
            console.error(`❌ Erreur ${mode === 'add' ? 'création' : 'modification'} article:`, err);
            setError(err.response?.data?.message || err.message || `Erreur lors de la ${mode === 'add' ? 'création' : 'modification'} de l'article`);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="article-form-container">
            <div className="article-form-header">
                {/* 🔥 CORRECTION : Affichez le bon titre selon le mode */}
                <h2>{mode === 'add' ? '➕ Ajouter un Nouvel Article' : '✏️ Modifier l\'Article'}</h2>
                <p>{mode === 'add' ? 'Remplissez les informations pour créer un nouvel article' : 'Modifiez les informations de l\'article'}</p>
            </div>

            {error && (
                <div className="error-message">
                    ❌ {error}
                </div>
            )}

            <form onSubmit={handleSubmit} className="article-form">
                {/* Section Informations de base */}
                <fieldset className="form-section">
                    <legend>📋 Informations de base</legend>
                    
                    <div className="form-group">
                        <label htmlFor="nom_article">Nom article *</label>
                        <input
                            type="text"
                            id="nom_article"
                            name="nom_article"
                            value={formData.nom_article}
                            onChange={handleChange}
                            required
                            placeholder="Ex: Produit A"
                        />
                    </div>

                    <div className="form-group">
                        <label htmlFor="description">Description</label>
                        <textarea
                            id="description"
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            rows="3"
                            placeholder="Description détaillée de l'article..."
                        />
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="famille">Famille *</label>
                            <select
                                id="famille"
                                name="famille"
                                value={formData.famille}
                                onChange={handleChange}
                                required
                            >
                                {familleOptions.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="form-group">
                            <label htmlFor="unite_mesure">Unité mesure *</label>
                            <input
                                type="text"
                                id="unite_mesure"
                                name="unite_mesure"
                                value={formData.unite_mesure}
                                onChange={handleChange}
                                required
                                placeholder="Ex: pièce, kg, litre..."
                            />
                        </div>
                    </div>

                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="sous_famille">Sous famille</label>
                            <input
                                type="text"
                                id="sous_famille"
                                name="sous_famille"
                                value={formData.sous_famille}
                                onChange={handleChange}
                                placeholder="Optionnel"
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="categorie">Catégorie</label>
                            <input
                                type="text"
                                id="categorie"
                                name="categorie"
                                value={formData.categorie}
                                onChange={handleChange}
                                placeholder="Optionnel"
                            />
                        </div>
                    </div>
                </fieldset>

                {/* Section Prix et Valorisation */}
                <fieldset className="form-section">
                    <legend>💰 Prix et Valorisation</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="prix_unitaire">Prix unitaire (MAD) *</label>
                            <input
                                type="number"
                                id="prix_unitaire"
                                name="prix_unitaire"
                                value={formData.prix_unitaire}
                                onChange={handleChange}
                                step="0.01"
                                min="0"
                                required
                            />
                        </div>

                        <div className="form-group">
                            <label htmlFor="methode_valorisation">Méthode valorisation *</label>
                            <select
                                id="methode_valorisation"
                                name="methode_valorisation"
                                value={formData.methode_valorisation}
                                onChange={handleChange}
                                required
                            >
                                {methodeValorisationOptions.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </fieldset>

                {/* Section Stock */}
                <fieldset className="form-section">
                    <legend>📦 Stock</legend>
                    
                    <div className="form-row">
                        <div className="form-group">
                            <label htmlFor="date_peremption">Date péremption</label>
                            <input
                                type="date"
                                id="date_peremption"
                                name="date_peremption"
                                value={formData.date_peremption}
                                onChange={handleChange}
                            />
                        </div>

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
                    </div>

                    <div className="form-group">
                        <label htmlFor="seuil_securite">Seuil sécurité *</label>
                        <input
                            type="number"
                            id="seuil_securite"
                            name="seuil_securite"
                            value={formData.seuil_securite}
                            onChange={handleChange}
                            min="0"
                            required
                            placeholder="Quantité minimale en stock"
                        />
                    </div>
                </fieldset>

                {/* Section Analyse ABC */}
                <fieldset className="form-section">
                    <legend>📈 Analyse ABC</legend>
                    
                    <div className="form-group">
                        <label htmlFor="classe_abc">Classe ABC *</label>
                        <select
                            id="classe_abc"
                            name="classe_abc"
                            value={formData.classe_abc}
                            onChange={handleChange}
                            required
                        >
                            {classeABCOptions.map(option => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <small className="help-text">
                            A: Hautement prioritaire, B: Moyennement prioritaire, C: Peu prioritaire
                        </small>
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
                        {/* 🔥 CORRECTION : Affichez le bon texte selon le mode */}
                        {loading 
                            ? (mode === 'add' ? 'Création en cours...' : 'Modification en cours...')
                            : (mode === 'add' ? 'Créer l\'article' : 'Modifier l\'article')
                        }
                    </button>
                </div>
            </form>
        </div>
    );
};

export default ArticleForm;
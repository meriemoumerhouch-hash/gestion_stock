import React, { useState, useEffect } from 'react';
import { articlesAPI } from '../../../services/api';
import './ArticlesList.css';

const ArticlesList = ({ onAddArticle, onEditArticle }) => {
    const [articles, setArticles] = useState([]);
    const [filteredArticles, setFilteredArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    useEffect(() => {
        loadArticles();
    }, []);

    // Effet pour filtrer les articles quand la recherche change
    useEffect(() => {
        if (searchTerm.trim() === '') {
            setFilteredArticles(articles);
        } else {
            const filtered = articles.filter(article =>
                article.nom_article.toLowerCase().includes(searchTerm.toLowerCase())
            );
            setFilteredArticles(filtered);
        }
    }, [searchTerm, articles]);

    const loadArticles = async () => {
        try {
            setLoading(true);
            setError('');
            
            console.log('🔄 Chargement des articles depuis API...');
            const response = await articlesAPI.getArticles();
            console.log('✅ Réponse API articles:', response);
            
            setArticles(response);
            setFilteredArticles(response); // Initialiser les articles filtrés
            
        } catch (err) {
            console.error('❌ Erreur chargement articles:', err);
            setError(err.response?.data?.message || err.message || 'Erreur lors du chargement des articles');
        } finally {
            setLoading(false);
        }
    };

    // SUPPRIMER un article
    const handleDelete = async (articleId, articleName) => {
        if (!window.confirm(`Êtes-vous sûr de vouloir supprimer l'article "${articleName}" ?\nCette action est irréversible.`)) {
            return;
        }

        try {
            console.log('🗑️ Suppression article ID:', articleId);
            await articlesAPI.deleteArticle(articleId);
            
            // Mettre à jour la liste localement
            setArticles(prev => prev.filter(article => article.id_article !== articleId));
            
            console.log('✅ Article supprimé avec succès');
            
        } catch (err) {
            console.error('❌ Erreur suppression article:', err);
            alert('Erreur lors de la suppression: ' + (err.response?.data?.message || err.message));
        }
    };

    // MODIFIER un article
    const handleEdit = (article) => {
        console.log('✏️ Modification article:', article);
        if (onEditArticle) {
            onEditArticle(article);
        }
    };

    // VOIR DÉTAILS
    const handleViewDetails = (article) => {
        console.log('👁️ Détails article:', article);
        alert(`Détails de l'article:\n\nNom: ${article.nom_article}\nFamille: ${article.famille}\nPrix: ${article.prix_unitaire}€\nStock: ${article.quantite_stock_actuel}\nClasse ABC: ${article.classe_abc}`);
    };

    // RECHERCHE
    const handleSearch = (e) => {
        setSearchTerm(e.target.value);
    };

    // EFFACER LA RECHERCHE
    const clearSearch = () => {
        setSearchTerm('');
    };

    const getStatutStock = (quantite, seuil) => {
        if (quantite <= 0) return { text: '❌ Rupture', class: 'statut-rupture' };
        if (quantite <= seuil) return { text: '⚠️ Critique', class: 'statut-critique' };
        return { text: '✅ Bon', class: 'statut-securise' };
    };

    const getClasseABCColor = (classe) => {
        switch (classe) {
            case 'A': return 'classe-a';
            case 'B': return 'classe-b';
            case 'C': return 'classe-c';
            default: return '';
        }
    };

    const handleRefresh = () => {
        setSearchTerm(''); // Réinitialiser la recherche
        loadArticles();
    };

    if (loading) {
        return (
            <div className="articles-list-container">
                <div className="loading">
                    <div className="spinner"></div>
                    Chargement des articles depuis la base de données...
                </div>
            </div>
        );
    }

    if (error) {
        return (
            <div className="articles-list-container">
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
        <div className="articles-list-container">
            <div className="articles-header">
                <h1>📦 Liste des Articles ({filteredArticles.length})</h1>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    {/* BARRE DE RECHERCHE */}
                    <div className="search-container" style={{ position: 'relative' }}>
                        <input
                            type="text"
                            placeholder="🔍 Rechercher par nom..."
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
                    <button onClick={onAddArticle} className="btn btn-primary">
                        ➕ Nouvel Article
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
                        ({filteredArticles.length} résultat{filteredArticles.length !== 1 ? 's' : ''})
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

            {filteredArticles.length === 0 ? (
                <div className="empty-state">
                    {searchTerm ? (
                        <>
                            <h3>🔍 Aucun article trouvé</h3>
                            <p>Aucun article ne correspond à votre recherche "<strong>{searchTerm}</strong>"</p>
                            <button onClick={clearSearch} className="btn btn-success">
                                Afficher tous les articles
                            </button>
                        </>
                    ) : (
                        <>
                            <h3>📭 Aucun article dans la base de données</h3>
                            <p>Commencez par créer votre premier article.</p>
                            <button onClick={onAddArticle} className="btn btn-success">
                                Créer votre premier article
                            </button>
                        </>
                    )}
                </div>
            ) : (
                <>
                    <div className="stats-bar">
                        <span>Total: <strong>{filteredArticles.length}</strong> article{filteredArticles.length !== 1 ? 's' : ''}</span>
                        <span>Classe A: <strong>{filteredArticles.filter(a => a.classe_abc === 'A').length}</strong></span>
                        <span>Classe B: <strong>{filteredArticles.filter(a => a.classe_abc === 'B').length}</strong></span>
                        <span>Classe C: <strong>{filteredArticles.filter(a => a.classe_abc === 'C').length}</strong></span>
                        <span>Stocks faibles: <strong style={{color: '#e74c3c'}}>
                            {filteredArticles.filter(a => (a.quantite_stock_actuel || 0) <= (a.seuil_securite || 0)).length}
                        </strong></span>
                    </div>

                    <div className="articles-grid">
                        {filteredArticles.map(article => {
                            const quantite = article.quantite_stock_actuel || 0;
                            const seuil = article.seuil_securite || 0;
                            const statut = getStatutStock(quantite, seuil);
                            
                            return (
                                <div key={article.id_article || article.id} className="article-card">
                                    <div className="article-header">
                                        <h3>{article.nom_article}</h3>
                                        <span className={`classe-badge ${getClasseABCColor(article.classe_abc)}`}>
                                            {article.classe_abc}
                                        </span>
                                    </div>
                                    
                                    <div className="article-details">
                                        <div className="detail-row">
                                            <span className="label">Famille:</span>
                                            <span className="value">{article.famille}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Prix unitaire:</span>
                                            <span className="value">{parseFloat(article.prix_unitaire).toFixed(2)} €</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Stock actuel:</span>
                                            <span className="value">{quantite} {article.unite_mesure}</span>
                                        </div>
                                        <div className="detail-row">
                                            <span className="label">Seuil sécurité:</span>
                                            <span className="value">{seuil} {article.unite_mesure}</span>
                                        </div>
                                        {article.description && (
                                            <div className="detail-row">
                                                <span className="label">Description:</span>
                                                <span className="value" style={{fontSize: '0.9em'}}>
                                                    {article.description.length > 50 
                                                        ? `${article.description.substring(0, 50)}...` 
                                                        : article.description}
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                    
                                    <div className="article-footer">
                                        <span className={`statut ${statut.class}`}>
                                            {statut.text}
                                        </span>
                                        <div >
                                            <button 
                                                onClick={() => handleViewDetails(article)}
                                                className="btn btn-outline" 
                                               
                                                title="Voir détails"
                                            >
                                                👁️ Détails
                                            </button>
                                            <button 
                                                onClick={() => handleEdit(article)}
                                                className="btn btn-outline" 
                                                
                                                title="Modifier"
                                            >
                                                ✏️ Modifier
                                            </button>
                                            <button 
                                                onClick={() => handleDelete(article.id_article || article.id, article.nom_article)}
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

export default ArticlesList;
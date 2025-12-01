// src/components/Magasinier/Articles/ArticlesSection.js
import React, { useState, useEffect } from 'react';
import { articlesAPI, lotsAPI } from '../../../services/api';  
import './ArticlesSection.css';

const ArticlesSection = () => {
  const [articles, setArticles] = useState([]);
  const [lots, setLots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadArticlesData();
  }, []);

  const loadArticlesData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('🔄 Début chargement articles...');
      
      const [articlesData, lotsData] = await Promise.all([
        articlesAPI.getArticles(),
        lotsAPI.getLots()
      ]);
      
      console.log('✅ Articles reçus:', articlesData);
      console.log('✅ Lots reçus:', lotsData);
      
      setArticles(articlesData);
      setLots(lotsData);
      
    } catch (err) {
      console.error('❌ Erreur chargement:', err);
      setError('Erreur de chargement: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Calcul du stock réel depuis les lots
  const getStockReel = (articleId) => {
    const stock = lots
      .filter(lot => lot.id_article === articleId)
      .reduce((sum, lot) => sum + (lot.quantite_restante || 0), 0);
    
    console.log(`📊 Article ${articleId} - Stock calculé:`, stock);
    return stock;
  };

  if (loading) {
    return (
      <div className="articles-loading">
        <div className="loading-spinner"></div>
        <p>Chargement des articles...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="articles-error">
        <h3>❌ Erreur</h3>
        <p>{error}</p>
        <button onClick={loadArticlesData}>🔄 Réessayer</button>
      </div>
    );
  }

  console.log('🎨 Rendu des articles:', articles);

  return (
    <div className="articles-section">
      <div className="section-header">
        <h2>📦 Gestion des Articles - Magasinier</h2>
        <p>{articles.length} article(s) trouvé(s)</p>
        
        <div className="controls">
          <button onClick={loadArticlesData} className="btn-refresh">
            🔄 Actualiser
          </button>
        </div>
      </div>

      {/* TEST : Affichage simple pour vérifier */}
      <div className="debug-info">
        <h3>🧪 Debug - Données reçues</h3>
        <p>Articles: {articles.length} | Lots: {lots.length}</p>
      </div>

      {/* Liste des articles */}
      <div className="articles-list">
        <h3>Liste des Articles</h3>
        
        {articles.length === 0 ? (
          <div className="no-articles">
            <p>📭 Aucun article dans la base de données</p>
          </div>
        ) : (
          articles.map(article => {
            const stockReel = getStockReel(article.id_article);
            const statut = stockReel <= 0 ? '❌ Rupture' : 
                          stockReel < article.seuil_securite ? '⚠️ Faible' : '✅ Normal';
            
            return (
              <div key={article.id_article} className="article-card">
                <div className="article-header">
                  <h4>{article.nom_article}</h4>
                  <span className={`status ${statut.includes('Rupture') ? 'rupture' : statut.includes('Faible') ? 'faible' : 'normal'}`}>
                    {statut}
                  </span>
                </div>
                
                <div className="article-details">
                  <p><strong>ID:</strong> {article.id_article}</p>
                  <p><strong>Famille:</strong> {article.famille}</p>
                  <p><strong>Description:</strong> {article.description || 'N/A'}</p>
                  <p><strong>Unité:</strong> {article.unite_mesure}</p>
                </div>
                
                <div className="stock-info">
                  <p><strong>Stock actuel:</strong> {stockReel}</p>
                  <p><strong>Seuil sécurité:</strong> {article.seuil_securite}</p>
                  <p><strong>Stock API:</strong> {article.quantite_stock_actuel}</p>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};

export default ArticlesSection;
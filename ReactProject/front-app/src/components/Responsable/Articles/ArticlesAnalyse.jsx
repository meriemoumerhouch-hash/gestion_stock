// src/components/Responsable/Articles/ArticlesAnalyse.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './ArticlesList.css';
import AnalyseABCModal from './AnalyseABCModal';
import RapportABCModal from './RapportABCModal';
import TestValorisationModal from './TestValorisationModal';

const ArticlesAnalyse = () => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [familleFilter, setFamilleFilter] = useState('');
  const [selectedArticles, setSelectedArticles] = useState([]);
  const [showAnalyseModal, setShowAnalyseModal] = useState(false);
  const [showRapportModal, setShowRapportModal] = useState(false);
  const [showValorisationModal, setShowValorisationModal] = useState(false);
  const [actionResults, setActionResults] = useState(null);

  const API_URL = "http://127.0.0.1:8000/api/";

  const getAuthToken = () => {
    return localStorage.getItem("access_token");
  };

  // Charger les articles
  const fetchArticles = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      
      const response = await axios.get(`${API_URL}articles/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      setArticles(response.data);
      setError(null);
    } catch (err) {
      console.error('Erreur API articles:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  // Gestion de la sélection
  const toggleArticle = (articleId) => {
    if (selectedArticles.includes(articleId)) {
      setSelectedArticles(selectedArticles.filter(id => id !== articleId));
    } else {
      setSelectedArticles([...selectedArticles, articleId]);
    }
  };

  const toggleAllArticles = () => {
    if (selectedArticles.length === filteredArticles.length) {
      setSelectedArticles([]);
    } else {
      setSelectedArticles(filteredArticles.map(article => article.id_article));
    }
  };

  // ACTION 1: Analyser ABC
  const analyserABC = async (articlesToAnalyze = 'all') => {
    try {
      const token = getAuthToken();
      const payload = articlesToAnalyze === 'all' 
        ? { articles: 'all' }
        : { articles: selectedArticles };

      const response = await axios.post(`${API_URL}appliquer-classement-abc/`, payload, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setActionResults(response.data);
      setShowAnalyseModal(true);
      fetchArticles(); // Recharger pour voir les nouvelles classes
    } catch (err) {
      console.error('Erreur analyse ABC:', err);
      alert('Erreur lors de l\'analyse ABC: ' + (err.response?.data?.detail || err.message));
    }
  };

  // ACTION 2: Voir rapport ABC
  const voirRapportABC = async () => {
    try {
      const token = getAuthToken();
      const payload = selectedArticles.length > 0 
        ? { articles: selectedArticles }
        : {};

      const response = await axios.post(`${API_URL}analyse-abc-detaille/`, payload, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setActionResults(response.data);
      setShowRapportModal(true);
    } catch (err) {
      console.error('Erreur rapport ABC:', err);
      alert('Erreur lors du rapport ABC: ' + (err.response?.data?.detail || err.message));
    }
  };

  // ACTION 3: Tester valorisation
  const testerValorisation = async () => {
    try {
      const token = getAuthToken();
      const payload = selectedArticles.length > 0 
        ? { articles: selectedArticles }
        : { articles: 'all' };

      const response = await axios.post(`${API_URL}test-valorisation/`, payload, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });

      setActionResults(response.data);
      setShowValorisationModal(true);
    } catch (err) {
      console.error('Erreur test valorisation:', err);
      alert('Erreur lors du test valorisation: ' + (err.response?.data?.detail || err.message));
    }
  };

  useEffect(() => {
    fetchArticles();
  }, []);

  // Filtrer les articles
  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.nom_article.toLowerCase().includes(search.toLowerCase()) ||
                         article.description?.toLowerCase().includes(search.toLowerCase());
    const matchesFamille = !familleFilter || article.famille === familleFilter;
    
    return matchesSearch && matchesFamille;
  });

  const famillesUniques = [...new Set(articles.map(article => article.famille))];

  if (loading) return (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <p>Chargement des articles...</p>
    </div>
  );

  if (error) return (
    <div className="error-container">
      <div className="error-icon">❌</div>
      <h3>Erreur</h3>
      <p>{error}</p>
      <button onClick={fetchArticles} className="btn-retry">
        Réessayer
      </button>
    </div>
  );

  return (
    <div className="articles-container">
      {/* En-tête SIMPLIFIÉ - SUPPRIMER LES BOUTONS GLOBAUX */}
      <div className="header-articles">
        <div className="title-section">
          <h1>🔍 Analyse des Articles</h1>
          <p>Sélectionnez des articles pour effectuer des analyses</p>
        </div>
      </div>

      {/* Filtres */}
      <div className="filtres-container">
        <div className="filtre-group">
          <label>Recherche</label>
          <input
            type="text"
            placeholder="🔍 Rechercher un article..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
          />
        </div>
        
        <div className="filtre-group">
          <label>Famille</label>
          <select value={familleFilter} onChange={(e) => setFamilleFilter(e.target.value)}>
            <option value="">Toutes les familles</option>
            {famillesUniques.map(famille => (
              <option key={famille} value={famille}>{famille}</option>
            ))}
          </select>
        </div>

        {(search || familleFilter) && (
          <div className="filtre-group">
            <button 
              onClick={() => {
                setSearch('');
                setFamilleFilter('');
              }} 
              className="btn-clear-filters"
            >
              ✖️ Effacer les filtres
            </button>
          </div>
        )}
      </div>

      {/* Barre d'actions contextuelle - S'AFFICHE UNIQUEMENT QUAND ON SÉLECTIONNE */}
      {selectedArticles.length > 0 && (
        <div className="action-bar">
          <div className="selection-info">
            📌 {selectedArticles.length} article(s) sélectionné(s)
          </div>
          <div className="selection-actions">
            <button 
              onClick={() => analyserABC('selection')}
              className="btn-action btn-analyse"
            >
              🔍 Analyser ABC
            </button>
            <button 
              onClick={voirRapportABC}
              className="btn-action btn-rapport"
            >
              📈 Rapport ABC
            </button>
            <button 
              onClick={testerValorisation}
              className="btn-action btn-valorisation"
            >
              🧪 Tester valorisation
            </button>
            <button 
              onClick={() => setSelectedArticles([])}
              className="btn-clear-selection"
            >
              ✖️ Annuler
            </button>
          </div>
        </div>
      )}

      {/* Liste des articles */}
      <div className="table-container">
        <div className="table-header-info">
          <span>{filteredArticles.length} article(s) trouvé(s)</span>
          {selectedArticles.length === 0 && (
            <span className="hint-text">👆 Sélectionnez des articles pour voir les actions d'analyse</span>
          )}
        </div>

        {filteredArticles.length === 0 ? (
          <div className="no-data">
            <div className="no-data-icon">📦</div>
            <h3>Aucun article trouvé</h3>
            <p>Ajustez vos filtres ou ajoutez des articles.</p>
          </div>
        ) : (
          <table className="table-articles">
            <thead>
              <tr>
                <th className="col-checkbox">
                  <input
                    type="checkbox"
                    checked={selectedArticles.length === filteredArticles.length && filteredArticles.length > 0}
                    onChange={toggleAllArticles}
                    className="checkbox-all"
                  />
                </th>
                <th>Article</th>
                <th>Famille</th>
                <th>Classe ABC</th>
                <th>Stock Actuel</th>
                <th>Prix Unitaire</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredArticles.map(article => (
                <tr key={article.id_article} className={selectedArticles.includes(article.id_article) ? 'selected' : ''}>
                  <td className="col-checkbox">
                    <input
                      type="checkbox"
                      checked={selectedArticles.includes(article.id_article)}
                      onChange={() => toggleArticle(article.id_article)}
                      className="checkbox-item"
                    />
                  </td>
                  <td className="article-cell">
                    <div className="article-info">
                      <strong className="article-nom">{article.nom_article}</strong>
                      {article.description && (
                        <div className="article-description">{article.description}</div>
                      )}
                    </div>
                  </td>
                  <td className="famille-cell">
                    {article.famille}
                  </td>
                  <td className="classe-cell">
                    <span className={`badge-classe classe-${article.classe_abc?.toLowerCase() || 'c'}`}>
                      {article.classe_abc || 'C'}
                    </span>
                  </td>
                  <td className="stock-cell">
                    <span className="quantite">{article.quantite_stock_actuel || 0}</span>
                  </td>
                  <td className="prix-cell">
                    {parseFloat(article.prix_unitaire || 0).toFixed(2)} €
                  </td>
                  <td className="actions-cell">
                    <button 
                      onClick={() => {
                        setSelectedArticles([article.id_article]);
                        testerValorisation();
                      }}
                      className="btn-action-small"
                      title="Tester la valorisation"
                    >
                      🧪
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Modals pour les résultats */}
      {showAnalyseModal && (
        <AnalyseABCModal 
          results={actionResults}
          onClose={() => setShowAnalyseModal(false)}
        />
      )}

      {showRapportModal && (
        <RapportABCModal 
          results={actionResults}
          onClose={() => setShowRapportModal(false)}
        />
      )}

      {showValorisationModal && (
        <TestValorisationModal 
          results={actionResults}
          onClose={() => setShowValorisationModal(false)}
        />
      )}
    </div>
  );
};

export default ArticlesAnalyse;
// src/components/Responsable/StocksCalcules/StocksCalculesList.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './StocksCalculesList.css';

const StocksCalculesList = () => {
  const [stocks, setStocks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [familleFilter, setFamilleFilter] = useState('');

  const API_URL = "http://127.0.0.1:8000/api/";

  // Fonction pour récupérer le token
  const getAuthToken = () => {
    return localStorage.getItem("access_token");
  };

  // Charger les stocks calculés depuis le NOUVEL endpoint
  const fetchStocksCalcules = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      
      // Utiliser le NOUVEL endpoint dédié
      const response = await axios.get(`${API_URL}stocks-calcules/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      // Les données viennent déjà formatées par l'API Django
      setStocks(response.data);
      setError(null);
    } catch (err) {
      console.error('Erreur API stocks calculés:', err);
      setError(err.response?.data?.error || err.message);
    } finally {
      setLoading(false);
    }
  };

  // Fonction pour exporter vers Excel
  const exportToExcel = async () => {
    try {
      const token = getAuthToken();
      
      const response = await axios.get(`${API_URL}stocks-calcules/export-excel/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
        responseType: 'blob' // Important pour les fichiers
      });
      
      // Créer un lien de téléchargement
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Récupérer le nom du fichier depuis les headers
      const contentDisposition = response.headers['content-disposition'];
      let filename = 'stocks_calcules_export.xlsx';
      if (contentDisposition) {
        const filenameMatch = contentDisposition.match(/filename="(.+)"/);
        if (filenameMatch) filename = filenameMatch[1];
      }
      
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
    } catch (err) {
      console.error('Erreur export Excel:', err);
      alert('Erreur lors de l\'export Excel: ' + (err.response?.data?.error || err.message));
    }
  };

  // Obtenir l'affichage de la famille (gardé pour compatibilité)
  const getFamilleDisplay = (famille) => {
    const familles = {
      'MP': 'MP',
      'PF': 'PF', 
      'SPF': 'SPF',
      'P.RECH': 'P.RECH',
      'consommable': 'Consommable'
    };
    return familles[famille] || famille;
  };

  useEffect(() => {
    fetchStocksCalcules();
  }, []);

  // Filtrer les stocks
  const filteredStocks = stocks.filter(stock => {
    const matchesSearch = stock.nom_article.toLowerCase().includes(search.toLowerCase()) ||
                         stock.famille.toLowerCase().includes(search.toLowerCase());
    const matchesFamille = !familleFilter || stock.famille === familleFilter;
    
    return matchesSearch && matchesFamille ;
  });

  // Obtenir les familles uniques pour le filtre
  const famillesUniques = [...new Set(stocks.map(stock => stock.famille))];

  if (loading) return (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <p>Chargement des stocks calculés...</p>
    </div>
  );

  if (error) return (
    <div className="error-container">
      <div className="error-icon">❌</div>
      <h3>Erreur {error.status} - Stocks Calculés</h3>
      <p><strong>Message:</strong> {error.message}</p>
      <p><strong>Détails:</strong> {error.fullError}</p>
      {error.details && (
        <div className="error-details">
          <p><strong>Informations techniques:</strong></p>
          <pre>{JSON.stringify(error.details, null, 2)}</pre>
        </div>
      )}
      <button onClick={fetchStocksCalcules} className="btn-retry">
        🔄 Réessayer
      </button>
    </div>
  );

  return (
    <div className="stocks-calcules-container">
      {/* En-tête avec bouton d'export */}
      <div className="header-stocks">
        <div className="title-section">
          <h1>🧮 Stocks Calculés</h1>
          <p>Vue consolidée du stock avec calculs automatiques</p>
        </div>
        <div className="actions-section">
          <button 
            onClick={exportToExcel}
            className="btn-export-excel"
            title="Exporter vers Excel"
            disabled={stocks.length === 0}
          >
            📊 Exporter Excel
          </button>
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
              <option key={famille} value={famille}>
                {getFamilleDisplay(famille)}
              </option>
            ))}
          </select>
        </div>
        
       

        {(search || familleFilter ) && (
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

      {/* Liste des stocks */}
      <div className="table-container">
        <div className="table-header-info">
          <span>{filteredStocks.length} article(s) trouvé(s)</span>
          {stocks.length > 0 && (
            <span className="total-info">
              Total: {stocks.length} article(s) | 
              Exporté: {filteredStocks.length} article(s) filtré(s)
            </span>
          )}
        </div>

        {filteredStocks.length === 0 ? (
          <div className="no-data">
            <div className="no-data-icon">🧮</div>
            <h3>Aucun stock trouvé</h3>
            <p>Ajustez vos filtres ou vérifiez qu'il y a des articles en stock.</p>
          </div>
        ) : (
          <table className="table-stocks-calcules">
            <thead>
              <tr>
                <th>Article</th>
                <th>Famille</th>
                <th>Quantité Totale</th>
                <th>Stock Sécurité</th>
                <th>Statut Stock</th>
                <th>Valeur Totale</th>
                <th>Unité</th>
              </tr>
            </thead>
            <tbody>
              {filteredStocks.map(stock => (
                <tr key={stock.id_article}>
                  <td className="article-cell">
                    <div className="article-info">
                      <strong className="article-nom">{stock.nom_article}</strong>
                      {stock.description && (
                        <div className="article-description">{stock.description}</div>
                      )}
                    </div>
                  </td>
                  <td className="famille-cell">
                    {stock.famille_display}
                  </td>
                 
                  <td className="quantite-cell">
                    <span className="quantite">{stock.quantite_totale}</span>
                  </td>
                  <td className="seuil-cell">
                    {stock.seuil_securite}
                  </td>
                  <td className="statut-cell">
                    <span className={`statut ${stock.statut_stock.includes('Rupture') ? 'statut-rupture' : stock.statut_stock.includes('Critique') ? 'statut-critique' : 'statut-securise'}`}>
                      {stock.statut_stock}
                    </span>
                  </td>
                  <td className="valeur-cell">
                    <strong>{stock.valeur_totale?.toFixed(2)} €</strong>
                  </td>
                  <td className="unite-cell">
                    {stock.unite_mesure}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default StocksCalculesList;
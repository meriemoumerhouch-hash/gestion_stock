import React, { useState, useEffect } from 'react';
import { valorisationAPI } from '../services/api';
import './ValorisationFIFO.css';

const ValorisationFIFO = () => {
  const [valorisation, setValorisation] = useState([]);
  const [comparaison, setComparaison] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('fifo');
  const [expandedArticle, setExpandedArticle] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [fifoData, comparaisonData] = await Promise.all([
        valorisationAPI.getValorisationFIFO(),
        valorisationAPI.getComparaisonValorisation()
      ]);
      setValorisation(fifoData);
      setComparaison(comparaisonData);
    } catch (error) {
      console.error('Erreur chargement valorisation:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  const toggleArticleDetails = (articleId) => {
    setExpandedArticle(expandedArticle === articleId ? null : articleId);
  };

  if (loading) {
    return (
      <div className="valorisation-loading">
        <div className="loading-spinner"></div>
        <p>Calcul de la valorisation en cours...</p>
      </div>
    );
  }

  return (
    <div className="valorisation-container">
      <div className="valorisation-header">
        <h1>💰 Valorisation du Stock</h1>
        <p>Méthodes FIFO (First In First Out) et Coût Moyen Pondéré</p>
      </div>

      <div className="tabs">
        <button 
          className={`tab ${activeTab === 'fifo' ? 'active' : ''}`}
          onClick={() => setActiveTab('fifo')}
        >
          📊 Valorisation FIFO
        </button>
        <button 
          className={`tab ${activeTab === 'comparaison' ? 'active' : ''}`}
          onClick={() => setActiveTab('comparaison')}
        >
          ⚖️ Comparaison Méthodes
        </button>
      </div>

      {activeTab === 'fifo' && (
        <div className="fifo-section">
          <div className="summary-cards">
            <div className="summary-card total">
              <h3>Valeur Totale FIFO</h3>
              <div className="summary-value">
                {formatCurrency(valorisation.reduce((sum, item) => sum + item.valeur_fifo, 0))}
              </div>
            </div>
            <div className="summary-card articles">
              <h3>Articles Valorisés</h3>
              <div className="summary-value">{valorisation.length}</div>
            </div>
            <div className="summary-card stock">
              <h3>Stock Total</h3>
              <div className="summary-value">
                {valorisation.reduce((sum, item) => sum + item.stock_actuel, 0)} unités
              </div>
            </div>
          </div>

          <div className="valorisation-table">
            <table>
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Famille</th>
                  <th>Stock</th>
                  <th>Valeur FIFO</th>
                  <th>Valeur CMP</th>
                  <th>Détails</th>
                </tr>
              </thead>
              <tbody>
                {valorisation.map((article) => (
                  <React.Fragment key={article.article_id}>
                    <tr>
                      <td>
                        <strong>{article.article_nom}</strong>
                      </td>
                      <td className="famille">{article.famille}</td>
                      <td className="stock">{article.stock_actuel} unités</td>
                      <td className="value fifo-value">
                        <strong>{formatCurrency(article.valeur_fifo)}</strong>
                      </td>
                      <td className="value cmp-value">
                        {formatCurrency(article.valeur_cmp)}
                      </td>
                      <td>
                        <button 
                          className="btn-details"
                          onClick={() => toggleArticleDetails(article.article_id)}
                        >
                          {expandedArticle === article.article_id ? '▲' : '▼'} Lots
                        </button>
                      </td>
                    </tr>
                    {expandedArticle === article.article_id && (
                      <tr className="details-row">
                        <td colSpan="6">
                          <div className="lots-details">
                            <h4>📦 Lots FIFO (par ordre d'entrée)</h4>
                            <div className="lots-grid">
                              {article.lots_fifo.map((lot) => (
                                <div key={lot.lot_id} className="lot-card">
                                  <div className="lot-header">
                                    <strong>Lot #{lot.lot_id}</strong>
                                    <span className="lot-date">
                                      Entrée: {new Date(lot.date_entree).toLocaleDateString('fr-FR')}
                                    </span>
                                  </div>
                                  <div className="lot-details">
                                    <span>Quantité: {lot.quantite_restante}</span>
                                    <span>Coût unitaire: {formatCurrency(lot.cout_unitaire)}</span>
                                    <span className="lot-total">
                                      Total: {formatCurrency(lot.valeur_lot)}
                                    </span>
                                  </div>
                                </div>
                              ))}
                            </div>
                            {article.lots_fifo.length === 0 && (
                              <p className="no-lots">Aucun lot en stock</p>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {activeTab === 'comparaison' && (
        <div className="comparaison-section">
          <div className="comparaison-stats">
            <div className="stat-card difference">
              <h4>Écart Total FIFO vs CMP</h4>
              <div className={`stat-value ${
                comparaison.reduce((sum, item) => sum + item.difference, 0) >= 0 ? 'positive' : 'negative'
              }`}>
                {formatCurrency(comparaison.reduce((sum, item) => sum + item.difference, 0))}
              </div>
            </div>
            <div className="stat-card articles-with-diff">
              <h4>Articles avec écart</h4>
              <div className="stat-value">
                {comparaison.filter(item => Math.abs(item.difference) > 0.01).length}
              </div>
            </div>
            <div className="stat-card avg-difference">
              <h4>Écart moyen</h4>
              <div className="stat-value">
                {formatCurrency(
                  comparaison.reduce((sum, item) => sum + item.difference, 0) / comparaison.length
                )}
              </div>
            </div>
          </div>

          <div className="comparaison-table">
            <table>
              <thead>
                <tr>
                  <th>Article</th>
                  <th>Stock</th>
                  <th>Valeur FIFO</th>
                  <th>Valeur CMP</th>
                  <th>Écart</th>
                  <th>% Différence</th>
                </tr>
              </thead>
              <tbody>
                {comparaison.map((article) => (
                  <tr key={article.article_id}>
                    <td>
                      <strong>{article.article_nom}</strong>
                    </td>
                    <td className="stock">{article.stock_actuel}</td>
                    <td className="value fifo-value">
                      {formatCurrency(article.valeur_fifo)}
                    </td>
                    <td className="value cmp-value">
                      {formatCurrency(article.valeur_cmp)}
                    </td>
                    <td className={`difference ${
                      article.difference >= 0 ? 'positive' : 'negative'
                    }`}>
                      {formatCurrency(article.difference)}
                    </td>
                    <td className={`percentage ${
                      article.pourcentage_difference >= 0 ? 'positive' : 'negative'
                    }`}>
                      {article.pourcentage_difference > 0 ? '+' : ''}
                      {article.pourcentage_difference.toFixed(2)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
// Dans votre composant ValorisationFIFO.js - ajoutez cette section
{simulation && (
  <div className="simulation-result">
    <div className="simulation-header">
      <h3>🎯 Résultat de la Simulation FIFO</h3>
      <button 
        className="btn-close"
        onClick={() => setSimulation(null)}
      >
        ×
      </button>
    </div>
    
    <div className="simulation-info">
      <div className="simulation-card">
        <h4>Article</h4>
        <p>{simulation.article_nom}</p>
      </div>
      <div className="simulation-card">
        <h4>Quantité simulée</h4>
        <p>{simulation.quantite_demandee} unités</p>
      </div>
      <div className="simulation-card">
        <h4>Stock disponible</h4>
        <p>{simulation.stock_disponible} unités</p>
      </div>
    </div>

    <div className="simulation-comparison">
      <div className={`cost-card fifo ${simulation.economie_ou_surcout === 'Économie' ? 'better' : ''}`}>
        <h4>Coût FIFO</h4>
        <div className="cost-value">{formatCurrency(simulation.cout_fifo)}</div>
        <div className="cost-label">Méthode First-In-First-Out</div>
      </div>
      
      <div className="comparison-arrow">→</div>
      
      <div className={`cost-card cmp ${simulation.economie_ou_surcout === 'Surcoût' ? 'better' : ''}`}>
        <h4>Coût CMP</h4>
        <div className="cost-value">{formatCurrency(simulation.cout_cmp)}</div>
        <div className="cost-label">Coût Moyen Pondéré</div>
      </div>
    </div>

    <div className={`simulation-difference ${simulation.difference_cout < 0 ? 'economy' : 'overcost'}`}>
      <h4>
        {simulation.economie_ou_surcout} : {formatCurrency(Math.abs(simulation.difference_cout))} 
        ({simulation.pourcentage_difference > 0 ? '+' : ''}{simulation.pourcentage_difference.toFixed(2)}%)
      </h4>
      <p>
        {simulation.difference_cout < 0 
          ? 'La méthode FIFO est plus avantageuse' 
          : 'La méthode CMP est plus avantageuse'
        }
      </p>
    </div>

    <div className="lots-simulation">
      <h4>📦 Lots utilisés dans la simulation FIFO :</h4>
      <div className="simulation-lots">
        {simulation.lots_utilises.map((lot, index) => (
          <div key={index} className="simulation-lot">
            <div className="lot-simulation-header">
              <strong>Lot #{lot.lot_id}</strong>
              <span>Entrée: {lot.date_entree}</span>
            </div>
            <div className="lot-simulation-details">
              <span>Prélevé: {lot.quantite_prelevee} unités</span>
              <span>Coût unitaire: {formatCurrency(lot.cout_unitaire)}</span>
              <span>Coût lot: {formatCurrency(lot.cout_total_lot)}</span>
              <span>Reste après: {lot.quantite_restante_apres} unités</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  </div>
)}
export default ValorisationFIFO;
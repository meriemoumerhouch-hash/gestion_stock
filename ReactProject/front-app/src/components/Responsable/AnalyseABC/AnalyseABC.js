import React, { useState, useEffect } from 'react';
import { valorisationAPI } from '../../../services/api';
import './AnalyseABC.css';

const AnalyseABC = () => {
  const [analyse, setAnalyse] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadAnalyse();
  }, []);

  const loadAnalyse = async () => {
    try {
      setLoading(true);
      const data = await valorisationAPI.getAnalyseABCComplete();
      setAnalyse(data);
    } catch (error) {
      console.error('Erreur chargement analyse ABC:', error);
    } finally {
      setLoading(false);
    }
  };

  const getClassColor = (classe) => {
    switch (classe) {
      case 'A': return '#e74c3c';
      case 'B': return '#f39c12';
      case 'C': return '#27ae60';
      default: return '#95a5a6';
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
  };

  if (loading) {
    return (
      <div className="abc-loading">
        <div className="loading-spinner"></div>
        <p>Analyse ABC en cours...</p>
      </div>
    );
  }

  if (!analyse) return null;

  return (
    <div className="abc-container">
      <div className="abc-header">
        <h1>📈 Analyse ABC - Classification des Articles</h1>
        <p>Basé sur la consommation annuelle en valeur (Méthode Pareto)</p>
      </div>

      {/* Statistiques */}
      <div className="abc-stats">
        <div className="stat-card abc-a">
          <h3>Classe A (80%)</h3>
          <div className="stat-value">{analyse.statistiques.articles_classe_a}</div>
          <div className="stat-label">Articles critiques - Forte consommation</div>
        </div>
        <div className="stat-card abc-b">
          <h3>Classe B (15%)</h3>
          <div className="stat-value">{analyse.statistiques.articles_classe_b}</div>
          <div className="stat-label">Articles importants - Consommation moyenne</div>
        </div>
        <div className="stat-card abc-c">
          <h3>Classe C (5%)</h3>
          <div className="stat-value">{analyse.statistiques.articles_classe_c}</div>
          <div className="stat-label">Articles secondaires - Faible consommation</div>
        </div>
      </div>

      {/* Tableau d'analyse */}
      <div className="abc-table">
        <table>
          <thead>
            <tr>
              <th>Article</th>
              <th>Famille</th>
              <th>Classe Actuelle</th>
              <th>Classe Calculée</th>
              <th>Consommation Valeur</th>
              <th>% Valeur</th>
              <th>% Cumulé</th>
              <th>Stock Actuel</th>
              <th>Rotation</th>
            </tr>
          </thead>
          <tbody>
            {analyse.analyse.map((item) => (
              <tr key={item.article_id}>
                <td>
                  <strong>{item.article_nom}</strong>
                </td>
                <td>{item.famille}</td>
                <td>
                  <span 
                    className="class-badge"
                    style={{ backgroundColor: getClassColor(item.classe_actuelle) }}
                  >
                    {item.classe_actuelle}
                  </span>
                </td>
                <td>
                  <span 
                    className="class-badge"
                    style={{ backgroundColor: getClassColor(item.classe_calculee) }}
                  >
                    {item.classe_calculee}
                  </span>
                  {item.doit_etre_reclasse && (
                    <span className="reclass-warning">🔄</span>
                  )}
                </td>
                <td className="value">{formatCurrency(item.consommation_valeur)}</td>
                <td className="percentage">{item.pourcentage_valeur}%</td>
                <td className="percentage">{item.pourcentage_cumule_valeur}%</td>
                <td className="stock">{item.stock_actuel}</td>
                <td className="rotation">{item.rotation_stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Légende */}
      <div className="abc-legend">
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#e74c3c' }}></span>
          <span>Classe A - 80% de la consommation totale</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#f39c12' }}></span>
          <span>Classe B - 15% de la consommation totale</span>
        </div>
        <div className="legend-item">
          <span className="legend-color" style={{ backgroundColor: '#27ae60' }}></span>
          <span>Classe C - 5% de la consommation totale</span>
        </div>
        <div className="legend-item">
          <span className="reclass-warning">🔄</span>
          <span>Nécessite reclassement</span>
        </div>
      </div>
    </div>
  );
};

export default AnalyseABC;
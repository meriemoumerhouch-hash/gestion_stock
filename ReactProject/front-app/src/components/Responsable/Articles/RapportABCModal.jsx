import React from 'react';
import './Modals.css';

const RapportABCModal = ({ results, onClose }) => {
  if (!results) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>📈 Rapport ABC Détaillé</h2>
          <button onClick={onClose} className="btn-close">✖</button>
        </div>
        
        <div className="modal-body">
          <div className="stats-overview">
            <h3>📊 Aperçu général</h3>
            <div className="stats-grid">
              <div className="stat-card">
                <span className="stat-number">{results.total_articles || 0}</span>
                <span className="stat-label">Total articles</span>
              </div>
              {results.repartition_classes && (
                <>
                  <div className="stat-card classe-a">
                    <span className="stat-number">{results.repartition_classes.A || 0}</span>
                    <span className="stat-label">Classe A</span>
                  </div>
                  <div className="stat-card classe-b">
                    <span className="stat-number">{results.repartition_classes.B || 0}</span>
                    <span className="stat-label">Classe B</span>
                  </div>
                  <div className="stat-card classe-c">
                    <span className="stat-number">{results.repartition_classes.C || 0}</span>
                    <span className="stat-label">Classe C</span>
                  </div>
                </>
              )}
            </div>
          </div>

          {results.articles_analyses && (
            <div className="detailed-list">
              <h3>📋 Liste des articles analysés</h3>
              <div className="table-container">
                <table className="results-table">
                  <thead>
                    <tr>
                      <th>Article</th>
                      <th>Classe ABC</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.articles_analyses.map(article => (
                      <tr key={article.id_article}>
                        <td>{article.nom_article}</td>
                        <td>
                          <span className={`classe-badge classe-${article.classe_abc?.toLowerCase()}`}>
                            {article.classe_abc || 'C'}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="btn-primary">Fermer</button>
        </div>
      </div>
    </div>
  );
};

export default RapportABCModal;
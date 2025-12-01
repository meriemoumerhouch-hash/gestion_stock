import React from 'react';
import './Modals.css';

const AnalyseABCModal = ({ results, onClose }) => {
  if (!results) return null;

  return (
    <div className="modal-overlay">
      <div className="modal-content">
        <div className="modal-header">
          <h2>🔍 Résultat Analyse ABC</h2>
          <button onClick={onClose} className="btn-close">✖</button>
        </div>
        
        <div className="modal-body">
          <div className="success-message">
            ✅ {results.message || 'Analyse ABC terminée avec succès'}
          </div>
          
          {results.articles_traites && (
            <div className="stats-section">
              <h3>📊 Statistiques</h3>
              <p><strong>Articles traités :</strong> {results.articles_traites}</p>
            </div>
          )}

          {results.repartition_classes && (
            <div className="classes-section">
              <h3>🏷️ Répartition par classe</h3>
              <div className="classes-grid">
                <div className="classe-item classe-a">
                  <span className="classe-label">Classe A</span>
                  <span className="classe-count">{results.repartition_classes.A || 0}</span>
                </div>
                <div className="classe-item classe-b">
                  <span className="classe-label">Classe B</span>
                  <span className="classe-count">{results.repartition_classes.B || 0}</span>
                </div>
                <div className="classe-item classe-c">
                  <span className="classe-label">Classe C</span>
                  <span className="classe-count">{results.repartition_classes.C || 0}</span>
                </div>
              </div>
            </div>
          )}

          {results.articles_analyses && (
            <div className="details-section">
              <h3>📋 Détails des articles</h3>
              <div className="articles-list">
                {results.articles_analyses.slice(0, 10).map(article => (
                  <div key={article.id_article} className="article-item">
                    <span className="article-name">{article.nom_article}</span>
                    <span className={`classe-badge classe-${article.classe_abc?.toLowerCase()}`}>
                      {article.classe_abc || 'C'}
                    </span>
                  </div>
                ))}
                {results.articles_analyses.length > 10 && (
                  <p className="more-items">... et {results.articles_analyses.length - 10} autres articles</p>
                )}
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

export default AnalyseABCModal;
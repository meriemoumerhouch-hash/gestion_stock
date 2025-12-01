import React from 'react';
import './Modals.css';

const TestValorisationModal = ({ results, onClose }) => {
  if (!results) return null;

  // Vérifier si on a les résultats détaillés ou juste les données basiques
  const hasDetailedResults = results.resultats && results.resultats[0] && results.resultats[0].comparaison;

  return (
    <div className="modal-overlay">
      <div className="modal-content large-modal">
        <div className="modal-header">
          <h2>🧪 Test Valorisation</h2>
          <button onClick={onClose} className="btn-close">✖</button>
        </div>
        
        <div className="modal-body">
          <div className="summary-section">
            <h3>📊 Résumé de l'analyse</h3>
            <p><strong>Articles analysés :</strong> {results.articles_analyses || 1}</p>
          </div>

          {hasDetailedResults ? (
            // AFFICHAGE DES RÉSULTATS DÉTAILLÉS DE COMPARAISON
            <div className="detailed-comparison">
              {results.resultats.map((article, index) => (
                <div key={article.id_article || index} className="article-comparison">
                  <h3>📊 {article.nom_article} (Méthode: {article.methode_actuelle})</h3>
                  
                  {article.comparaison && (
                    <div className="methods-grid">
                      {Object.entries(article.comparaison).map(([methode, data]) => (
                        data.success && (
                          <div key={methode} className="method-card">
                            <div className="method-header">
                              <span className="method-name">{methode}</span>
                            </div>
                            <div className="method-details">
                              <div className="method-row">
                                <span>Coût total:</span>
                                <strong>{data.cout_total?.toFixed(2)}€</strong>
                              </div>
                              <div className="method-row">
                                <span>Coût unitaire:</span>
                                <strong>{data.cout_unitaire?.toFixed(2)}€/unité</strong>
                              </div>
                              <div className="method-row">
                                <span>Valeur stock:</span>
                                <strong>{data.valeur_stock?.toFixed(2)}€</strong>
                              </div>
                            </div>
                          </div>
                        )
                      ))}
                    </div>
                  )}

                  {article.comparaison && Object.values(article.comparaison).some(item => !item.success) && (
                    <div className="errors-section">
                      <h4>❌ Méthodes avec erreurs :</h4>
                      {Object.entries(article.comparaison).map(([methode, data]) => (
                        !data.success && (
                          <div key={methode} className="error-method">
                            <strong>{methode}:</strong> {data.error}
                          </div>
                        )
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          ) : (
            // AFFICHAGE DES DONNÉES BASIQUES (fallback)
            <div className="valorisation-results">
              <h3>💵 Détails par article</h3>
              <div className="table-container">
                <table className="results-table">
                  <thead>
                    <tr>
                      <th>Article</th>
                      <th>Méthode actuelle</th>
                      <th>Stock actuel</th>
                      <th>Valeur stock (€)</th>
                      <th>Prix unitaire (€)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.resultats && results.resultats.map((article, index) => (
                      <tr key={article.id_article || index}>
                        <td className="article-name">{article.nom_article}</td>
                        <td>
                          <span className="methode-badge">
                            {article.methode_actuelle}
                          </span>
                        </td>
                        <td className="number-cell">{article.quantite_stock}</td>
                        <td className="number-cell">{article.valeur_stock?.toFixed(2)}</td>
                        <td className="number-cell">{article.prix_unitaire?.toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              
              <div className="info-message">
                <p>💡 <strong>Information :</strong> Les résultats détaillés de comparaison ne sont pas disponibles.</p>
                <p>Seules les données de base sont affichées.</p>
              </div>
            </div>
          )}

          <div className="explanations">
            <h3>💡 Explications des méthodes</h3>
            <div className="method-explanations">
              <div className="method-item">
                <strong>FIFO</strong> (First In, First Out) : Premiers lots entrés, premiers sortis
              </div>
              <div className="method-item">
                <strong>LIFO</strong> (Last In, First Out) : Derniers lots entrés, premiers sortis
              </div>
              <div className="method-item">
                <strong>CMP</strong> (Coût Moyen Pondéré) : Moyenne pondérée des coûts
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button onClick={onClose} className="btn-primary">Fermer</button>
        </div>
      </div>
    </div>
  );
};

export default TestValorisationModal;
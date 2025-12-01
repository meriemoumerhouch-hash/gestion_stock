// src/components/Responsable/Inventaire/InventaireList.jsx
import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './InventaireList.css';

const InventaireList = ({ role = 'responsable' }) => { // ✅ Ajout du prop role
  const [inventaires, setInventaires] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [editingInventaire, setEditingInventaire] = useState(null);
  const [responsables, setResponsables] = useState([]);
  const [articles, setArticles] = useState([]);

  const [formData, setFormData] = useState({
    date_inventaire: new Date().toISOString().substring(0, 10),
    type_inventaire: 'fixe',
    statut_inventaire: '',
    id_responsable: '',
    documents_reglementaires: '',
    articles_a_inventorier: []
  });

  const API_URL = "http://127.0.0.1:8000/api/";

  const TYPES_INVENTAIRE = [
    { value: 'fixe', label: '📋 Inventaire Fixe' },
    { value: 'tournant', label: '🔄 Inventaire Tournant' },
    { value: 'permanent', label: '⏰ Inventaire Permanent' }
  ];

  const getAuthToken = () => {
    return localStorage.getItem("access_token");
  };

  // Charger les inventaires
  const fetchInventaires = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      const response = await axios.get(`${API_URL}inventaires/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      
      console.log('📦 DONNÉES INVENTAIRES REÇUES:', response.data);
      
      setInventaires(response.data);
      setError(null);
    } catch (err) {
      console.error('Erreur API inventaires:', err);
      setError(err.response?.data?.detail || err.message);
    } finally {
      setLoading(false);
    }
  };

  // Charger les responsables
  const fetchResponsables = async () => {
    try {
      const token = getAuthToken();
      let response;
      try {
        response = await axios.get(`${API_URL}users/`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } catch (err) {
        console.log('Essai avec utilisateurs/...');
        response = await axios.get(`${API_URL}utilisateurs/`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }
      setResponsables(response.data);
    } catch (err) {
      console.error('Erreur chargement responsables:', err);
      setResponsables([
        { id: 1, username: 'audit_user', displayName: 'Responsable Audit' },
      ]);
    }
  };

  // Charger les articles
  const fetchArticles = async () => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`${API_URL}articles/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      setArticles(response.data);
      console.log('📚 ARTICLES CHARGÉS:', response.data.length);
    } catch (err) {
      console.error('Erreur chargement articles:', err);
    }
  };

  useEffect(() => {
    fetchInventaires();
    fetchResponsables();
    fetchArticles();
  }, []);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: name === 'id_responsable' ? (value ? parseInt(value) : '') : value
    }));
  };

  // Gérer la sélection multiple des articles
  const handleArticlesChange = (e) => {
    const selectedOptions = Array.from(e.target.selectedOptions, option => parseInt(option.value));
    setFormData(prev => ({
      ...prev,
      articles_a_inventorier: selectedOptions
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const token = getAuthToken();

      console.log('📤 DONNÉES ENVOYÉES:', formData);

      if (editingInventaire) {
        await axios.put(`${API_URL}inventaires/${editingInventaire.id_inventaire}/`, formData, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      } else {
        await axios.post(`${API_URL}inventaires/`, formData, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
      }
      
      resetFormAndState();
      fetchInventaires();
      
    } catch (err) {
      console.error('Erreur sauvegarde inventaire:', err);
      alert('Erreur: ' + (err.response?.data?.detail || err.message));
    }
  };

  const resetFormAndState = () => {
    setFormData({ 
      date_inventaire: new Date().toISOString().substring(0, 10), 
      type_inventaire: 'fixe', 
      statut_inventaire: '',
      id_responsable: '',
      documents_reglementaires: '',
      articles_a_inventorier: []
    });
    setShowForm(false);
    setEditingInventaire(null);
  };

  const handleEdit = (inventaire) => {
    console.log('✏️ ÉDITION INVENTAIRE:', inventaire);
    setEditingInventaire(inventaire);
    setFormData({
      date_inventaire: inventaire.date_inventaire.substring(0, 10), 
      type_inventaire: inventaire.type_inventaire,
      statut_inventaire: inventaire.statut_inventaire,
      id_responsable: inventaire.id_responsable || '',
      documents_reglementaires: inventaire.documents_reglementaires || '',
      articles_a_inventorier: inventaire.articles_a_inventorier 
        ? inventaire.articles_a_inventorier.map(article => article.id_article || article)
        : []
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet inventaire ?')) {
      try {
        const token = getAuthToken();
        await axios.delete(`${API_URL}inventaires/${id}/`, {
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        fetchInventaires();
      } catch (err) {
        console.error('Erreur suppression inventaire:', err);
        alert('Erreur: ' + (err.response?.data?.detail || err.message));
      }
    }
  };

  // ✅ FONCTION CORRIGÉE POUR AFFICHER LES ARTICLES
  const getArticlesDisplay = (inventaire) => {
    const articles = inventaire.articles_a_inventorier;
    
    console.log('📋 Articles pour inventaire:', inventaire.id_inventaire, articles);
    
    if (!articles || articles.length === 0) {
      return (
        <div className="no-articles-container">
          <span className="no-articles-icon">📭</span>
          <span className="no-articles-text">Aucun article</span>
        </div>
      );
    }
    
    const displayedArticles = articles.slice(0, 3);
    const remainingCount = articles.length - 3;
    
    return (
      <div className="articles-display-container">
        <div className="articles-grid">
          {displayedArticles.map((article, index) => (
            <div key={article.id_article || index} className="article-card">
              <div className="article-icon">📦</div>
              <div className="article-info">
                <div className="article-name">
                  {typeof article === 'object' ? article.nom_article : `Article ${article}`}
                </div>
                <div className="article-family">
                  {typeof article === 'object' ? article.famille : ''}
                </div>
              </div>
            </div>
          ))}
        </div>
        
        {remainingCount > 0 && (
          <div className="remaining-articles">
            <span className="remaining-icon">➕</span>
            <span className="remaining-text">{remainingCount} autre(s)</span>
          </div>
        )}
        
        <div className="articles-count">
          <span className="count-badge">{articles.length} article(s)</span>
        </div>
      </div>
    );
  };

  if (loading) return (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <p>Chargement des inventaires...</p>
    </div>
  );

  if (error) return (
    <div className="error-container">
      <div className="error-icon">❌</div>
      <h3>Erreur de Chargement</h3>
      <p>Impossible de charger les données: {error}</p>
      <button onClick={fetchInventaires} className="btn-retry">
        Réessayer
      </button>
    </div>
  );

  return (
    <div className="inventaires-container">
      {/* Header avec titre et bouton - CACHÉ POUR AUDITEUR */}
      <div className="header-section">
        <div className="title-content">
          <h1>
            {role === 'audit' ? '👁️ Consultation des Inventaires' : '📊 Gestion des Inventaires'}
          </h1>
          <p>
            {role === 'audit' 
              ? 'Visualisation et modification des inventaires existants' 
              : 'Planifiez et suivez les différentes opérations d\'inventaire'
            }
          </p>
        </div>
        
        {/* ✅ BOUTON CACHÉ POUR LES AUDITEURS */}
        {role !== 'audit' && (
          <button 
            onClick={() => {
              resetFormAndState(); 
              setShowForm(true);
            }}
            className="btn-primary"
          >
            ➕ Planifier un inventaire
          </button>
        )}
      </div>

      {/* Formulaire - CACHÉ POUR AUDITEURS */}
      {showForm && role !== 'audit' && (
        <div className="form-section">
          <div className="form-header">
            <h2>{editingInventaire ? '✏️ Modifier l\'inventaire' : '✨ Nouvel Inventaire'}</h2>
            <p>Remplissez les informations pour {editingInventaire ? 'modifier' : 'créer'} l'inventaire</p>
          </div>

          <form onSubmit={handleSubmit} className="inventaire-form">
            <div className="form-grid">
              <div className="form-group">
                <label htmlFor="date_inventaire">Date inventaire *</label>
                <input
                  type="date"
                  id="date_inventaire"
                  name="date_inventaire"
                  value={formData.date_inventaire}
                  onChange={handleInputChange}
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="type_inventaire">Type inventaire *</label>
                <select
                  id="type_inventaire"
                  name="type_inventaire"
                  value={formData.type_inventaire}
                  onChange={handleInputChange}
                  required
                >
                  {TYPES_INVENTAIRE.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="statut_inventaire">Statut inventaire *</label>
                <input
                  type="text"
                  id="statut_inventaire"
                  name="statut_inventaire"
                  value={formData.statut_inventaire}
                  onChange={handleInputChange}
                  placeholder="Ex: En cours, Finalisé, etc."
                  required
                />
              </div>

              <div className="form-group">
                <label htmlFor="id_responsable">Responsable *</label>
                <select
                  id="id_responsable"
                  name="id_responsable"
                  value={formData.id_responsable}
                  onChange={handleInputChange}
                  required
                >
                  <option value="">Sélectionnez un responsable</option>
                  {responsables.map(respo => (
                    <option key={respo.id} value={respo.id}>
                      {respo.displayName || respo.username || respo.nom_responsable}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Sélection des articles */}
            <div className="form-group full-width">
              <label htmlFor="articles_a_inventorier">Articles à inventorier *</label>
              <select
                id="articles_a_inventorier"
                name="articles_a_inventorier"
                multiple
                value={formData.articles_a_inventorier}
                onChange={handleArticlesChange}
                required
                className="articles-select"
              >
                {articles.map(article => (
                  <option key={article.id_article} value={article.id_article}>
                    {article.nom_article} ({article.famille})
                  </option>
                ))}
              </select>
              <small className="select-help">
                ⓘ Maintenez Ctrl (ou Cmd) pour sélectionner plusieurs articles
              </small>
            </div>

            <div className="form-group full-width">
              <label htmlFor="documents_reglementaires">Documents réglementaires</label>
              <input
                type="text"
                id="documents_reglementaires"
                name="documents_reglementaires"
                value={formData.documents_reglementaires}
                onChange={handleInputChange}
                placeholder="Ex: PV_Inv_2024.pdf"
              />
            </div>

            <div className="form-actions">
              <button type="submit" className="btn-success">
                {editingInventaire ? '💾 Sauvegarder' : '➕ Créer l\'inventaire'}
              </button>
              <button type="button" onClick={resetFormAndState} className="btn-cancel">
                ❌ Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Liste des inventaires */}
      <div className="content-section">
        <div className="section-header">
          <h3>
            {role === 'audit' ? 'Inventaires en Consultation' : 'Liste des Inventaires'}
          </h3>
          <span className="count-badge">{inventaires.length} inventaire(s)</span>
        </div>

        {inventaires.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📋</div>
            <h4>Aucun inventaire planifié</h4>
            <p>
              {role === 'audit' 
                ? 'Aucun inventaire disponible pour consultation' 
                : 'Utilisez le bouton "Planifier un inventaire" pour en ajouter un.'
              }
            </p>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Type</th>
                  <th>Statut</th>
                  <th>Responsable</th>
                  <th>Articles</th>
                  <th>Documents</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inventaires.map(inventaire => (
                  <tr key={inventaire.id_inventaire}>
                    <td>
                      <strong>{new Date(inventaire.date_inventaire).toLocaleDateString('fr-FR')}</strong>
                    </td>
                    <td>
                      <span className="type-badge">
                        {TYPES_INVENTAIRE.find(t => t.value === inventaire.type_inventaire)?.label || inventaire.type_inventaire}
                      </span>
                    </td>
                    <td>
                      <span className="status-text">
                        {inventaire.statut_inventaire || 'Non spécifié'}
                      </span>
                    </td>
                    <td>
                      {inventaire.responsable_username || 
                       inventaire.id_responsable_details?.username || 
                       responsables.find(r => r.id === inventaire.id_responsable)?.username ||
                       'Responsable Audit'}
                    </td>
                    <td>
                      {getArticlesDisplay(inventaire)}
                    </td>
                    <td>
                      {inventaire.documents_reglementaires ? (
                        <span className="doc-link">
                          📄 Document
                        </span>
                      ) : (
                        <span className="no-doc">Aucun</span>
                      )}
                    </td>
                    <td>
                      <div className="action-buttons">
                        {/* ✅ TOUJOURS AUTORISÉ : MODIFIER */}
                        <button 
                          onClick={() => handleEdit(inventaire)}
                          className="btn-edit"
                          title="Modifier"
                        >
                          ✏️
                        </button>
                        
                        {/* ✅ CACHÉ POUR LES AUDITEURS : SUPPRIMER */}
                        {role !== 'audit' && (
                          <button 
                            onClick={() => handleDelete(inventaire.id_inventaire)}
                            className="btn-delete"
                            title="Supprimer"
                          >
                            🗑️
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default InventaireList;
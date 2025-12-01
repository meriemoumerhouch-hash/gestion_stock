// src/components/Responsable/FiltresAlertes.jsx
import React from 'react';

const FiltresAlertes = ({ filtres, onFiltresChange }) => {
  const handleSearchChange = (e) => {
    onFiltresChange(prev => ({ ...prev, search: e.target.value }));
  };

  const handleCriticiteChange = (e) => {
    onFiltresChange(prev => ({ ...prev, criticite: e.target.value }));
  };

  const handleOrderingChange = (e) => {
    onFiltresChange(prev => ({ ...prev, ordering: e.target.value }));
  };

  const clearFilters = () => {
    onFiltresChange({
      search: '',
      criticite: '',
      ordering: '-priorite_alerte'
    });
  };

  const hasActiveFilters = filtres.search || filtres.criticite;

  return (
    <div className="filtres-container">
      <div className="filtre-group">
        <label>Recherche</label>
        <input
          type="text"
          placeholder="🔍 Rechercher un article..."
          value={filtres.search}
          onChange={handleSearchChange}
          className="search-input"
        />
      </div>
      
      <div className="filtre-group">
        <label>Criticité</label>
        <select value={filtres.criticite} onChange={handleCriticiteChange}>
          <option value="">Toutes les criticités</option>
          <option value="urgente">🔴 Urgente</option>
          <option value="moyenne">🟠 Moyenne</option>
          <option value="faible">🟡 Faible</option>
          <option value="normale">✅ Normale</option>
        </select>
      </div>
      
      <div className="filtre-group">
        <label>Trier par</label>
        <select value={filtres.ordering} onChange={handleOrderingChange}>
          <option value="nom_article">Nom A-Z</option>
          <option value="-nom_article">Nom Z-A</option>
          <option value="date_peremption">Péremption (proche)</option>
          <option value="-date_peremption">Péremption (lointaine)</option>
        </select>
      </div>

      {hasActiveFilters && (
        <div className="filtre-group">
          <button onClick={clearFilters} className="btn-clear-filters">
            ✖️ Effacer les filtres
          </button>
        </div>
      )}
    </div>
  );
};

export default FiltresAlertes;
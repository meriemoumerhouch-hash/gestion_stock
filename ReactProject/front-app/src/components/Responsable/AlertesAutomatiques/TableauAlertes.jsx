// src/components/Responsable/TableauAlertes.jsx
import React from 'react';

const TableauAlertes = ({ alertes }) => {
  // Fonction pour calculer la priorité selon la logique backend
  const getPrioriteAlerte = (alerte) => {
    const stockActuel = alerte.quantite_stock_actuel;
    const seuil = alerte.seuil_securite;
    
    // Extraire correctement les jours restants
    let joursRestants = 0;
    if (alerte.jours_restants) {
      const match = alerte.jours_restants.match(/\d+/);
      joursRestants = match ? parseInt(match[0]) : 0;
    }

    // 🔴 URGENT : Stock < Sécurité OU Péremption < 20j
    if (stockActuel < seuil) {
      return 1;
    }

    if (joursRestants < 20) {
      return 1;
    }

    // 🟠 MOYEN : Stock ≥ Sécurité ET Péremption 20-60j
    if (joursRestants >= 20 && joursRestants <= 60) {
      return 2;
    }

    // ✅ NORMAL : Stock ≥ Sécurité ET Péremption > 60j
    return 4;
  };

  const getRowClass = (priorite) => {
    switch(priorite) {
      case 1: return 'ligne-urgente';
      case 2: return 'ligne-moyenne';
      case 3: return 'ligne-faible';
      case 4: return 'ligne-normale';
      default: return 'ligne-normale';
    }
  };

  const getTypeAlerte = (alerte) => {
    const priorite = getPrioriteAlerte(alerte);
    if (priorite === 1) return "STOCK CRITIQUE";
    if (priorite === 2) return "STOCK MOYEN"; 
    return "STOCK SUFFISANT";
  };

  const getBadgeClass = (priorite) => {
    switch(priorite) {
      case 1: return 'badge-rupture';
      case 2: return 'badge-critique';
      case 3: return 'badge-faible';
      case 4: return 'badge-suffisant';
      default: return 'badge-suffisant';
    }
  };

  const getCriticiteBackend = (alerte) => {
    const priorite = getPrioriteAlerte(alerte);
    if (priorite === 1) return { texte: "URGENTE", icone: "🔴" };
    if (priorite === 2) return { texte: "MOYENNE", icone: "🟠" };
    return { texte: "NORMALE", icone: "✅" };
  };

  // Fonction pour formatter correctement les jours restants
  const getJoursRestantsFormat = (alerte) => {
    const joursMatch = alerte.jours_restants.match(/\d+/);
    const jours = joursMatch ? parseInt(joursMatch[0]) : 0;
    
    // Toujours afficher avec icône selon la péremption
    if (jours < 0) return `❌ ${Math.abs(jours)} jours`;
    if (jours === 0) return `⚠️ ${jours} jours`;
    if (jours <= 20) return `🔴 ${jours} jours`;
    if (jours <= 60) return `🟠 ${jours} jours`;
    return `🟡 ${jours} jours`;
  };

  const getIconePriorite = (priorite) => {
    switch(priorite) {
      case 1: return "🔴";
      case 2: return "🟠";
      case 3: return "🟡";
      case 4: return "✅";
      default: return "✅";
    }
  };

  if (alertes.length === 0) {
    return (
      <div className="no-data">
        <div className="no-data-icon">📭</div>
        <h3>Aucune alerte trouvée</h3>
        <p>Ajustez vos filtres ou vérifiez qu'il y a des alertes actives.</p>
      </div>
    );
  }

  return (
    <div className="tableau-container">
      <div className="table-header-info">
        <span>{alertes.length} alerte(s) trouvée(s)</span>
      </div>

      {/* Tableau complet - SANS colonne Zone */}
      <table className="tableau-alertes">
        <thead>
          <tr>
            <th width="60">Priorité</th>
            <th width="200">Article</th>
            <th width="150">Alerte Stock</th>
            <th width="120">Stock Actuel</th>
            <th width="120">Seuil Sécurité</th>
            <th width="120">Jours Restants</th>
            <th width="120">Péremption</th>
            <th width="120">Criticité</th>
            <th width="80">Détails</th>
          </tr>
        </thead>
        <tbody>
          {alertes.map((alerte) => {
            const priorite = getPrioriteAlerte(alerte);
            const criticite = getCriticiteBackend(alerte);
            const iconePriorite = getIconePriorite(priorite);
            
            return (
              <tr key={alerte.id_article} className={getRowClass(priorite)}>
                <td className="priorite-cell">
                  <span className="icone-priorite" title={`Priorité ${priorite}`}>
                    {iconePriorite}
                  </span>
                </td>
                <td className="article-cell">
                  <div className="article-info">
                    <strong className="article-nom">{alerte.nom_article}</strong>
                    <div className="article-meta">
                      <span className="famille">{alerte.famille}</span>
                      <span className="classe-abc">Classe {alerte.classe_abc}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <span className={`badge-alerte ${getBadgeClass(priorite)}`}>
                    {getTypeAlerte(alerte)}
                  </span>
                </td>
                <td className="stock-cell">
                  <span className={`quantite ${alerte.quantite_stock_actuel < alerte.seuil_securite ? 'quantite-critique' : 'quantite-normal'}`}>
                    {alerte.quantite_stock_actuel} {alerte.unite_mesure}
                  </span>
                </td>
                <td className="seuil-cell">
                  {alerte.seuil_securite} {alerte.unite_mesure}
                </td>
                <td className="jours-cell">
                  <span className="jours">
                    {getJoursRestantsFormat(alerte)}
                  </span>
                </td>
                <td className="date-cell">
                  {alerte.date_peremption ? new Date(alerte.date_peremption).toLocaleDateString('fr-FR') : 'N/A'}
                </td>
                <td className="criticite-cell">
                  <span className={`badge criticite-${priorite}`}>
                    {criticite.icone} {criticite.texte}
                  </span>
                </td>
                <td className="details-cell">
                  <button 
                    className="btn-details"
                    title={alerte.details_alerte}
                  >
                    📋
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default TableauAlertes;
import React from 'react';
import './EmplacementDetails.css';

const EmplacementDetails = ({ emplacement, onEdit, onBack }) => {
    if (!emplacement) {
        return (
            <div className="emplacement-details-container">
                <div className="error-message">
                    ❌ Aucun emplacement sélectionné
                </div>
                <button onClick={onBack} className="btn btn-secondary">
                    ← Retour
                </button>
            </div>
        );
    }

    const pourcentageOccupation = emplacement.pourcentage_occupation !== undefined 
        ? emplacement.pourcentage_occupation 
        : (emplacement.capacite_actuelle / emplacement.capacite_max * 100);

    const getStatutOccupation = (pourcentage) => {
        if (pourcentage >= 90) return { class: 'sature', text: 'Saturé', icon: '🔴' };
        if (pourcentage >= 70) return { class: 'moyen', text: 'Élevé', icon: '🟠' };
        if (pourcentage >= 50) return { class: 'normal', text: 'Moyen', icon: '🟡' };
        return { class: 'faible', text: 'Faible', icon: '🟢' };
    };

    const statut = getStatutOccupation(pourcentageOccupation);

    return (
        <div className="emplacement-details-container">
            <div className="details-header">
                <button onClick={onBack} className="btn btn-outline back-btn">
                    ← Retour à la liste
                </button>
                <h1>Détails de l'Emplacement #{emplacement.id_emplacement}</h1>
                <button onClick={onEdit} className="btn btn-primary">
                    ✏️ Modifier
                </button>
            </div>

            <div className="details-content">
                {/* Carte de statut */}
                <div className="status-card">
                    <div className="status-header">
                        <h3>Statut d'Occupation</h3>
                        <span className={`statut-badge ${statut.class}`}>
                            {statut.icon} {statut.text}
                        </span>
                    </div>
                    <div className="progress-container large">
                        <div 
                            className={`progress-bar ${statut.class}`}
                            style={{ width: `${Math.min(pourcentageOccupation, 100)}%` }}
                        ></div>
                        <span className="progress-text">{pourcentageOccupation.toFixed(1)}%</span>
                    </div>
                    <div className="capacity-numbers">
                        <span>{emplacement.capacite_actuelle} / {emplacement.capacite_max} unités</span>
                    </div>
                </div>

                {/* Informations de base */}
                <div className="info-section">
                    <h3>📋 Informations de Base</h3>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>ID Emplacement:</label>
                            <span>#{emplacement.id_emplacement}</span>
                        </div>
                        <div className="info-item">
                            <label>Zone Physique:</label>
                            <span>{emplacement.zone_physique}</span>
                        </div>
                        <div className="info-item">
                            <label>Rack:</label>
                            <span>{emplacement.rack}</span>
                        </div>
                        <div className="info-item">
                            <label>Étagère:</label>
                            <span>{emplacement.etagere}</span>
                        </div>
                    </div>
                </div>

                {/* Article affecté */}
                <div className="info-section">
                    <h3>📦 Article Affecté</h3>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>Article:</label>
                            <span>{emplacement.article_nom || 'Non affecté'}</span>
                        </div>
                        <div className="info-item">
                            <label>Classe ABC:</label>
                            <span>{emplacement.article_classe_abc || '-'}</span>
                        </div>
                        {emplacement.capacite_auto && (
                            <div className="info-item">
                                <label>Capacité Auto:</label>
                                <span>{emplacement.capacite_auto} unités</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Capacités */}
                <div className="info-section">
                    <h3>📊 Capacités</h3>
                    <div className="capacities-grid">
                        <div className="capacity-item">
                            <div className="capacity-label">Capacité Maximale</div>
                            <div className="capacity-value">{emplacement.capacite_max} unités</div>
                        </div>
                        <div className="capacity-item">
                            <div className="capacity-label">Capacité Actuelle</div>
                            <div className="capacity-value">{emplacement.capacite_actuelle} unités</div>
                        </div>
                        <div className="capacity-item">
                            <div className="capacity-label">Espace Libre</div>
                            <div className="capacity-value">{emplacement.capacite_max - emplacement.capacite_actuelle} unités</div>
                        </div>
                        <div className="capacity-item">
                            <div className="capacity-label">Taux d'Occupation</div>
                            <div className="capacity-value">{pourcentageOccupation.toFixed(1)}%</div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="details-actions">
                <button onClick={onBack} className="btn btn-secondary">
                    ← Retour
                </button>
                <button onClick={onEdit} className="btn btn-primary">
                    ✏️ Modifier l'Emplacement
                </button>
            </div>
        </div>
    );
};

export default EmplacementDetails;
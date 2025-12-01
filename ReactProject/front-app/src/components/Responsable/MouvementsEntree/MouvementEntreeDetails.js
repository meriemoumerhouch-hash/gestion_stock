import React from 'react';
import './MouvementEntreeDetails.css';

const MouvementEntreeDetails = ({ mouvement, onEdit, onBack }) => {
    if (!mouvement) {
        return (
            <div className="mouvement-entree-details-container">
                <div className="error-message">
                    ❌ Aucun mouvement sélectionné
                </div>
                <button onClick={onBack} className="btn btn-secondary">
                    ← Retour
                </button>
            </div>
        );
    }

    const getTypeEntreeColor = (type) => {
        const colors = {
            'achat': '#27ae60',
            'transfert': '#3498db',
            'retour': '#f39c12'
        };
        return colors[type] || '#95a5a6';
    };

    const getTypeEntreeIcon = (type) => {
        const icons = {
            'achat': '🛒',
            'transfert': '🔄', 
            'retour': '📦'
        };
        return icons[type] || '📥';
    };

    return (
        <div className="mouvement-entree-details-container">
            <div className="details-header">
                <button onClick={onBack} className="btn btn-outline back-btn">
                    ← Retour à la liste
                </button>
                <h1>Détails de l'Entrée #{mouvement.id_entree}</h1>
                <button onClick={onEdit} className="btn btn-primary">
                    ✏️ Modifier
                </button>
            </div>

            <div className="details-content">
                {/* Carte de statut */}
                <div className="status-card">
                    <div className="status-header">
                        <h3>Type d'Entrée</h3>
                        <span 
                            className="type-badge large"
                            style={{ backgroundColor: getTypeEntreeColor(mouvement.type_entree) }}
                        >
                            {getTypeEntreeIcon(mouvement.type_entree)} {mouvement.type_entree}
                        </span>
                    </div>
                    <div className="status-info">
                        <div className="status-item">
                            <span className="label">Date d'entrée:</span>
                            <span className="value">{mouvement.date_entree}</span>
                        </div>
                        {mouvement.documents_reglementaires && (
                            <div className="status-item">
                                <span className="label">Documents:</span>
                                <span className="value">{mouvement.documents_reglementaires}</span>
                            </div>
                        )}
                    </div>
                </div>

                {/* Informations article et lot */}
                <div className="info-section">
                    <h3>📦 Article et Lot</h3>
                    <div className="info-grid">
                        <div className="info-item">
                            <label>Article:</label>
                            <span>{mouvement.article_nom || 'N/A'}</span>
                        </div>
                        <div className="info-item">
                            <label>Famille:</label>
                            <span>{mouvement.id_article?.famille || 'N/A'}</span>
                        </div>
                        <div className="info-item">
                            <label>Lot:</label>
                            <span>{mouvement.lot_info || 'N/A'}</span>
                        </div>
                        <div className="info-item">
                            <label>ID Mouvement:</label>
                            <span>#{mouvement.id_entree}</span>
                        </div>
                    </div>
                </div>

                {/* Informations supplémentaires */}
                <div className="info-section">
                    <h3>📊 Informations Complémentaires</h3>
                    <div className="additional-info">
                        <div className="info-card">
                            <div className="info-card-icon">📅</div>
                            <div className="info-card-content">
                                <div className="info-card-label">Date d'enregistrement</div>
                                <div className="info-card-value">{mouvement.date_entree}</div>
                            </div>
                        </div>
                        
                        <div className="info-card">
                            <div className="info-card-icon">🔄</div>
                            <div className="info-card-content">
                                <div className="info-card-label">Type d'opération</div>
                                <div className="info-card-value">{mouvement.type_entree}</div>
                            </div>
                        </div>

                        {mouvement.documents_reglementaires && (
                            <div className="info-card">
                                <div className="info-card-icon">📄</div>
                                <div className="info-card-content">
                                    <div className="info-card-label">Documents</div>
                                    <div className="info-card-value">{mouvement.documents_reglementaires}</div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <div className="details-actions">
                <button onClick={onBack} className="btn btn-secondary">
                    ← Retour à la liste
                </button>
                <button onClick={onEdit} className="btn btn-primary">
                    ✏️ Modifier cette entrée
                </button>
            </div>
        </div>
    );
};

export default MouvementEntreeDetails;
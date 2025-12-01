import React, { useState } from 'react';
import MouvementsEntreeList from './MouvementsEntreeList';
import MouvementEntreeForm from './MouvementEntreeForm';
import MouvementEntreeDetails from './MouvementEntreeDetails';
import './MouvementsEntreePage.css';

const MouvementsEntreePage = ({ mode = 'list' }) => {
    const [currentView, setCurrentView] = useState(mode);
    const [selectedMouvement, setSelectedMouvement] = useState(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleAddMouvement = () => {
        setSelectedMouvement(null);
        setCurrentView('add');
    };

    const handleEditMouvement = (mouvement) => {
        setSelectedMouvement(mouvement);
        setCurrentView('edit');
    };

    const handleViewDetails = (mouvement) => {
        setSelectedMouvement(mouvement);
        setCurrentView('details');
    };

    const handleSuccess = () => {
        setCurrentView('list');
        setRefreshTrigger(prev => prev + 1);
    };

    const handleCancel = () => {
        setCurrentView('list');
        setSelectedMouvement(null);
    };

    const renderCurrentView = () => {
        switch (currentView) {
            case 'add':
            case 'edit':
                return (
                    <MouvementEntreeForm
                        mouvement={selectedMouvement}
                        mode={currentView}
                        onSuccess={handleSuccess}
                        onCancel={handleCancel}
                    />
                );
            case 'details':
                return (
                    <MouvementEntreeDetails
                        mouvement={selectedMouvement}
                        onEdit={() => setCurrentView('edit')}
                        onBack={handleCancel}
                    />
                );
            default:
                return (
                    <MouvementsEntreeList
                        onAddMouvement={handleAddMouvement}
                        onEditMouvement={handleEditMouvement}
                        onViewDetails={handleViewDetails}
                        refreshTrigger={refreshTrigger}
                    />
                );
        }
    };

    return (
        <div className="mouvements-entree-page">
            <div className="mouvements-entree-page-container">
                {renderCurrentView()}
            </div>
        </div>
    );
};

export default MouvementsEntreePage;
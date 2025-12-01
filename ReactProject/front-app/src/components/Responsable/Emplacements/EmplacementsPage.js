import React, { useState } from 'react';
import EmplacementsList from './EmplacementsList';
import EmplacementForm from './EmplacementForm';
import EmplacementDetails from './EmplacementDetails';
import './EmplacementsPage.css';

const EmplacementsPage = () => {
    const [currentView, setCurrentView] = useState('list'); // 'list', 'add', 'edit', 'details'
    const [selectedEmplacement, setSelectedEmplacement] = useState(null);
    const [refreshTrigger, setRefreshTrigger] = useState(0);

    const handleAddEmplacement = () => {
        setSelectedEmplacement(null);
        setCurrentView('add');
    };

    const handleEditEmplacement = (emplacement) => {
        setSelectedEmplacement(emplacement);
        setCurrentView('edit');
    };

    const handleViewDetails = (emplacement) => {
        setSelectedEmplacement(emplacement);
        setCurrentView('details');
    };

    const handleSuccess = () => {
        setCurrentView('list');
        setRefreshTrigger(prev => prev + 1); // Rafraîchir la liste
    };

    const handleCancel = () => {
        setCurrentView('list');
        setSelectedEmplacement(null);
    };

    const renderCurrentView = () => {
        switch (currentView) {
            case 'add':
            case 'edit':
                return (
                    <EmplacementForm
                        emplacement={selectedEmplacement}
                        mode={currentView}
                        onSuccess={handleSuccess}
                        onCancel={handleCancel}
                    />
                );
            case 'details':
                return (
                    <EmplacementDetails
                        emplacement={selectedEmplacement}
                        onEdit={() => setCurrentView('edit')}
                        onBack={handleCancel}
                    />
                );
            default:
                return (
                    <EmplacementsList
                        onAddEmplacement={handleAddEmplacement}
                        onEditEmplacement={handleEditEmplacement}
                        onViewDetails={handleViewDetails}
                        refreshTrigger={refreshTrigger}
                    />
                );
        }
    };

    return (
        <div className="emplacements-page">
            {renderCurrentView()}
        </div>
    );
};

export default EmplacementsPage;
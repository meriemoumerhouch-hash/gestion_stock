import React, { useState } from 'react';
import LotForm from './LotForm';
import LotsList from './LotsList';

const LotsPage = ({ mode = 'list' }) => {
    const [currentMode, setCurrentMode] = useState(mode);
    const [editingLot, setEditingLot] = useState(null);

    const handleCreateSuccess = (newLot) => {
        console.log('✅ Lot créé:', newLot);
        setCurrentMode('list');
        setEditingLot(null);
    };

    const handleEditSuccess = (updatedLot) => {
        console.log('✅ Lot modifié:', updatedLot);
        setCurrentMode('list');
        setEditingLot(null);
    };

    const handleCancel = () => {
        setCurrentMode('list');
        setEditingLot(null);
    };

    const handleEditLot = (lot) => {
        console.log('✏️ Édition lot:', lot);
        setEditingLot(lot);
        setCurrentMode('edit');
    };

    return (
        <div className="lots-page">
            {currentMode === 'list' && (
                <LotsList 
                    onAddLot={() => {
                        setEditingLot(null);
                        setCurrentMode('add');
                    }}
                    onEditLot={handleEditLot}
                />
            )}
            
            {(currentMode === 'add' || currentMode === 'edit') && (
                <LotForm 
                    lot={editingLot} // Passer le lot à modifier
                    mode={currentMode} // 'add' ou 'edit'
                    onSuccess={currentMode === 'add' ? handleCreateSuccess : handleEditSuccess}
                    onCancel={handleCancel}
                />
            )}
        </div>
    );
};

export default LotsPage;
import React, { useState } from 'react';
import MouvementSortieExterneForm from './MouvementSortieExterneForm';
import MouvementsSortieExterneList from './MouvementsSortieExterneList';

const MouvementsSortieExternePage = ({ mode = 'list' }) => {
    const [currentMode, setCurrentMode] = useState(mode);
    const [editingMouvement, setEditingMouvement] = useState(null);

    const handleCreateSuccess = (newMouvement) => {
        console.log('✅ Mouvement créé:', newMouvement);
        setCurrentMode('list');
        setEditingMouvement(null);
    };

    const handleEditSuccess = (updatedMouvement) => {
        console.log('✅ Mouvement modifié:', updatedMouvement);
        setCurrentMode('list');
        setEditingMouvement(null);
    };

    const handleCancel = () => {
        setCurrentMode('list');
        setEditingMouvement(null);
    };

    const handleEditMouvement = (mouvement) => {
        console.log('✏️ Édition mouvement:', mouvement);
        setEditingMouvement(mouvement);
        setCurrentMode('edit');
    };

    return (
        <div className="mouvements-sortie-externe-page">
            {currentMode === 'list' && (
                <MouvementsSortieExterneList 
                    onAddMouvement={() => {
                        setEditingMouvement(null);
                        setCurrentMode('add');
                    }}
                    onEditMouvement={handleEditMouvement}
                />
            )}
            
            {(currentMode === 'add' || currentMode === 'edit') && (
                <MouvementSortieExterneForm 
                    mouvement={editingMouvement}
                    mode={currentMode}
                    onSuccess={currentMode === 'add' ? handleCreateSuccess : handleEditSuccess}
                    onCancel={handleCancel}
                />
            )}
        </div>
    );
};

export default MouvementsSortieExternePage;
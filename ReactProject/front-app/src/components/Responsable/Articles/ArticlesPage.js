import React, { useState } from 'react';
import ArticleForm from './ArticleForm';
import ArticlesList from './ArticlesList';
import './ArticlesPage.css'; // Import du CSS
const ArticlesPage = ({ mode = 'list' }) => {
    const [currentMode, setCurrentMode] = useState(mode);
    const [editingArticle, setEditingArticle] = useState(null);

    const handleCreateSuccess = (newArticle) => {
        console.log('✅ Article créé:', newArticle);
        setCurrentMode('list');
        setEditingArticle(null);
    };

    const handleEditSuccess = (updatedArticle) => {
        console.log('✅ Article modifié:', updatedArticle);
        setCurrentMode('list');
        setEditingArticle(null);
    };

    const handleCancel = () => {
        setCurrentMode('list');
        setEditingArticle(null);
    };

    const handleEditArticle = (article) => {
        console.log('✏️ Édition article:', article);
        setEditingArticle(article);
        setCurrentMode('edit');
    };

    return (
        <div className="articles-page">
            {currentMode === 'list' && (
                <ArticlesList 
                    onAddArticle={() => {
                        setEditingArticle(null);
                        setCurrentMode('add');
                    }}
                    onEditArticle={handleEditArticle}
                />
            )}
            
            {(currentMode === 'add' || currentMode === 'edit') && (
                <ArticleForm 
                    article={editingArticle} // Passer l'article à modifier
                    mode={currentMode} // 'add' ou 'edit'
                    onSuccess={currentMode === 'add' ? handleCreateSuccess : handleEditSuccess}
                    onCancel={handleCancel}
                />
            )}
        </div>
    );
};

export default ArticlesPage;
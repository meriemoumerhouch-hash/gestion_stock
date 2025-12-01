document.addEventListener('DOMContentLoaded', function() {
    const articleSelect = document.querySelector('#id_id_article');
    const capaciteMaxInput = document.querySelector('#id_capacite_max');
    
    if (articleSelect && capaciteMaxInput) {
        articleSelect.addEventListener('change', function() {
            const articleId = this.value;
            
            if (articleId) {
                // Faire une requête AJAX pour obtenir la capacité automatique
                fetch(`/admin/gestion_stock/emplacement/get_capacite_auto/?article_id=${articleId}`)
                    .then(response => response.json())
                    .then(data => {
                        if (data.capacite_auto && capaciteMaxInput.value === '0') {
                            capaciteMaxInput.value = data.capacite_auto;
                        }
                    });
            }
        });
    }
});
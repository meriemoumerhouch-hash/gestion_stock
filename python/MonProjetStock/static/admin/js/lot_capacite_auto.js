// static/admin/js/lot_capacite_auto.js
document.addEventListener('DOMContentLoaded', function() {
    const procheSelect = document.querySelector('#id_proche');
    const capaciteDisplay = document.querySelector('.field-capacite_correspondante .readonly');
    
    function updateCapaciteDisplay() {
        if (procheSelect && capaciteDisplay) {
            const proche = procheSelect.value;
            const capacites = {
                '1': '5 (pour proche: 1)',
                '20': '50 (pour proche: 20)', 
                '100': '300 (pour proche: 100)'
            };
            
            if (proche in capacites) {
                capaciteDisplay.textContent = capacites[proche];
            } else {
                capaciteDisplay.textContent = 'Sélectionnez un proche';
            }
        }
    }
    
    if (procheSelect) {
        procheSelect.addEventListener('change', updateCapaciteDisplay);
        // Mettre à jour au chargement initial
        updateCapaciteDisplay();
    }
});
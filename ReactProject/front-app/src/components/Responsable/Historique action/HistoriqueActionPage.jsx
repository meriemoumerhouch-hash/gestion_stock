import React, { useState, useEffect, useCallback } from 'react';
import { historiqueActionsAPI } from '../../../services/api'; // Ajustez le chemin vers votre fichier api.js
import moment from 'moment';
import 'moment/locale/fr'; 
import './hA.css';
// Pour le formatage en français
// Importez vos composants UI (si vous en avez) :
// import Table from '../../common/Table/Table'; 
// import Pagination from '../../common/Pagination/Pagination';

// Initialisation de moment en français
moment.locale('fr');

const HistoriqueActionPage = () => {
    // --- États du composant ---
    const [historique, setHistorique] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(10);
    const [totalItems, setTotalItems] = useState(0);

    // --- Fonction de Récupération des Données (Fetch) ---
    const fetchData = useCallback(async (page = 1) => {
        setLoading(true);
        setError(null);

        // Vous pouvez ajouter des filtres dans l'objet params si vous les implémentez
        const params = {
            page: page,
            page_size: pageSize,
            // Ajoutez ici d'autres paramètres de filtre si nécessaire
        };

        try {
            const response = await historiqueActionsAPI.getHistoriqueActions();
            
            // Si votre API utilise la pagination (page, results, count) :
            // setHistorique(response.results);
            // setTotalItems(response.count);
            // setCurrentPage(page);
            
            // Si votre API renvoie simplement une liste :
            setHistorique(response); 
            setTotalItems(response.length); // Simule le total
            
        } catch (err) {
            console.error('❌ Erreur API Historique Actions:', err.response || err);
            // L'intercepteur 401 gère la déconnexion, mais on affiche une erreur générique
            setError("Erreur lors du chargement de l'historique des actions. Vérifiez la connexion à l'API ou les permissions.");
        } finally {
            setLoading(false);
        }
    }, [pageSize]);

    // --- useEffect pour le chargement initial ---
    useEffect(() => {
        fetchData(1); // Charge la première page au montage
    }, [fetchData]);

    // --- Gestion du Changement de Page ---
    const handlePageChange = (page) => {
        fetchData(page);
    };


    // --- Logique d'affichage des détails (pour rendre le JSON plus lisible) ---
    const formatDetails = (details) => {
        if (!details) return "N/A";
        try {
            // Tente de parser le JSON stocké dans le champ 'details'
            const parsed = JSON.parse(details);
            
            // Affiche les clés et les valeurs sur plusieurs lignes
            return (
                <ul style={{ listStyleType: 'none', paddingLeft: 0, margin: 0, fontSize: '0.9em' }}>
                    {Object.entries(parsed).map(([key, value]) => (
                        <li key={key}>
                            <strong>{key} :</strong> {String(value)}
                        </li>
                    ))}
                </ul>
            );
        } catch (e) {
            // Retourne le texte brut si ce n'est pas un JSON valide (ou si c'est déjà une chaîne simple)
            return String(details);
        }
    };

    // --- Définition des colonnes du tableau ---
    const columns = [
        { 
            header: 'Date', 
            accessor: 'date_action', 
            render: (date) => moment(date).format('DD/MM/YYYY HH:mm') 
        },
      // Assurez-vous que l'API renvoie ce champ
        { header: 'Action', accessor: 'type_action' },
        { header: 'Table', accessor: 'table_affectee' },
        { 
            header: 'Détails', 
            accessor: 'details_simplifies', 
            render: (details) => formatDetails(details) 
        },
    ];

    // --- Rendu du Composant ---

    if (loading) {
        return <div className="loading-state">Chargement de l'historique... ⏳</div>;
    }

    if (error) {
        return <div className="error-state">Erreur: {error} 🛑</div>;
    }

    return (
        <div className="historique-action-page">
            <h2 className="page-title">📜 Historique des Actions d'Audit</h2>
            
            {/* Vous pourriez ajouter ici un composant de Filtres */}

            <div className="table-container">
                {/* Remplacez ce bloc div par votre composant Table 
                    <Table columns={columns} data={historique} />
                */}
                
                {/* Rendu simple du tableau si vous n'avez pas de composant Table */}
                <table className="data-table">
                    <thead>
                        <tr>
                            {columns.map(col => <th key={col.header}>{col.header}</th>)}
                        </tr>
                    </thead>
                    <tbody>
                        {historique.map((row, index) => (
                            <tr key={index}>
                                {columns.map(col => (
                                    <td key={col.accessor}>
                                        {col.render ? col.render(row[col.accessor]) : row[col.accessor]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
                {/* Fin du rendu simple */}
            </div>

            {/* Remplacez ce bloc div par votre composant Pagination si vous avez implémenté la pagination 
                <Pagination 
                    currentPage={currentPage}
                    totalItems={totalItems}
                    pageSize={pageSize}
                    onPageChange={handlePageChange}
                />
            */}
        </div>
    );
};

export default HistoriqueActionPage;
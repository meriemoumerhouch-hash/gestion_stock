// 1. Laissez l'importation par défaut (apiInstance)
import apiInstance from '../services/api.js'; 

/**
 * Récupère la liste des utilisateurs...
 */
export const getUsersForForm = async () => {
    try {
        // 2. Utilisez apiInstance au lieu de api
        const response = await apiInstance.get('/utilisateurs/'); 
        return response.data;

    } catch (error) {
        console.error("Erreur [getUsersForForm] : Échec du chargement des utilisateurs.", error.response || error);
        throw error;
    }
};
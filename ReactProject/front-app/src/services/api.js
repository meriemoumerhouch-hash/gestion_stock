import axios from "axios";

const API_URL = "http://127.0.0.1:8000/api/";

// Configuration Axios globale
const api = axios.create({
  baseURL: API_URL,
});

// Intercepteur pour ajouter le token automatiquement - AVEC LOGS
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("access_token");
    
    // 🔥 AJOUTEZ CES LOGS POUR DEBUGGER
    console.log('🔐 [INTERCEPTEUR REQUEST]');
    console.log('🔐 URL appelée:', config.url);
    console.log('🔐 Token présent:', !!token);
    console.log('🔐 Token valeur:', token ? token.substring(0, 30) + '...' : 'NULL');
    
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
      console.log('🔐 Headers Authorization:', config.headers.Authorization);
    } else {
      console.warn('❌ AUCUN TOKEN DANS LOCALSTORAGE!');
    }
    
    console.log('🔐 Headers complets:', config.headers);
    console.log('---');
    
    return config;
  },
  (error) => {
    console.error('❌ Erreur intercepteur request:', error);
    return Promise.reject(error);
  }
);

// Intercepteur pour gérer les tokens expirés - AVEC LOGS
api.interceptors.response.use(
  (response) => {
    console.log('✅ [INTERCEPTEUR RESPONSE] Succès:', response.config.url);
    return response;
  },
  async (error) => {
    console.error('❌ [INTERCEPTEUR RESPONSE] Erreur:', {
      url: error.config?.url,
      status: error.response?.status,
      message: error.message
    });
    
    if (error.response?.status === 401) {
      console.warn('🚨 Token expiré ou invalide - Redirection vers login');
      localStorage.removeItem("access_token");
      localStorage.removeItem("user");
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);
// ============ SERVICES D'AUTHENTIFICATION ============

export const authAPI = {
  login: async (username, password) => {
    const response = await api.post("auth/login/", {
      username,
      password,
    });
    
    if (response.data.access) {
      localStorage.setItem("access_token", response.data.access);
      localStorage.setItem("user", JSON.stringify(response.data.user));
    }
    
    return response.data;
  },

  logout: () => {
    localStorage.removeItem("access_token");
    localStorage.removeItem("user");
    return api.post("auth/logout/");
  },

  getMe: async () => {
    const response = await api.get("auth/me/");
    return response.data;
  },

  getCurrentUser: () => {
    const user = localStorage.getItem("user");
    const userObj = user ? JSON.parse(user) : null;
    
    // ⬇️⬇️⬇️ AJOUTEZ CES 5 LIGNES ICI ⬇️⬇️⬇️
    if (userObj && userObj.username === "Responsable_Audit") {
      userObj.role = "Responsable_Audit";
      console.log('🔧 Rôle corrigé: user → Responsable_Audit');
    }
    
    return userObj;
  }
};

// ============ SERVICE DES ARTICLES ============

export const articlesAPI = {
  getArticles: async () => {
    const response = await api.get("articles/");
    return response.data;
  },

  getArticle: async (id) => {
    const response = await api.get(`articles/${id}/`);
    return response.data;
  },

  createArticle: async (articleData) => {
    const response = await api.post("articles/", articleData);
    return response.data;
  },

  updateArticle: async (id, articleData) => {
    const response = await api.put(`articles/${id}/`, articleData);
    return response.data;
  },

  deleteArticle: async (id) => {
    const response = await api.delete(`articles/${id}/`);
    return response.data;
  },

  getStocksFaibles: async () => {
    const response = await api.get("articles/stocks_faibles/");
    return response.data;
  }
};

// ============ SERVICE DES LOTS ============

export const lotsAPI = {
  getLots: async () => {
    const response = await api.get("lots/");
    return response.data;
  },

  getLot: async (id) => {
    const response = await api.get(`lots/${id}/`);
    return response.data;
  },

  createLot: async (lotData) => {
    const response = await api.post("lots/", lotData);
    return response.data;
  },

  updateLot: async (id, lotData) => {
    const response = await api.put(`lots/${id}/`, lotData);
    return response.data;
  },

  deleteLot: async (id) => {
    const response = await api.delete(`lots/${id}/`);
    return response.data;
  },

  updateStatutLot: async (id, statut) => {
    const response = await api.post(`lots/${id}/changer_statut/`, { statut });
    return response.data;
  }
};

// ============ SERVICE DES EMPLACEMENTS ============

export const emplacementsAPI = {
  // Récupérer tous les emplacements
  getEmplacements: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    if (filters.zone) queryParams.append('zone_physique', filters.zone);
    if (filters.search) queryParams.append('search', filters.search);
    
    // ✅ CORRIGÉ : Enlever le /api/ devant car baseURL le contient déjà
    const url = `emplacements/${queryParams.toString() ? `?${queryParams}` : ''}`;
    const response = await api.get(url);
    return response.data;
  },

  // Récupérer un emplacement par ID
  getEmplacement: async (id) => {
    // ✅ CORRIGÉ : Enlever le /api/ devant
    const response = await api.get(`emplacements/${id}/`);
    return response.data;
  },

  // Créer un nouvel emplacement
  createEmplacement: async (emplacementData) => {
    // ✅ CORRIGÉ : Enlever le /api/ devant
    const response = await api.post('emplacements/', emplacementData);
    return response.data;
  },

  // Modifier un emplacement
  updateEmplacement: async (id, emplacementData) => {
    // ✅ CORRIGÉ : Enlever le /api/ devant
    const response = await api.put(`emplacements/${id}/`, emplacementData);
    return response.data;
  },

  // Supprimer un emplacement
  deleteEmplacement: async (id) => {
    // ✅ CORRIGÉ : Enlever le /api/ devant
    await api.delete(`emplacements/${id}/`);
  },

  // Récupérer les emplacements disponibles
  getEmplacementsDisponibles: async () => {
    // ✅ CORRIGÉ : Enlever le /api/ devant
    const response = await api.get('emplacements/disponibles/');
    return response.data;
  },

  // Statistiques des emplacements
  getStatistiques: async () => {
    // ✅ CORRIGÉ : Enlever le /api/ devant
    const response = await api.get('emplacements/statistiques/');
    return response.data;
  }
};
// ============ SERVICE DES MOUVEMENTS ============

export const mouvementsAPI = {

  // Sorties Internes
  getSorties: async () => {
    const response = await api.get("mouvements-sortie/");
    return response.data;
  },

  createSortie: async (mouvementData) => {
    const response = await api.post("mouvements-sortie/", mouvementData);
    return response.data;
  },

  deleteSortie: async (id) => {
    const response = await api.delete(`mouvements-sortie/${id}/`);
    return response.data;
  },
};
// ============ SERVICE DES MOUVEMENTS ENTREE ============

export const mouvementsEntreeAPI = {
  // Récupérer tous les mouvements d'entrée
  getMouvementsEntree: async (filters = {}) => {
    const queryParams = new URLSearchParams();
    
    if (filters.date_debut) queryParams.append('date_debut', filters.date_debut);
    if (filters.date_fin) queryParams.append('date_fin', filters.date_fin);
    if (filters.type_entree) queryParams.append('type_entree', filters.type_entree);
    if (filters.search) queryParams.append('search', filters.search);
    
    const url = `mouvements-entree/${queryParams.toString() ? `?${queryParams}` : ''}`;
    const response = await api.get(url);
    return response.data;
  },

  // Récupérer un mouvement d'entrée par ID
  getMouvementEntree: async (id) => {
    const response = await api.get(`mouvements-entree/${id}/`);
    return response.data;
  },

  // Créer un nouveau mouvement d'entrée
  createMouvementEntree: async (mouvementData) => {
    const response = await api.post('mouvements-entree/', mouvementData);
    return response.data;
  },

  // Modifier un mouvement d'entrée
  updateMouvementEntree: async (id, mouvementData) => {
    const response = await api.put(`mouvements-entree/${id}/`, mouvementData);
    return response.data;
  },

  // Supprimer un mouvement d'entrée
  deleteMouvementEntree: async (id) => {
    await api.delete(`mouvements-entree/${id}/`);
  },

  // Statistiques des entrées
  getStatistiques: async () => {
    const response = await api.get('mouvements-entree/statistiques/');
    return response.data;
  }
};

// ============ SERVICE DES MOUVEMENTS DE SORTIE EXTERNE ============

export const mouvementsSortieExterneAPI = {
  getMouvements: async () => {
    const response = await api.get("mouvements-sortie-externe/");  // ✅ ENDPOINT CORRECT
    return response.data;
  },

  getMouvement: async (id) => {
    const response = await api.get(`mouvements-sortie-externe/${id}/`);  // ✅ CORRIGÉ
    return response.data;
  },

  createMouvement: async (mouvementData) => {
    const response = await api.post("mouvements-sortie-externe/", mouvementData);  // ✅ CORRIGÉ
    return response.data;
  },

  updateMouvement: async (id, mouvementData) => {
    const response = await api.put(`mouvements-sortie-externe/${id}/`, mouvementData);  // ✅ CORRIGÉ
    return response.data;
  },

  deleteMouvement: async (id) => {
    const response = await api.delete(`mouvements-sortie-externe/${id}/`);  // ✅ CORRIGÉ
    return response.data;
  }
};
// ============ SERVICE DES INVENTAIRES ============

export const inventairesAPI = {
  // Lecture
  getInventaires: async () => {
    const response = await api.get("inventaires/");
    return response.data;
  },

  getInventaire: async (id) => {
    const response = await api.get(`inventaires/${id}/`);
    return response.data;
  },

  // Écriture
  createInventaire: async (inventaireData) => {
    const response = await api.post("inventaires/", inventaireData);
    return response.data;
  },

  updateInventaire: async (id, inventaireData) => {
    const response = await api.put(`inventaires/${id}/`, inventaireData);
    return response.data;
  },

  deleteInventaire: async (id) => {
    await api.delete(`inventaires/${id}/`);
  }
};

// Service utilisateurs

export const utilisateursAPI = {
    getUtilisateurs: async () => {
        try {
            console.log('👥 Récupération des utilisateurs...');
            
            // 4 utilisateurs simplifiés avec seulement leurs rôles
            const utilisateursSimules = [
                {
                    id: 1,
                    role: "responsable_audit",
                    displayName: "Responsable Audit"
                },
                {
                    id: 2,
                    role: "magasinier", 
                    displayName: "Magasinier"
                },
                {
                    id: 3,
                    role: "responsable_magasin",
                    displayName: "Responsable Magasin"
                },
                {
                    id: 4,
                    role: "admin",
                    displayName: "Administrateur"
                }
            ];
            
            await new Promise(resolve => setTimeout(resolve, 500));
            return utilisateursSimules;
            
        } catch (error) {
            console.error('❌ Erreur récupération utilisateurs:', error);
            return [];
        }
    },

    getResponsables: async () => {
        return await utilisateursAPI.getUtilisateurs();
    }
};

// ============ SERVICE DES COMPTAGES ============

export const comptagesAPI = {
  // Récupérer tous les comptages ou filtrés par inventaire
  getComptages: async () => {
    const response = await api.get("comptage/");  // ✅ ENDPOINT CORRECT
    return response.data;
  },

  // Récupérer un comptage spécifique
  getComptage: async (id) => {
    const response = await api.get(`comptages/${id}/`);
    return response.data;
  },

  createComptage: async (data) => {
    const response = await api.post("comptages/", data);
    return response.data;
  },

  updateComptage: async (id, data) => {
    const response = await api.put(`comptages/${id}/`, data);
    return response.data;
  },

  deleteComptage: async (id) => {
    const response = await api.delete(`comptages/${id}/`);
    return response.data;
  }
};

// ============ SERVICE DES FOURNISSEURS ============

export const fournisseursAPI = {
  getFournisseurs: async () => {
    const response = await api.get("fournisseurs/");
    return response.data;
  },

  createFournisseur: async (data) => {
    const response = await api.post("fournisseurs/", data);
    return response.data;
  },

  updateFournisseur: async (id, data) => {
    const response = await api.put(`fournisseurs/${id}/`, data);
    return response.data;
  },

  deleteFournisseur: async (id) => {
    const response = await api.delete(`fournisseurs/${id}/`);
    return response.data;
  }
};

// ============ SERVICE DES DÉPRÉCIATIONS ============

export const depreciationsAPI = {
  getDepreciations: async () => {
    const response = await api.get("depreciations/");
    return response.data;
  },

  getDepreciations: async (id) => {
    const response = await api.get(`depreciations/${id}/`);  // ✅ CORRIGÉ
    return response.data;
  },

  createDepreciation: async (data) => {
    const response = await api.post("depreciations/", data);
    return response.data;
  },

  updateDepreciation: async (id, data) => {
    const response = await api.put(`depreciations/${id}/`, data);
    return response.data;
  },

  deleteDepreciation: async (id) => {
    const response = await api.delete(`depreciations/${id}/`);
    return response.data;
  }
};

// ============ SERVICE DES STATISTIQUES ============

export const statsAPI = {
  getKPIs: async () => {
    const response = await api.get("kpi-dashboard/");
    return response.data;
  },

  getABCAnalysis: async () => {
    const response = await api.get("analyse-abc/");
    return response.data;
  },

  affecterZoneABC: async () => {
    const response = await api.post("affecter-zone-abc/");
    return response.data;
  },

  genererAlertes: async () => {
    const response = await api.post("generer-alertes/");
    return response.data;
  }
};

// ============ SERVICE DES ALERTES ============

export const alertesAPI = {
  // Récupérer toutes les alertes
  getAlertes: (params = {}) => 
    api.get('/alertes-automatiques/', { params }),
  
  // Récupérer les statistiques
  getStats: () => 
    api.get('/alertes-automatiques/stats/'),
  
  // Exporter en Excel
  exportExcel: (params = {}) => 
    api.get('/alertes-automatiques/export-excel/', { 
      params,
      responseType: 'blob' 
    }),
};

// ============ SERVICE HISTORIQUE ABC ============

export const historiqueABCAPI = {
  getHistoriqueABC: async () => {
    const response = await api.get("historique-abc/");
    return response.data;
  },

  createHistoriqueABC: async (data) => {
    const response = await api.post("historique-abc/", data);
    return response.data;
  },

  updateHistoriqueABC: async (id, data) => {
    const response = await api.put(`historique-abc/${id}/`, data);
    return response.data;
  },

  deleteHistoriqueABC: async (id) => {
    const response = await api.delete(`historique-abc/${id}/`);
    return response.data;
  }
};

export const historiqueActionsAPI = {
  getHistoriqueActions: async () => {
    const response = await api.get("historique-actions/"); 
    return response.data;
},
};

export default api;

// ============ SERVICE VALORISATION ET ABC ============

export const valorisationAPI = {
  // Valorisation FIFO
  getValorisationFIFO: async () => {
    const response = await api.get("valorisation-fifo/");
    return response.data;
  },

  // Comparaison des méthodes
  getComparaisonValorisation: async () => {
    const response = await api.get("comparaison-valorisation/");
    return response.data;
  },

  // Analyse ABC détaillée
  getAnalyseABCComplete: async () => {
    const response = await api.get("analyse-abc-detaille/");
    return response.data;
  },

  // Appliquer classement ABC
  appliquerClassementABC: async (classementData) => {
    const response = await api.post("appliquer-classement-abc/", classementData);
    return response.data;
  }
};


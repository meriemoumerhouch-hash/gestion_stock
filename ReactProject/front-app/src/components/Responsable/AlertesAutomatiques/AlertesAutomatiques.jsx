import React, { useState, useEffect } from 'react';
import axios from 'axios';
import FiltresAlertes from './FiltresAlertes';
import TableauAlertes from './TableauAlertes';
import './AlertesAutomatiques.css';
const AlertesAutomatiques = () => {
  const [filtres, setFiltres] = useState({
    search: '',
    criticite: '',
    ordering: '-priorite_alerte'
  });
  const [alertes, setAlertes] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [exportLoading, setExportLoading] = useState(false);

  const API_URL = "http://127.0.0.1:8000/api/";

  // Fonction pour récupérer le token
  const getAuthToken = () => {
    return localStorage.getItem("access_token");
  };

  // Filtrer les alertes selon la criticité (colonne "Criticité")
  const alertesFiltrees = alertes.filter(alerte => {
    if (!filtres.criticite) return true;
    
    // Filtrer directement par le texte de la colonne "Criticité"
    const texteCriticite = alerte.criticite_alerte || '';
    
    switch(filtres.criticite) {
      case 'urgente': return texteCriticite.includes('🔴') || texteCriticite.includes('URGENTE');
      case 'moyenne': return texteCriticite.includes('🟠') || texteCriticite.includes('MOYENNE');
      case 'faible': return texteCriticite.includes('🟡') || texteCriticite.includes('FAIBLE');
      case 'normale': return texteCriticite.includes('✅') || texteCriticite.includes('NORMALE');
      default: return true;
    }
  });

  useEffect(() => {
    fetchAlertes();
    fetchStats();
  }, [filtres.search, filtres.ordering]);

  const fetchAlertes = async () => {
    try {
      setLoading(true);
      const token = getAuthToken();
      
      if (!token) {
        setError("Vous n'êtes pas connecté. Veuillez vous reconnecter.");
        setLoading(false);
        return;
      }

      const params = {
        search: filtres.search,
        ordering: filtres.ordering
      };

      const response = await axios.get(`${API_URL}alertes-automatiques/`, {
        params: params,
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      setAlertes(response.data);
      setError(null);
    } catch (err) {
      console.error('Erreur API:', err);
      if (err.response?.status === 401) {
        setError("Session expirée. Veuillez vous reconnecter.");
        window.location.href = '/login';
      } else {
        setError(err.response?.data?.detail || err.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const token = getAuthToken();
      const response = await axios.get(`${API_URL}alertes-automatiques/stats/`, {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      setStats(response.data);
    } catch (err) {
      console.error('Erreur stats:', err);
    }
  };

  const handleRefresh = () => {
    fetchAlertes();
    fetchStats();
  };

  // Fonction pour exporter en Excel
  const exporterExcel = async () => {
    try {
      setExportLoading(true);
      const token = getAuthToken();
      
      const response = await axios.get(`${API_URL}alertes-automatiques/export-excel/`, {
        params: {
          search: filtres.search,
          ordering: filtres.ordering
        },
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        responseType: 'blob'
      });

      // Créer un URL pour le blob et déclencher le téléchargement
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      
      // Générer un nom de fichier avec date
      const date = new Date().toISOString().split('T')[0];
      link.setAttribute('download', `alertes_${date}.xlsx`);
      
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
    } catch (err) {
      console.error('Erreur export Excel:', err);
      alert('Erreur lors de l\'export Excel: ' + (err.response?.data?.detail || err.message));
    } finally {
      setExportLoading(false);
    }
  };

  // Vérifier si l'utilisateur est connecté
  useEffect(() => {
    const token = getAuthToken();
    if (!token) {
      setError("Veuillez vous connecter pour accéder aux alertes.");
      setLoading(false);
    }
  }, []);

  if (loading) return (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <p>Chargement des alertes en cours...</p>
    </div>
  );
  
  if (error) return (
    <div className="error-container">
      <div className="error-icon">❌</div>
      <h3>Erreur</h3>
      <p>{error}</p>
      <button onClick={handleRefresh} className="btn-retry">
        Réessayer
      </button>
      {error.includes("connect") && (
        <button 
          onClick={() => window.location.href = '/login'}
          className="btn-login"
          style={{
            marginLeft: '10px',
            background: '#27ae60',
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: '6px',
            cursor: 'pointer'
          }}
        >
          Se connecter
        </button>
      )}
    </div>
  );

  return (
    <div className="alertes-automatiques">
      <div className="header-alertes">
        <div className="title-section">
          <h1>🔔 Alertes Automatiques</h1>
          <p>Surveillance en temps réel des stocks critiques</p>
        </div>
        <div className="header-buttons">
          <button 
            onClick={exporterExcel}
            disabled={exportLoading}
            className="btn-export"
            style={{
              background: '#27ae60',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '6px',
              cursor: 'pointer',
              marginRight: '10px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              opacity: exportLoading ? 0.6 : 1
            }}
          >
            {exportLoading ? '⏳ Export...' : '📊 Exporter Excel'}
          </button>
          <button onClick={handleRefresh} className="btn-refresh">
            🔄 Actualiser
          </button>
        </div>
      </div>
      
      <FiltresAlertes 
        filtres={filtres} 
        onFiltresChange={setFiltres} 
      />
      
      <TableauAlertes alertes={alertesFiltrees} />
    </div>
  );
};

export default AlertesAutomatiques;
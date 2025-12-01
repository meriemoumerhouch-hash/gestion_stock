import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Dashboard.css';

const AuditDashboard = () => {
    const [stats, setStats] = useState({
        inventairesEnCours: 0,
        comptagesRealises: 0,
        ecartsIdentifies: 0,
        alertesActives: 0
    });
    const [loading, setLoading] = useState(true);

    const API_URL = "http://127.0.0.1:8000/api";

    const getAuthToken = () => {
        return localStorage.getItem("access_token");
    };

    useEffect(() => {
        fetchDashboardData();
    }, []);

    const fetchDashboardData = async () => {
        try {
            const token = getAuthToken();
            
            // Récupérer les inventaires
            const inventairesResponse = await axios.get(`${API_URL}/inventaires/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            
            // Récupérer les comptages
            const comptagesResponse = await axios.get(`${API_URL}/comptages/`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });

            // Calculer les statistiques
            const inventairesEnCours = inventairesResponse.data.filter(
                inv => inv.statut_inventaire?.toLowerCase().includes('en cours')
            ).length;

            const comptagesRealises = comptagesResponse.data.length;

            const ecartsIdentifies = comptagesResponse.data.filter(
                comp => comp.ecart_quantite !== 0
            ).length;

            setStats({
                inventairesEnCours,
                comptagesRealises,
                ecartsIdentifies,
                alertesActives: 0
            });

        } catch (err) {
            console.error('Erreur chargement dashboard audit:', err);
            // Données de démo
            setStats({
                inventairesEnCours: 3,
                comptagesRealises: 45,
                ecartsIdentifies: 12,
                alertesActives: 5
            });
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="loading-spinner"></div>
                <p>Chargement du tableau de bord audit...</p>
            </div>
        );
    }

    return (
        <div className="audit-dashboard">
            <div className="dashboard-header">
                <h1>📊 Tableau de Bord - Responsable Audit</h1>
                <p>Supervision des opérations d'inventaire et de comptage</p>
            </div>

            {/* Cartes de statistiques */}
            <div className="stats-grid">
                <div className="stat-card audit-card">
                    <div className="stat-icon">📋</div>
                    <div className="stat-content">
                        <h3>{stats.inventairesEnCours}</h3>
                        <p>Inventaires en Cours</p>
                    </div>
                </div>

                <div className="stat-card audit-card">
                    <div className="stat-icon">🔢</div>
                    <div className="stat-content">
                        <h3>{stats.comptagesRealises}</h3>
                        <p>Comptages Réalisés</p>
                    </div>
                </div>

                <div className="stat-card audit-card">
                    <div className="stat-icon">⚠️</div>
                    <div className="stat-content">
                        <h3>{stats.ecartsIdentifies}</h3>
                        <p>Écarts Identifiés</p>
                    </div>
                </div>

                <div className="stat-card audit-card">
                    <div className="stat-icon">🚨</div>
                    <div className="stat-content">
                        <h3>{stats.alertesActives}</h3>
                        <p>Alertes Actives</p>
                    </div>
                </div>
            </div>

            {/* Actions rapides */}
            <div className="quick-actions">
                <h2>Actions Rapides</h2>
                <div className="actions-grid">
                    <button 
                        className="action-btn audit-action"
                        onClick={() => window.location.hash = '#/inventaires'}
                    >
                        <span className="action-icon">📋</span>
                        <span>Gérer les Inventaires</span>
                    </button>
                    
                    <button 
                        className="action-btn audit-action"
                        onClick={() => window.location.hash = '#/comptages'}
                    >
                        <span className="action-icon">🔢</span>
                        <span>Effectuer des Comptages</span>
                    </button>
                    
                    <button 
                        className="action-btn audit-action"
                        onClick={() => window.location.hash = '#/historique-actions'}
                    >
                        <span className="action-icon">📝</span>
                        <span>Voir l'Historique</span>
                    </button>
                    
                    <button 
                        className="action-btn audit-action"
                        onClick={() => window.location.hash = '#/alertes-automatiques'}
                    >
                        <span className="action-icon">🚨</span>
                        <span>Consulter les Alertes</span>
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AuditDashboard;
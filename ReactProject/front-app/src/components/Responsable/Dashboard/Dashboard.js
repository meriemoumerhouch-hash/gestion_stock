import React, { useState, useEffect } from 'react';
import { statsAPI, articlesAPI } from '../../../services/api';
import './Dashboard.css';
// Ajouter des onglets ou sections

const Dashboard = () => {
    const [kpis, setKpis] = useState(null);
    const [articles, setArticles] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [selectedTimeframe, setSelectedTimeframe] = useState('today');
    const [lowStockArticles, setLowStockArticles] = useState([]);

    useEffect(() => {
        loadDashboardData();
    }, [selectedTimeframe]);

    const loadDashboardData = async () => {
        try {
            setLoading(true);
            setError('');
            
            const [kpisData, articlesData] = await Promise.all([
                statsAPI.getKPIs(),
                articlesAPI.getArticles()
            ]);

            setKpis(kpisData);
            setArticles(articlesData);
            
            // Identifier les articles avec stock faible
            const lowStock = articlesData.filter(article => 
                article.stock_actuel <= article.seuil_securite
            );
            setLowStockArticles(lowStock);
            
        } catch (err) {
            console.error('Erreur chargement dashboard:', err);
            setError('Erreur de chargement: ' + err.message);
        } finally {
            setLoading(false);
        }
    };

    const getStockStatus = (article) => {
        if (article.stock_actuel === 0) return { status: 'out-of-stock', label: 'Rupture', color: '#e74c3c' };
        if (article.stock_actuel <= article.seuil_securite) return { status: 'low-stock', label: 'Stock faible', color: '#f39c12' };
        return { status: 'normal', label: 'Normal', color: '#27ae60' };
    };

    const formatCurrency = (amount) => {
        return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(amount);
    };

    if (loading) {
        return (
            <div className="dashboard-loading">
                <div className="loading-spinner"></div>
                <h2>Chargement du tableau de bord...</h2>
                <p>Analyse des données en cours</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="dashboard-error">
                <div className="error-icon">⚠️</div>
                <h2>Erreur de chargement</h2>
                <p>{error}</p>
                <button onClick={loadDashboardData} className="retry-btn">
                    🔄 Réessayer
                </button>
            </div>
        );
    }

    return (
        <div className="dashboard">
            {/* En-tête avec titre et filtres */}
            <div className="dashboard-header">
                <div className="header-title">
                    <h1>📊 Tableau de Bord - Gestion de Stock</h1>
                    <p>Vue d'ensemble de votre inventaire</p>
                </div>
                <div className="header-controls">
                    <select 
                        value={selectedTimeframe} 
                        onChange={(e) => setSelectedTimeframe(e.target.value)}
                        className="timeframe-select"
                    >
                        <option value="today">Aujourd'hui</option>
                        <option value="week">Cette semaine</option>
                        <option value="month">Ce mois</option>
                        <option value="year">Cette année</option>
                    </select>
                    <button onClick={loadDashboardData} className="refresh-btn">
                        🔄 Actualiser
                    </button>
                </div>
            </div>

            {/* Section des KPI */}
            {kpis && (
                <div className="kpi-section">
                    <h2 className="section-title">Indicateurs Clés de Performance</h2>
                    <div className="kpi-grid">
                        <div className="kpi-card primary">
                            <div className="kpi-icon">📦</div>
                            <div className="kpi-content">
                                <h3>Articles Total</h3>
                                <div className="kpi-value">{kpis.total_articles}</div>
                                <div className="kpi-trend">+5% vs mois dernier</div>
                            </div>
                        </div>
                        
                        <div className="kpi-card success">
                            <div className="kpi-icon">💰</div>
                            <div className="kpi-content">
                                <h3>Valeur du Stock</h3>
                                <div className="kpi-value">{formatCurrency(kpis.total_stock_valeur)}</div>
                                <div className="kpi-trend">+2.3% vs hier</div>
                            </div>
                        </div>
                        
                        <div className="kpi-card info">
                            <div className="kpi-icon">📋</div>
                            <div className="kpi-content">
                                <h3>Lots Actifs</h3>
                                <div className="kpi-value">{kpis.total_lots}</div>
                                <div className="kpi-trend">+3 nouveaux cette semaine</div>
                            </div>
                        </div>
                        
                        <div className="kpi-card warning">
                            <div className="kpi-icon">⚠️</div>
                            <div className="kpi-content">
                                <h3>Stock Faible</h3>
                                <div className="kpi-value">{lowStockArticles.length}</div>
                                <div className="kpi-trend">Attention nécessaire</div>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Alertes stock faible */}
            {lowStockArticles.length > 0 && (
                <div className="alerts-section">
                    <h2 className="section-title">🚨 Alertes Stock Faible</h2>
                    <div className="alerts-grid">
                        {lowStockArticles.slice(0, 4).map(article => {
                            const status = getStockStatus(article);
                            return (
                                <div key={article.id} className="alert-card" style={{ borderLeft: `4px solid ${status.color}` }}>
                                    <div className="alert-content">
                                        <h4>{article.nom_article}</h4>
                                        <p>Stock actuel: <strong>{article.stock_actuel}</strong> / Seuil: {article.seuil_securite}</p>
                                        <span className="alert-badge" style={{ backgroundColor: status.color }}>
                                            {status.label}
                                        </span>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* Articles récents */}
            <div className="articles-section">
                <div className="section-header">
                    <h2 className="section-title">📦 Articles en Stock ({articles.length})</h2>
                    <button className="view-all-btn">Voir tout →</button>
                </div>
                
                <div className="articles-grid">
                    {articles.slice(0, 8).map(article => {
                        const status = getStockStatus(article);
                        return (
                            <div key={article.id} className="article-card">
                                <div className="article-header">
                                    <h4>{article.nom_article}</h4>
                                    <span 
                                        className="stock-badge" 
                                        style={{ backgroundColor: status.color }}
                                    >
                                        {status.label}
                                    </span>
                                </div>
                                
                                <div className="article-details">
                                    <div className="detail-item">
                                        <span className="label">Famille:</span>
                                        <span className="value">{article.famille}</span>
                                    </div>
                                    <div className="detail-item">
                                        <span className="label">Stock actuel:</span>
                                        <span className="value">{article.stock_actuel || 0}</span>
                                    </div>
                                    <div className="detail-item">
                                        <span className="label">Seuil sécurité:</span>
                                        <span className="value">{article.seuil_securite}</span>
                                    </div>
                                </div>
                                
                                <div className="stock-bar">
                                    <div 
                                        className="stock-level" 
                                        style={{ 
                                            width: `${Math.min(100, (article.stock_actuel / article.seuil_securite) * 100)}%`,
                                            backgroundColor: status.color
                                        }}
                                    ></div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Statistiques rapides */}
            <div className="stats-section">
                <h2 className="section-title">📈 Statistiques Rapides</h2>
                <div className="stats-grid">
                    <div className="stat-item">
                        <div className="stat-value">{articles.filter(a => a.stock_actuel === 0).length}</div>
                        <div className="stat-label">En rupture de stock</div>
                    </div>
                    <div className="stat-item">
                        <div className="stat-value">{articles.filter(a => a.stock_actuel > a.seuil_securite).length}</div>
                        <div className="stat-label">Stock optimal</div>
                    </div>
                    <div className="stat-item">
                        <div className="stat-value">{Math.round(articles.reduce((acc, article) => acc + (article.stock_actuel || 0), 0) / articles.length)}</div>
                        <div className="stat-label">Stock moyen par article</div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
 import React, { useState, useEffect } from 'react';
import { LayoutDashboard, Package, ClipboardList, Building2, Download, ArrowLeftRight, Upload, AlertTriangle, Calculator, RefreshCw, TrendingUp, TrendingDown, AlertCircle, CheckCircle2, Clock, Activity } from 'lucide-react';

// Simuler les APIs
const articlesAPI = {
  getArticles: async () => [
    { id_article: 1, nom_article: "Ordinateur Dell", quantite_stock_actuel: 5, seuil_securite: 10, unite_mesure: "unité" },
    { id_article: 2, nom_article: "Clavier Logitech", quantite_stock_actuel: 0, seuil_securite: 15, unite_mesure: "unité" },
    { id_article: 3, nom_article: "Souris Sans Fil", quantite_stock_actuel: 25, seuil_securite: 20, unite_mesure: "unité" },
    { id_article: 4, nom_article: "Écran 24 pouces", quantite_stock_actuel: 3, seuil_securite: 8, unite_mesure: "unité" },
  ]
};

const lotsAPI = {
  getLots: async () => [
    { id: 1, statut_lot: "disponible" },
    { id: 2, statut_lot: "disponible" },
    { id: 3, statut_lot: "en_controle" },
    { id: 4, statut_lot: "disponible" },
  ]
};

const mouvementsEntreeAPI = {
  getMouvementsEntree: async () => [
    { id: 1, date_mouvement: new Date().toISOString() },
    { id: 2, date_mouvement: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString() },
    { id: 3, date_mouvement: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000).toISOString() },
  ]
};

const mouvementsSortieExterneAPI = {
  getMouvements: async () => [
    { id: 1, date_mouvement: new Date().toISOString() },
    { id: 2, date_mouvement: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString() },
  ]
};

const MagasinierDashboard = () => {
  const [activeSection, setActiveSection] = useState('dashboard');
  const [articles, setArticles] = useState([]);
  const [lots, setLots] = useState([]);
  const [stats, setStats] = useState({});
  const [loading, setLoading] = useState(true);

  const sections = [
    { key: 'dashboard', label: 'Tableau de Bord', icon: LayoutDashboard },
    { key: 'articles', label: 'Articles', icon: Package },
    { key: 'lots', label: 'Lots', icon: ClipboardList },
    { key: 'emplacements', label: 'Emplacements', icon: Building2 },
    { key: 'mouvements-entree', label: 'Entrées Stock', icon: Download },
    { key: 'sorties-internes', label: 'Sorties Internes', icon: ArrowLeftRight },
    { key: 'sorties-externes', label: 'Sorties Externes', icon: Upload },
    { key: 'alertes', label: 'Alertes', icon: AlertTriangle },
    { key: 'stocks-calcules', label: 'Stocks Calculés', icon: Calculator }
  ];

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      const [articlesData, lotsData, entreesData, sortiesData] = await Promise.all([
        articlesAPI.getArticles(),
        lotsAPI.getLots(),
        mouvementsEntreeAPI.getMouvementsEntree(),
        mouvementsSortieExterneAPI.getMouvements()
      ]);

      setArticles(articlesData);
      setLots(lotsData);

      const stocksFaibles = articlesData.filter(article => 
        article.quantite_stock_actuel > 0 && article.quantite_stock_actuel < article.seuil_securite
      );
      
      const stocksRupture = articlesData.filter(article => 
        article.quantite_stock_actuel <= 0
      );
      
      const lotsDisponibles = lotsData.filter(lot => lot.statut_lot === 'disponible');
      const lotsEnControle = lotsData.filter(lot => lot.statut_lot === 'en_controle');

      setStats({
        totalArticles: articlesData.length,
        totalLots: lotsData.length,
        stocksFaibles: stocksFaibles.length,
        stocksRupture: stocksRupture.length,
        lotsDisponibles: lotsDisponibles.length,
        lotsEnControle: lotsEnControle.length,
        mouvementsRecent: entreesData.length + sortiesData.length,
        entreeMois: entreesData.filter(mvt => {
          const mvtDate = new Date(mvt.date_mouvement);
          const now = new Date();
          return mvtDate.getMonth() === now.getMonth() && mvtDate.getFullYear() === now.getFullYear();
        }).length
      });

    } catch (error) {
      console.error('Erreur chargement dashboard magasinier:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-slate-50 to-slate-100">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-slate-600 font-medium">Chargement du tableau de bord...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      {/* Sidebar Menu à Gauche */}
      <aside className="w-72 bg-gradient-to-b from-slate-900 to-slate-800 text-white shadow-2xl flex flex-col">
        {/* Header Sidebar */}
        <div className="p-6 border-b border-slate-700">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold">Magasinier</h2>
              <p className="text-xs text-slate-400">Gestion des stocks</p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto py-4 px-3">
          {sections.map((section) => {
            const Icon = section.icon;
            const isActive = activeSection === section.key;
            
            return (
              <button
                key={section.key}
                onClick={() => setActiveSection(section.key)}
                className={`w-full flex items-center gap-3 px-4 py-3 mb-2 rounded-lg transition-all duration-200 ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/50'
                    : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5 flex-shrink-0" />
                <span className="font-medium text-sm">{section.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Footer Sidebar */}
        <div className="p-4 border-t border-slate-700">
          <button
            onClick={loadDashboardData}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-slate-700 hover:bg-slate-600 rounded-lg transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="text-sm font-medium">Actualiser</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto">
        {/* Top Header */}
        <header className="bg-white border-b border-slate-200 px-8 py-6 sticky top-0 z-10 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-slate-800">
                {sections.find(s => s.key === activeSection)?.label}
              </h1>
              <p className="text-slate-500 text-sm mt-1">
                {activeSection === 'dashboard' && 'Vue d\'ensemble de votre activité'}
                {activeSection === 'articles' && 'Gestion complète des articles en stock'}
                {activeSection === 'lots' && 'Suivi et contrôle des lots'}
                {activeSection === 'emplacements' && 'Organisation des zones de stockage'}
                {activeSection === 'mouvements-entree' && 'Réception et entrée de marchandises'}
                {activeSection === 'sorties-internes' && 'Transferts entre départements'}
                {activeSection === 'sorties-externes' && 'Expéditions et livraisons'}
                {activeSection === 'alertes' && 'Notifications et points d\'attention'}
                {activeSection === 'stocks-calcules' && 'Analyse des niveaux de stock'}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {(stats.stocksRupture > 0 || stats.stocksFaibles > 0) && (
                <div className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-700 rounded-lg border border-red-200">
                  <AlertCircle className="w-5 h-5" />
                  <span className="font-semibold text-sm">
                    {stats.stocksRupture + stats.stocksFaibles} alerte(s)
                  </span>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Content Sections */}
        <div className="p-8">
          {activeSection === 'dashboard' && (
            <DashboardHome stats={stats} articles={articles} setActiveSection={setActiveSection} />
          )}
          
          {activeSection === 'articles' && (
            <ArticlesSection stats={stats} articles={articles} />
          )}
          
          {activeSection === 'lots' && (
            <LotsSection stats={stats} lots={lots} />
          )}
          
          {activeSection === 'emplacements' && (
            <EmplacementsSection />
          )}
          
          {activeSection === 'mouvements-entree' && (
            <MouvementsEntreeSection stats={stats} />
          )}
          
          {activeSection === 'sorties-internes' && (
            <SortiesInternesSection />
          )}
          
          {activeSection === 'sorties-externes' && (
            <SortiesExternesSection />
          )}
          
          {activeSection === 'alertes' && (
            <AlertesSection stats={stats} articles={articles} />
          )}
          
          {activeSection === 'stocks-calcules' && (
            <StocksCalculesSection stats={stats} articles={articles} />
          )}
        </div>
      </main>
    </div>
  );
};

// Dashboard Home Component - CORRIGÉ
const DashboardHome = ({ stats, articles, setActiveSection }) => {
  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveSection('articles')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Package className="w-6 h-6 text-blue-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">Total Articles</h3>
          <p className="text-3xl font-bold text-slate-800 mb-3">{stats.totalArticles}</p>
          <div className="flex gap-2">
            {stats.stocksRupture > 0 && (
              <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full font-medium">
                {stats.stocksRupture} rupture
              </span>
            )}
            {stats.stocksFaibles > 0 && (
              <span className="text-xs px-2 py-1 bg-orange-100 text-orange-700 rounded-full font-medium">
                {stats.stocksFaibles} faible
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveSection('lots')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <ClipboardList className="w-6 h-6 text-purple-600" />
            </div>
            <CheckCircle2 className="w-5 h-5 text-green-500" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">Lots Gérés</h3>
          <p className="text-3xl font-bold text-slate-800 mb-3">{stats.totalLots}</p>
          <div className="flex gap-2">
            <span className="text-xs px-2 py-1 bg-green-100 text-green-700 rounded-full font-medium">
              {stats.lotsDisponibles} disponibles
            </span>
            {stats.lotsEnControle > 0 && (
              <span className="text-xs px-2 py-1 bg-yellow-100 text-yellow-700 rounded-full font-medium">
                {stats.lotsEnControle} contrôle
              </span>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveSection('mouvements-entree')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <Activity className="w-6 h-6 text-green-600" />
            </div>
            <TrendingUp className="w-5 h-5 text-green-500" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">Mouvements</h3>
          <p className="text-3xl font-bold text-slate-800 mb-3">{stats.mouvementsRecent}</p>
          <p className="text-sm text-slate-500">Activité récente</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow cursor-pointer" onClick={() => setActiveSection('alertes')}>
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-red-600" />
            </div>
            <AlertCircle className="w-5 h-5 text-red-500" />
          </div>
          <h3 className="text-slate-600 text-sm font-medium mb-1">Alertes Actives</h3>
          <p className="text-3xl font-bold text-slate-800 mb-3">{stats.stocksRupture + stats.stocksFaibles}</p>
          <div className="flex gap-2">
            <span className="text-xs px-2 py-1 bg-red-100 text-red-700 rounded-full font-medium">
              {stats.stocksRupture} rupture
            </span>
            <span className="text-xs px-2 py-1 bg-orange-100 text-orange-700 rounded-full font-medium">
              {stats.stocksFaibles} faible
            </span>
          </div>
        </div>
      </div>

      {/* Alertes Urgentes */}
      {(stats.stocksRupture > 0 || stats.stocksFaibles > 0) && (
        <div className="bg-white rounded-xl p-6 shadow-sm border border-red-200">
          <h3 className="text-lg font-semibold text-red-700 mb-4 flex items-center gap-2">
            <AlertCircle className="w-5 h-5" />
            Attention Requise
          </h3>
          <div className="space-y-3">
            {stats.stocksRupture > 0 && (
              <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg border border-red-200">
                <div className="w-8 h-8 bg-red-100 rounded-full flex items-center justify-center">
                  <AlertCircle className="w-4 h-4 text-red-600" />
                </div>
                <div>
                  <p className="font-medium text-red-700">{stats.stocksRupture} article(s) en rupture de stock</p>
                  <p className="text-sm text-red-600">Nécessite une commande urgente</p>
                </div>
              </div>
            )}
            {stats.stocksFaibles > 0 && (
              <div className="flex items-center gap-3 p-3 bg-orange-50 rounded-lg border border-orange-200">
                <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                  <AlertTriangle className="w-4 h-4 text-orange-600" />
                </div>
                <div>
                  <p className="font-medium text-orange-700">{stats.stocksFaibles} article(s) avec stock faible</p>
                  <p className="text-sm text-orange-600">Sous le seuil de sécurité</p>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Actions Rapides */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
        <h3 className="text-lg font-semibold text-slate-800 mb-4">Actions Rapides</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <button 
            onClick={() => setActiveSection('articles')}
            className="flex flex-col items-center gap-3 p-4 bg-blue-50 hover:bg-blue-100 rounded-lg border border-blue-200 transition-colors"
          >
            <Package className="w-6 h-6 text-blue-600" />
            <span className="font-medium text-blue-700 text-sm">Vérifier Stocks</span>
          </button>
          <button 
            onClick={() => setActiveSection('mouvements-entree')}
            className="flex flex-col items-center gap-3 p-4 bg-green-50 hover:bg-green-100 rounded-lg border border-green-200 transition-colors"
          >
            <Download className="w-6 h-6 text-green-600" />
            <span className="font-medium text-green-700 text-sm">Entrée Stock</span>
          </button>
          <button 
            onClick={() => setActiveSection('sorties-externes')}
            className="flex flex-col items-center gap-3 p-4 bg-purple-50 hover:bg-purple-100 rounded-lg border border-purple-200 transition-colors"
          >
            <Upload className="w-6 h-6 text-purple-600" />
            <span className="font-medium text-purple-700 text-sm">Sortie Externe</span>
          </button>
          <button 
            onClick={() => setActiveSection('alertes')}
            className="flex flex-col items-center gap-3 p-4 bg-red-50 hover:bg-red-100 rounded-lg border border-red-200 transition-colors"
          >
            <AlertTriangle className="w-6 h-6 text-red-600" />
            <span className="font-medium text-red-700 text-sm">Voir Alertes</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// Autres composants de section (simplifiés pour l'exemple)
const ArticlesSection = ({ stats, articles }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Gestion des Articles</h2>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {articles.map(article => (
        <div key={article.id_article} className="border border-slate-200 rounded-lg p-4">
          <h3 className="font-semibold text-slate-800">{article.nom_article}</h3>
          <p className="text-sm text-slate-600">Stock: {article.quantite_stock_actuel} {article.unite_mesure}</p>
          <p className="text-sm text-slate-600">Seuil: {article.seuil_securite} {article.unite_mesure}</p>
        </div>
      ))}
    </div>
  </div>
);

const LotsSection = ({ stats, lots }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Gestion des Lots</h2>
    <p>Section Lots - {lots.length} lots au total</p>
  </div>
);

const EmplacementsSection = () => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Gestion des Emplacements</h2>
    <p>Section Emplacements</p>
  </div>
);

const MouvementsEntreeSection = ({ stats }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Entrées de Stock</h2>
    <p>{stats.entreeMois} entrées ce mois</p>
  </div>
);

const SortiesInternesSection = () => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Sorties Internes</h2>
    <p>Section Sorties Internes</p>
  </div>
);

const SortiesExternesSection = () => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Sorties Externes</h2>
    <p>Section Sorties Externes</p>
  </div>
);

const AlertesSection = ({ stats, articles }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Alertes et Notifications</h2>
    <p>{stats.stocksRupture + stats.stocksFaibles} alertes actives</p>
  </div>
);

const StocksCalculesSection = ({ stats, articles }) => (
  <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
    <h2 className="text-xl font-bold text-slate-800 mb-6">Stocks Calculés</h2>
    <p>Section Stocks Calculés</p>
  </div>
);

export default MagasinierDashboard;
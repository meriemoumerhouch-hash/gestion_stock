from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .api_views import *
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView
from .api_views import export_alertes_excel
from .views import (
    stocks_calcules_list, 
    export_stocks_calcules_excel,
    appliquer_classement_abc,      
    analyse_abc_detaille,          
    comparaison_valorisation,
    test_valorisation_api  # ✅ AJOUTE CET IMPORT
)

router = DefaultRouter()
router.register(r'articles', ArticleViewSet)
router.register(r'lots', LotViewSet)
router.register(r'emplacements', EmplacementViewSet)
router.register(r'mouvements-entree', MouvementEntreeViewSet)
router.register(r'mouvements-sortie', MouvementSortieViewSet, basename='mouvement-sortie')
router.register(r'mouvements-sortie-externe', MouvementSortieExterneViewSet, basename='mouvement-sortie-externe')
router.register(r'inventaires', InventaireViewSet)
router.register(r'comptages', ComptageViewSet)
router.register(r'depreciations', DepreciationViewSet)
router.register(r'abc-historique', HistoriqueClassificationABCViewSet, basename='historique-abc')
router.register(r'historique-actions', HistoriqueActionViewSet, basename='historique-actions')
router.register(r'alertes-automatiques', AlerteAutomatiqueViewSet, basename='alertes-automatiques')

urlpatterns = [
    # ✅ NOUVELLES ROUTES POUR LES ACTIONS ARTICLE
    path('appliquer-classement-abc/', appliquer_classement_abc, name='appliquer_classement_abc'),
    path('analyse-abc-detaille/', analyse_abc_detaille, name='analyse_abc_detaille'),
    path('comparaison-valorisation/', comparaison_valorisation, name='comparaison_valorisation'),
    path('test-valorisation/', test_valorisation_api, name='test_valorisation_api'),  # ✅ AJOUTE CETTE LIGNE
    
    # ✅ ROUTES STOCKS CALCULÉS
    path('stocks-calcules/', stocks_calcules_list, name='stocks-calcules'),
    path('stocks-calcules/export-excel/', export_stocks_calcules_excel, name='export-stocks-excel'),
    
    # ✅ ROUTES D'EXPORT
    path('alertes-automatiques/export-excel/', export_alertes_excel, name='export-alertes-excel'),
    
    # Router DOIT être en PREMIER pour les API standards
    path('', include(router.urls)),
    
    # Authentification
    path('auth/login/', login, name='api_login'),
    path('auth/logout/', logout, name='api_logout'),
    path('auth/me/', me, name='api_me'),
    
    # KPIs et Analyses (celles-ci sont différentes des nouvelles routes)
    path('kpi-dashboard/', kpi_dashboard, name='kpi_dashboard'),
    path('analyse-abc/', analyse_abc, name='analyse_abc'),  # ⚠️ Celle-ci est différente de analyse-abc-detaille/
    path('affecter-zone-abc/', affecter_zone_abc, name='affecter_zone_abc'),
    path('generer-alertes/', generer_alertes, name='generer_alertes'),
    path('valorisation-fifo/', valorisation_fifo, name='valorisation_fifo'),
    path('simuler-sortie-fifo/', simuler_sortie_fifo, name='simuler_sortie_fifo'),
    
    # JWT Tokens
    path('token/', TokenObtainPairView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
]
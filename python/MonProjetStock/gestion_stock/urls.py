from django.urls import path, include
from rest_framework import routers
from . import views

app_name = 'gestion_stock'

urlpatterns = [
    # Admin custom
    path('admin/gestion_stock/emplacement/get_capacite_auto/', views.get_capacite_auto, name='get_capacite_auto'),
    
    # Exports
    path('historique/export/pdf/', views.export_historique_pdf, name='export_historique_pdf'),
     path('api/alertes-automatiques/export-excel/', views.export_alertes_excel, name='export_alertes_excel'),
    # Dashboard
    path('dashboard/responsable/', views.dashboard_responsable, name='dashboard_responsable'),
    
]
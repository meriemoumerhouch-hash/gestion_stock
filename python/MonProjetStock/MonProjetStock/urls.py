from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from gestion_stock import views  # ⭐ IMPORT AJOUTÉ

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/', include('gestion_stock.api_urls')),  # Pour vos APIs REST
    path('export-historique/', views.export_historique, name='export_historique'),  # ⭐ DÉPLACÉ ICI
    path('', include('gestion_stock.urls')),          # Pour vos vues principales
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
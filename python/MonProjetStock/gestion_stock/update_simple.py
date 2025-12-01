import os
import sys
import django

# Ajouter le chemin du projet
project_path = os.path.dirname(os.path.abspath(__file__))
sys.path.append(project_path)

# Configurer Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'MonProjetStock.settings')
django.setup()

from gestion_stock.models import HistoriqueAction

print("🔄 Mise à jour des détails simplifiés...")

for action in HistoriqueAction.objects.all():
    old_details = action.details_simplifies
    action.details_simplifies = action.generer_details_simplifies()
    
    # Sauvegarder seulement si changé
    if old_details != action.details_simplifies:
        action.save()
        print(f"✅ {action.date_action} - {action.details_simplifies}")

print("🎉 Tous les détails simplifiés sont générés!")
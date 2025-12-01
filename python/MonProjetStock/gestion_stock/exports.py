import csv
from django.http import HttpResponse
from django.utils import timezone
from .models import HistoriqueAction

def exporter_historique_csv(date_debut, date_fin, filtre_type=None, filtre_table=None):
    """Export CSV simple de l'historique"""
    queryset = HistoriqueAction.objects.filter(
        date_action__range=[date_debut, date_fin]
    )
    
    if filtre_type:
        queryset = queryset.filter(type_action=filtre_type)
    if filtre_table:
        queryset = queryset.filter(table_affectee=filtre_table)
        
    response = HttpResponse(content_type='text/csv')
    response['Content-Disposition'] = f'attachment; filename="historique_{date_debut}_{date_fin}.csv"'
    
    writer = csv.writer(response)
    writer.writerow(['Date', 'Utilisateur', 'Type', 'Table', 'Entité', 'Détails'])
    
    for action in queryset:
        writer.writerow([
            action.date_action.strftime('%Y-%m-%d %H:%M'),
            action.get_utilisateur_nom(),
            action.get_type_action_display(),
            action.table_affectee,
            action.get_entite_nom(),
            action.get_details_courts()
        ])
    
    return response
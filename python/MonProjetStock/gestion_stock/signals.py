from django.db.models.signals import post_save, post_delete
from django.dispatch import receiver
import json
import datetime
from django.db import models

from .models import (
    HistoriqueAction, Utilisateur, Article, Lot, Emplacement, 
    Mouvement_Entree, Mouvement_Sortie, Mouvement_Sortie_externe, 
    Comptage, Depreciation, 
    Historique_Classification_ABC, Inventaire
)
from .threadlocals import get_current_user

# Modèles à auditer automatiquement (SUPPRIMÉ les 4 tables obsolètes)
AUDITABLE_MODELS = [
    Article, Lot, Emplacement, 
    Mouvement_Entree, Mouvement_Sortie, Mouvement_Sortie_externe, 
    Comptage, Depreciation, 
    Historique_Classification_ABC, Inventaire
]

@receiver(post_save, sender=Utilisateur)
def log_user_save(sender, instance, created, **kwargs):
    """Log la création ou la modification d'un Utilisateur."""
    action_type = 'CREATE' if created else 'UPDATE'
    
    # RÉCUPÉRER L'UTILISATEUR CONNECTÉ
    current_user = get_current_user()
    if current_user and current_user.is_authenticated:
        utilisateur = f"{current_user.username} ({current_user.role})"
    else:
        utilisateur = f"{instance.username} ({instance.role})"
    
    HistoriqueAction.objects.create(
        utilisateur=utilisateur,
        type_action=action_type,
        table_affectee=sender.__name__,
        id_entite_affectee=instance.pk,
        details_modifications={
            "username": instance.username,
            "role": instance.role,
            "email": instance.email
        }
    )

def get_instance_data(instance):
    """Récupère TOUTES les données de l'instance"""
    data = {}
    for field in instance._meta.fields:
        value = getattr(instance, field.name)
        
        # Gestion des champs ForeignKey
        if isinstance(field, models.ForeignKey) and value is not None:
            value = value.pk
            
        # Gestion des types non sérialisables
        if hasattr(value, 'isoformat'):
            value = value.isoformat()
            
        data[field.name] = value
        
    return data

def log_model_save(sender, instance, created, **kwargs):
    """Log la création ou la modification d'un modèle auditable"""
    action_type = 'CREATE' if created else 'UPDATE'
    
    # RÉCUPÉRER L'UTILISATEUR CONNECTÉ
    current_user = get_current_user()
    if current_user and current_user.is_authenticated:
        utilisateur = f"{current_user.username} ({current_user.role})"
    else:
        utilisateur = "Système"
    
    # Obtient l'état complet de l'objet
    data = get_instance_data(instance)

    HistoriqueAction.objects.create(
        utilisateur=utilisateur, 
        type_action=action_type,
        table_affectee=sender.__name__,
        id_entite_affectee=instance.pk,
        details_modifications=json.dumps(data, indent=2, ensure_ascii=False)
    )

def log_model_delete(sender, instance, **kwargs):
    """Log la suppression d'un modèle auditable"""
    
    # RÉCUPÉRER L'UTILISATEUR CONNECTÉ
    current_user = get_current_user()
    if current_user and current_user.is_authenticated:
        utilisateur = f"{current_user.username} ({current_user.role})"
    else:
        utilisateur = "Système"
    
    data = get_instance_data(instance)

    HistoriqueAction.objects.create(
        utilisateur=utilisateur,
        type_action='DELETE',
        table_affectee=sender.__name__,
        id_entite_affectee=instance.pk,
        details_modifications=json.dumps(data, indent=2, ensure_ascii=False)
    )

# Connexion des signaux à tous les modèles audités (SAUF Utilisateur)
for model in AUDITABLE_MODELS:
    post_save.connect(log_model_save, sender=model)
    post_delete.connect(log_model_delete, sender=model)
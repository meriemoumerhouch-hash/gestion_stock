# audit_mixin.py - MÊME NOM MAIS CORRIGÉ
import json  # ⬅️ IMPORT AJOUTÉ
from django.contrib.auth import get_user_model
from .models import HistoriqueAction

class AuditMixin:
    """Mixin pour tracer automatiquement les créations, modifications et suppressions"""
    
    def save(self, *args, **kwargs):
        # Déterminer si c'est une création ou modification
        is_new = self._state.adding
        
        # Appeler save() normalement
        super().save(*args, **kwargs)
        
        # Enregistrer dans l'historique
        try:
            action_type = 'CRÉATION' if is_new else 'MODIFICATION'
            User = get_user_model()
            user = User.objects.filter(is_superuser=True).first()
            
            # Détails simples et propres
            details = f"{action_type} {self.__class__.__name__}"
            
            # Ajouter des informations spécifiques selon le modèle
            if hasattr(self, 'nom_article'):
                details += f" - {self.nom_article}"
            elif hasattr(self, 'numero_lot'):
                details += f" - {self.numero_lot}"
            elif hasattr(self, 'nom_fournisseur'):
                details += f" - {self.nom_fournisseur}"
            elif hasattr(self, 'username'):
                details += f" - {self.username}"
            elif hasattr(self, 'nom'):
                details += f" - {self.nom}"
            
            # Créer l'entrée d'historique
            HistoriqueAction.objects.create(
                utilisateur=user,
                type_action=action_type,
                details=details,
                objet_id=self.pk,
                modele_concerne=self.__class__.__name__
            )
            
        except Exception as e:
            print(f"⚠️ Erreur audit pour {self.__class__.__name__} #{self.pk}: {str(e)}")
    
    def delete(self, *args, **kwargs):
        try:
            User = get_user_model()
            user = User.objects.filter(is_superuser=True).first()
            
            # Préparer les détails de suppression
            details = f"SUPPRESSION {self.__class__.__name__} #{self.pk}"
            if hasattr(self, 'nom_article'):
                details += f" - {self.nom_article}"
            elif hasattr(self, 'numero_lot'):
                details += f" - {self.numero_lot}"
            elif hasattr(self, 'nom_fournisseur'):
                details += f" - {self.nom_fournisseur}"
            
            HistoriqueAction.objects.create(
                utilisateur=user,
                type_action='SUPPRESSION',
                details=details,
                objet_id=self.pk,
                modele_concerne=self.__class__.__name__
            )
        except Exception as e:
            print(f"⚠️ Erreur audit suppression: {str(e)}")
        
        super().delete(*args, **kwargs)
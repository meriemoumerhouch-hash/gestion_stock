from rest_framework import serializers
from .models import *
from django.utils import timezone

class UtilisateurSerializer(serializers.ModelSerializer):
    class Meta:
        model = Utilisateur
        fields = '__all__'

class ArticleSerializer(serializers.ModelSerializer):
    quantite_stock_actuel = serializers.ReadOnlyField()
    valeur_stock_actuel = serializers.ReadOnlyField()
    
    class Meta:
        model = Article
        fields = '__all__'

class LotSerializer(serializers.ModelSerializer):
    article_nom = serializers.CharField(source='id_article.nom_article', read_only=True)
    article_famille = serializers.CharField(source='id_article.famille', read_only=True)  # ← AJOUT

    capacite_correspondante = serializers.ReadOnlyField()
    
    class Meta:
        model = Lot
        fields = '__all__'
class EmplacementSerializer(serializers.ModelSerializer):
    pourcentage_occupation = serializers.ReadOnlyField()
    article_nom = serializers.SerializerMethodField()
    article_classe_abc = serializers.SerializerMethodField()
    capacite_auto = serializers.SerializerMethodField()
    
    class Meta:
        model = Emplacement
        fields = [
            'id_emplacement',
            'zone_physique', 
            'rack',
            'etagere',
            'id_article',
            'article_nom',
            'article_classe_abc',
            'capacite_max',
            'capacite_actuelle',
            'capacite_auto',
            'pourcentage_occupation'
        ]
    
    def get_article_nom(self, obj):
        return obj.id_article.nom_article if obj.id_article else "Non affecté"
    
    def get_article_classe_abc(self, obj):
        return obj.id_article.classe_abc if obj.id_article else "-"
    
    def get_capacite_auto(self, obj):
        return obj.get_capacite_auto_selon_lot()



class MouvementEntreeSerializer(serializers.ModelSerializer):
    article_nom = serializers.CharField(source='id_article.nom_article', read_only=True)
    article_famille = serializers.CharField(source='id_article.famille', read_only=True)
    lot_info = serializers.SerializerMethodField()
    
    class Meta:
        model = Mouvement_Entree
        fields = [
            'id_entree',
            'id_article',
            'article_nom',
            'article_famille', 
            'id_lot',
            'lot_info',
            'date_entree',
            'type_entree',
            'documents_reglementaires'
        ]
    
    def get_lot_info(self, obj):
        if obj.id_lot:
            return f"Lot #{obj.id_lot.id_lot} - {obj.id_lot.quantite_restante} restants"
        return 'Lot non spécifié'
    
    def validate(self, data):
        """Validation personnalisée"""
        # Vérifier que la date d'entrée n'est pas dans le futur
        if data['date_entree'] > timezone.now().date():
            raise serializers.ValidationError({
                'date_entree': 'La date d\'entrée ne peut pas être dans le futur'
            })
        
        # Vérifier que le lot appartient à l'article
        if data['id_lot'].id_article != data['id_article']:
            raise serializers.ValidationError({
                'id_lot': 'Le lot sélectionné n\'appartient pas à l\'article choisi'
            })
        
        return data
class MouvementSortieSerializer(serializers.ModelSerializer):
    article_nom = serializers.CharField(source='id_article.nom_article', read_only=True)
    lot_info = serializers.CharField(source='id_lot.id_lot', read_only=True)  # 🔥 UTILISE L'ID DU LOT
    
    class Meta:
        model = Mouvement_Sortie
        fields = [
            'id_sortie',
            'id_article', 
            'article_nom',
            'id_lot',
            'lot_info', 
            'quantite_sortie',
            'date_sortie', 
            'type_sortie',
            'valeur_sortie'
        ]
class MouvementSortieExterneSerializer(serializers.ModelSerializer):
    article_nom = serializers.SerializerMethodField()
    article_famille = serializers.SerializerMethodField()
    lot_info = serializers.SerializerMethodField()
    
    # ✅ AJOUT : Définir explicitement le champ valeur_sortie
    valeur_sortie = serializers.DecimalField(
        max_digits=12, 
        decimal_places=2, 
        read_only=True  # ✅ Calculé automatiquement, pas modifiable
    )
    
    type_sortie = serializers.ChoiceField(
        choices=[
            ('vente', 'vente'),
            ('transfert', 'transfert'),
            ('consommation', 'consommation'),
        ]
    )
    
    class Meta:
        model = Mouvement_Sortie_externe
        fields = [
            'id_sortie_externe',
            'id_article',
            'id_lot', 
            'date_sortie',
            'quantite_sortie',
            'valeur_sortie',      # ✅ INCLUS
            'type_sortie',
            'documents_reglementaires',
            'article_nom',
            'article_famille',
            'lot_info',
        ]
    
    def get_article_nom(self, obj):
        try:
            return obj.id_article.nom_article if obj.id_article else 'Article inconnu'
        except:
            return 'Article inconnu'
    
    def get_article_famille(self, obj):
        try:
            return obj.id_article.famille if obj.id_article else 'N/A'
        except:
            return 'N/A'
    
    def get_lot_info(self, obj):
        try:
            if obj.id_lot:
                return f"Lot #{obj.id_lot.id_lot}" if hasattr(obj.id_lot, 'id_lot') else str(obj.id_lot)
            return 'Lot non spécifié'
        except:
            return 'Lot non spécifié'
class InventaireSerializer(serializers.ModelSerializer):
    responsable_username = serializers.CharField(source='id_responsable.username', read_only=True)
    articles_a_inventorier = serializers.SerializerMethodField()
    
    class Meta:
        model = Inventaire
        fields = [
            'id_inventaire', 'date_inventaire', 'type_inventaire', 
            'statut_inventaire', 'id_responsable', 'responsable_username',
            'documents_reglementaires', 'articles_a_inventorier'
        ]
    
    def get_articles_a_inventorier(self, obj):
        """Retourne les articles sélectionnés pour l'inventaire"""
        articles = obj.articles_a_inventorier.all()
        return [
            {
                'id_article': article.id_article,
                'nom_article': article.nom_article,
                'famille': article.famille
            }
            for article in articles
        ]
    
    # ✅ AJOUTER CETTE MÉTHODE POUR GÉRER LA CRÉATION/MODIFICATION
    def create(self, validated_data):
        # Extraire les articles de la requête
        articles_data = self.context['request'].data.get('articles_a_inventorier', [])
        
        # Créer l'inventaire
        inventaire = Inventaire.objects.create(**validated_data)
        
        # Ajouter les articles
        if articles_data:
            articles = Article.objects.filter(id_article__in=articles_data)
            inventaire.articles_a_inventorier.set(articles)
        
        return inventaire
    
    def update(self, instance, validated_data):
        # Extraire les articles de la requête
        articles_data = self.context['request'].data.get('articles_a_inventorier', [])
        
        # Mettre à jour les champs de base
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()
        
        # Mettre à jour les articles
        if articles_data:
            articles = Article.objects.filter(id_article__in=articles_data)
            instance.articles_a_inventorier.set(articles)
        else:
            instance.articles_a_inventorier.clear()
        
        return instance

class ComptageSerializer(serializers.ModelSerializer):
    article_nom = serializers.CharField(source='id_article.nom_article', read_only=True)
    lot_info = serializers.CharField(source='id_lot.__str__', read_only=True)
    emplacement_info = serializers.CharField(source='id_emplacement.__str__', read_only=True)
    
    class Meta:
        model = Comptage
        fields = '__all__'



class DepreciationSerializer(serializers.ModelSerializer):
    article_nom = serializers.CharField(source='id_article.nom_article', read_only=True)
    lot_info = serializers.CharField(source='id_lot.__str__', read_only=True)
    
    class Meta:
        model = Depreciation
        fields = '__all__'


class AlerteAutomatiqueSerializer(serializers.ModelSerializer):
    jours_restants = serializers.SerializerMethodField()
    type_alerte_stock = serializers.SerializerMethodField()
    priorite_alerte = serializers.SerializerMethodField()
    icone_priorite = serializers.SerializerMethodField()
    criticite_alerte = serializers.SerializerMethodField()
    details_alerte = serializers.SerializerMethodField()
    
    class Meta:
        model = Article
        fields = [
            'id_article',
            'nom_article',
            'description',
            'famille',
            'quantite_stock_actuel',
            'seuil_securite',
            'date_peremption',
            'jours_restants',
            'type_alerte_stock',
            'priorite_alerte',
            'icone_priorite',
            'criticite_alerte',
            'details_alerte'
        ]
    
    def get_jours_restants(self, obj):
        # Implémentez la logique ou retournez une valeur par défaut
        if obj.date_peremption:
            from datetime import date
            today = date.today()
            delta = (obj.date_peremption - today).days
            if delta < 0:
                return f"❌ Périmé depuis {abs(delta)} jours"
            elif delta == 0:
                return "⚠️ Expire aujourd'hui"
            elif delta <= 20:
                return f"🔴 {delta} jours"
            elif delta <= 60:
                return f"🟠 {delta} jours"
            else:
                return f"🟡 {delta} jours"
        return "N/A"
    
    def get_type_alerte_stock(self, obj):
        quantite = obj.quantite_stock_actuel()
        if quantite <= 0:
            return "🔴 RUPTURE TOTALE"
        elif quantite < obj.seuil_securite:
            return "🔴 CRITIQUE URGENTE"
        else:
            return "🟢 STOCK SUFFISANT"
    
    def get_priorite_alerte(self, obj):
        quantite = obj.quantite_stock_actuel()
        if quantite < obj.seuil_securite:
            return 1
        return 4
    
    def get_icone_priorite(self, obj):
        priorite = self.get_priorite_alerte(obj)
        if priorite == 1:
            return "🔴"
        else:
            return "✅"
    
    def get_criticite_alerte(self, obj):
        priorite = self.get_priorite_alerte(obj)
        if priorite == 1:
            return "🔴 CRITIQUE URGENTE"
        else:
            return "✅ NORMALE"
    
    def get_details_alerte(self, obj):
        details = []
        quantite = obj.quantite_stock_actuel()
        
        if quantite <= 0:
            details.append("🔴 Rupture totale de stock")
        elif quantite < obj.seuil_securite:
            details.append("🔴 Stock inférieur au seuil de sécurité")
        else:
            details.append("🟢 Stock suffisant")
        
        jours = self.get_jours_restants(obj)
        if "🔴" in jours:
            details.append(f"🔴 {jours}")
        elif "🟠" in jours:
            details.append(f"🟠 {jours}")
        else:
            details.append(f"🟡 {jours}")
        
        return " | ".join(details)
    
class HistoriqueClassificationABCSerializer(serializers.ModelSerializer):
    article_nom = serializers.CharField(source='id_article.nom_article', read_only=True)
    
    class Meta:
        model = Historique_Classification_ABC
        fields = '__all__'

class HistoriqueActionSerializer(serializers.ModelSerializer):
    
    class Meta:
        model = HistoriqueAction
        fields = '__all__'
        read_only_fields = ('id_action', 'date_action', 'utilisateur', 'type_action', 'details')
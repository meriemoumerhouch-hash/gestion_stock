from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import *
from django.core.exceptions import ValidationError
from django.contrib import admin
from django.http import HttpResponse
import pandas as pd
from .models import HistoriqueAction
from django.utils import timezone
from django.db.models import Sum, Q, F
from datetime import datetime, date
from django.contrib import messages
from datetime import timedelta
from django.utils.translation import gettext_lazy as _

@admin.register(Utilisateur)
class UtilisateurAdmin(UserAdmin):
    list_display = ('username', 'email', 'first_name', 'last_name', 'role', 'is_staff')
    list_filter = ('role', 'is_staff', 'is_superuser')
    search_fields = ('username', 'first_name', 'last_name', 'email')
    ordering = ('username',)
    list_editable = ('role', 'is_staff')
    
    fieldsets = UserAdmin.fieldsets + (
        ('Informations supplémentaires', {'fields': ('role', 'telephone')}),
    )
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('Informations supplémentaires', {
            'fields': ('role', 'telephone'),
        }),
    )

@admin.register(Article)
class ArticleAdmin(admin.ModelAdmin):
    list_display = ('id_article', 'nom_article', 'methode_valorisation', 'classe_abc', 'get_consommation_quantite', 'get_consommation_valeur', 'get_zone_affectee', 'famille', 'prix_unitaire', 'statut','date_peremption')
    list_filter = ('famille', 'statut', 'classe_abc', 'methode_valorisation')
    list_editable = ('nom_article', 'methode_valorisation', 'famille', 'prix_unitaire', 'statut','date_peremption')
    search_fields = ('nom_article', 'description')
    readonly_fields = ('quantite_stock_actuel', 'valeur_stock_actuel', 'get_consommation_quantite', 'get_consommation_valeur', 'get_zone_affectee')
    actions = ['analyser_abc', 'voir_rapport_abc', 'tester_valorisation']
    
    fieldsets = (
        ('Informations de base', {
            'fields': ('nom_article', 'description', 'famille', 'sous_famille', 'categorie', 'unite_mesure', 'prix_unitaire', 'methode_valorisation')
        }),
        ('Stock', {
            'fields': ('date_peremption', 'statut', 'seuil_securite')
        }),
        ('Analyse ABC', {
            'fields': ('classe_abc', 'get_consommation_quantite', 'get_consommation_valeur', 'get_zone_affectee')
        }),
    )

    def get_consommation_quantite(self, obj):
        return f"{obj.get_consommation_annuelle_quantite()} pièces"
    get_consommation_quantite.short_description = 'Consommation (qté)'

    def get_consommation_valeur(self, obj):
        return f"{obj.get_consommation_annuelle_valeur():.2f} €"
    get_consommation_valeur.short_description = 'Consommation (valeur)'

    def get_zone_affectee(self, obj):
        emplacement = Emplacement.objects.filter(id_article=obj).first()
        if emplacement:
            return f"{emplacement.zone_physique} (R{emplacement.rack} E{emplacement.etagere})"
        return "Non affecté"
    get_zone_affectee.short_description = 'Zone affectée'

    def analyser_abc(self, request, queryset):
        """Analyse ABC uniquement - sans affectation aux emplacements"""
        print("🎯 DÉBUT ANALYSE ABC")
        
        # 1. Analyser la consommation des articles SÉLECTIONNÉS (INCLURE TOUS LES ARTICLES)
        articles_avec_conso = []
        for article in queryset:
            conso = article.get_consommation_annuelle_quantite()
            # INCLURE TOUS LES ARTICLES, MÊME CEUX AVEC CONSOMMATION = 0
            articles_avec_conso.append((article, conso))
            print(f"📊 {article.nom_article}: {conso} pièces")
        
        if not articles_avec_conso:
            self.message_user(request, "❌ Aucun article sélectionné")
            return
        
        # 2. Réinitialiser à C seulement les articles sélectionnés
        queryset.update(classe_abc='C')
        
        # 3. Appliquer ABC selon le nombre d'articles
        if len(articles_avec_conso) == 1:
            # 1 article → A
            article_A, conso_A = articles_avec_conso[0]
            article_A.classe_abc = 'A'
            article_A.save()
            Historique_Classification_ABC.objects.create(
                id_article=article_A,
                ancienne_classe='C',
                nouvelle_classe='A',
                date_changement=datetime.now().date()
            )
            message = f"✅ 1 article classé: {article_A.nom_article} → A"
            
        elif len(articles_avec_conso) == 2:
            # 2 articles → A et B
            articles_avec_conso.sort(key=lambda x: x[1], reverse=True)
            
            article_A, conso_A = articles_avec_conso[0]
            article_A.classe_abc = 'A'
            article_A.save()
            Historique_Classification_ABC.objects.create(
                id_article=article_A,
                ancienne_classe='C',
                nouvelle_classe='A',
                date_changement=datetime.now().date()
            )
            
            article_B, conso_B = articles_avec_conso[1]
            article_B.classe_abc = 'B'
            article_B.save()
            Historique_Classification_ABC.objects.create(
                id_article=article_B,
                ancienne_classe='C',
                nouvelle_classe='B',
                date_changement=datetime.now().date()
            )
            message = f"✅ 2 articles classés: {article_A.nom_article} → A, {article_B.nom_article} → B"
            
        elif len(articles_avec_conso) >= 3:
            # 3+ articles → logique ABC standard CORRIGÉE
            # Calculer le total seulement sur les articles avec consommation > 0
            total_consommation = sum(item[1] for item in articles_avec_conso if item[1] > 0)
            
            print(f"📈 Total consommation: {total_consommation} pièces")
            print(f"📦 Nombre d'articles: {len(articles_avec_conso)}")
            
            # Trier par consommation décroissante (articles avec conso > 0 d'abord)
            articles_avec_conso.sort(key=lambda x: x[1], reverse=True)
            
            cumul_percent = 0
            details_classes = {'A': [], 'B': [], 'C': []}
            
            for article, conso in articles_avec_conso:
                # Pour les articles avec consommation > 0, calculer le pourcentage
                if conso > 0 and total_consommation > 0:
                    pourcentage = (conso / total_consommation) * 100
                    
                    # CORRECTION : Déterminer la classe AVANT d'ajouter au cumul
                    if cumul_percent <= 80:
                        classe = 'A'
                    elif cumul_percent <= 95:
                        classe = 'B'
                    else:
                        classe = 'C'
                    
                    # MAINTENANT ajouter au cumul
                    cumul_percent += pourcentage
                    
                    print(f"📊 {article.nom_article}: {conso} pièces ({pourcentage:.1f}%) → {classe} (cumul avant: {cumul_percent-pourcentage:.1f}%)")
                else:
                    # Articles avec consommation = 0 → classe C
                    classe = 'C'
                    pourcentage = 0
                    print(f"📊 {article.nom_article}: {conso} pièces (0%) → {classe} (pas de consommation)")
                
                article.classe_abc = classe
                article.save()
                details_classes[classe].append((article.nom_article, conso, pourcentage))
                
                Historique_Classification_ABC.objects.create(
                    id_article=article,
                    ancienne_classe='C',
                    nouvelle_classe=classe,
                    date_changement=datetime.now().date()
                )
            
            # Construire le message détaillé
            message_details = []
            for classe in ['A', 'B', 'C']:
                if details_classes[classe]:
                    articles_classe = details_classes[classe]
                    total_classe = sum(item[1] for item in articles_classe)
                    
                    # Calculer le pourcentage de consommation pour chaque classe
                    if total_consommation > 0:
                        pourcentage_classe = (total_classe / total_consommation) * 100
                    else:
                        pourcentage_classe = 0
                        
                    noms_articles = ", ".join([item[0] for item in articles_classe])
                    message_details.append(f"Classe {classe}: {noms_articles} ({pourcentage_classe:.1f}% de la consommation)")
            
            message = f"✅ {len(articles_avec_conso)} articles classés:\n" + "\n".join(message_details)
            
        else:
            message = "ℹ️ Aucun article à classer"
        
        self.message_user(request, message)
    analyser_abc.short_description = "🔍 Analyser ABC (classification uniquement)"

    def voir_rapport_abc(self, request, queryset):
        """Générer un rapport ABC détaillé pour les articles SÉLECTIONNÉS"""
        if not queryset.exists():
            self.message_user(request, "❌ Veuillez sélectionner des articles pour générer le rapport")
            return
        
        classes = ['A', 'B', 'C']
        rapport = []
        
        for classe in classes:
            articles = queryset.filter(classe_abc=classe)
            total_quantite = sum(article.get_consommation_annuelle_quantite() for article in articles)
            total_valeur = sum(article.get_consommation_annuelle_valeur() for article in articles)
            
            rapport.append({
                'classe': classe,
                'nombre_articles': len(articles),
                'total_quantite_consommee': total_quantite,
                'total_valeur_consommee': total_valeur,
            })
        
        message = "📊 RAPPORT ABC - CONSOMMATION ANNUELLE\n\n"
        total_articles = sum(item['nombre_articles'] for item in rapport)
        total_consommation = sum(item['total_quantite_consommee'] for item in rapport)
        
        for item in rapport:
            pourcentage_articles = (item['nombre_articles'] / total_articles) * 100 if total_articles > 0 else 0
            pourcentage_consommation = (item['total_quantite_consommee'] / total_consommation) * 100 if total_consommation > 0 else 0
            
            # Correspondance des zones
            correspondance_zone = {
                'A': '📍 PRÉPARATION (accès rapide)',
                'B': '📦 STOCKAGE (accès moyen)', 
                'C': '🔄 RETOURS (accès lent)'
            }
            
            message += (
                f"🏷️  Classe {item['classe']}:\n"
                f"   • {item['nombre_articles']} articles ({pourcentage_articles:.1f}% du total)\n"
                f"   • {item['total_quantite_consommee']} pièces consommées ({pourcentage_consommation:.1f}% de la consommation)\n"
                f"   • Zone: {correspondance_zone.get(item['classe'], '📦 STOCKAGE')}\n\n"
            )
        
        self.message_user(request, message)
    voir_rapport_abc.short_description = "📈 Voir le rapport ABC"

    def tester_valorisation(self, request, queryset):
        from gestion_stock.methodes_valorisation import GestionnaireValorisation
        
        messages = []
        for article in queryset:
            try:
                lots_originaux = []
                for lot in Lot.objects.filter(id_article=article):
                    lots_originaux.append({
                        'lot': lot,
                        'quantite_origine': lot.quantite_restante
                    })
                
                resultats = GestionnaireValorisation.comparer_methodes(article, 10)
                
                message_article = f"📊 **{article.nom_article}** (Méthode: {article.methode_valorisation})\n"
                
                for methode, resultat in resultats.items():
                    if resultat['success']:
                        message_article += (
                            f"   • {methode}: {resultat['cout_total']:.2f}€ "
                            f"({resultat['cout_unitaire']:.2f}€/unité) | "
                            f"Stock: {resultat['valeur_stock']:.2f}€\n"
                        )
                    else:
                        message_article += f"   • {methode}: ❌ {resultat['error']}\n"
                
                messages.append(message_article)
                
                for lot_info in lots_originaux:
                    lot_info['lot'].quantite_restante = lot_info['quantite_origine']
                    lot_info['lot'].save()
                    
            except Exception as e:
                messages.append(f"❌ **{article.nom_article}**: Erreur - {str(e)}")
        
        message_final = "🧪 **RÉSULTATS DES TESTS DE VALORISATION**\n\n" + "\n".join(messages)
        self.message_user(request, message_final)
    tester_valorisation.short_description = "🧪 Tester les méthodes de valorisation"

@admin.register(Lot)
class LotAdmin(admin.ModelAdmin):
    list_display = ('id_lot', 'id_article', 'proche', 'quantite_lot', 'quantite_restante', 'cout_unitaire', 'date_entree', 'date_peremption', 'statut')
    list_filter = ('statut', 'proche', 'date_entree')
    search_fields = ('id_article__nom_article',)
    readonly_fields = ('capacite_correspondante',)
    list_editable = ('proche', 'quantite_lot', 'quantite_restante', 'cout_unitaire', 'date_entree', 'date_peremption', 'statut')
    
    fieldsets = (
        ('Informations de base', {
            'fields': ('id_article', 'proche', 'quantite_lot', 'date_peremption', 'statut')
        }),
        ('Valorisation et suivi', {
            'fields': ('cout_unitaire', 'date_entree', 'quantite_restante')
        }),
        ('Informations calculées', {
            'fields': ('capacite_correspondante',)
        }),
    )

    def capacite_correspondante(self, obj):
        if obj.proche:
            capacites = {1: 5, 20: 50, 100: 300}
            capacite = capacites.get(obj.proche, 0)
            return f"{capacite} (pour proche: {obj.proche})"
        return "Sélectionnez d'abord un proche"
    capacite_correspondante.short_description = 'Capacité Correspondante'

    class Media:
        js = ('admin/js/lot_capacite_auto.js',)

@admin.register(Emplacement)
class EmplacementAdmin(admin.ModelAdmin):
    list_display = ('id_emplacement', 'zone_physique', 'rack', 'etagere', 'id_article', 'classe_abc_article', 'capacite_max', 'capacite_actuelle', 'get_capacite_auto', 'pourcentage_occupation')
    list_filter = ('zone_physique', 'id_article__classe_abc')
    search_fields = ('etagere', 'zone_physique', 'id_article__nom_article')
    readonly_fields = ('pourcentage_occupation', 'classe_abc_article', 'get_capacite_auto_display')
    list_editable = ('zone_physique', 'rack', 'etagere', 'capacite_max', 'capacite_actuelle')
    actions = ['liberer_emplacements', 'affecter_auto_abc', 'recalculer_capacites_auto']
    
    fieldsets = (
        ('Informations de base', {
            'fields': ('zone_physique', 'rack', 'etagere', 'id_article')
        }),
        ('Capacités', {
            'fields': ('capacite_max', 'capacite_actuelle', 'get_capacite_auto_display', 'pourcentage_occupation')
        }),
    )

    def classe_abc_article(self, obj):
        if obj.id_article:
            return obj.id_article.classe_abc
        return " - "
    classe_abc_article.short_description = 'Classe ABC'

    def get_capacite_auto(self, obj):
        capacite_auto = obj.get_capacite_auto_selon_lot()
        if capacite_auto > 0:
            return f"{capacite_auto} (auto)"
        return " - "
    get_capacite_auto.short_description = 'Capacité Auto'

    def get_capacite_auto_display(self, obj):
        capacite_auto = obj.get_capacite_auto_selon_lot()
        if capacite_auto > 0:
            lot = Lot.objects.filter(id_article=obj.id_article).first()
            if lot:
                return f"{capacite_auto} (selon proche: {lot.proche} → {capacite_auto})"
            return f"{capacite_auto} (calculée automatiquement)"
        return "Aucun article affecté ou pas de lot"
    get_capacite_auto_display.short_description = 'Capacité Auto Calculée'

    def pourcentage_occupation(self, obj):
        if obj.capacite_max > 0:
            pourcentage = (obj.capacite_actuelle / obj.capacite_max) * 100
            return f"{pourcentage:.1f}%"
        return "0%"
    pourcentage_occupation.short_description = 'Taux d\'occupation'

    def liberer_emplacements(self, request, queryset):
        count = queryset.count()
        queryset.update(id_article=None)
        self.message_user(request, f"✅ {count} emplacement(s) libéré(s)")
    liberer_emplacements.short_description = "🔓 Libérer les emplacements"

    def affecter_auto_abc(self, request, queryset):
        """Affectation automatique des articles aux zones ABC"""
        correspondance_zone_abc = {'A': 'préparation', 'B': 'stockage', 'C': 'retours'}
        articles_affectes = 0
        
        for article in Article.objects.filter(classe_abc__in=['A', 'B', 'C']):
            zone_cible = correspondance_zone_abc.get(article.classe_abc, 'stockage')
            emplacement = Emplacement.objects.filter(zone_physique=zone_cible, id_article__isnull=True).first()
            if emplacement:
                emplacement.id_article = article
                
                # Calcul automatique de la capacité
                capacite_auto = self.get_capacite_auto_calculee(article)
                if capacite_auto > 0:
                    emplacement.capacite_max = capacite_auto
                    if emplacement.capacite_actuelle > capacite_auto:
                        emplacement.capacite_actuelle = capacite_auto
                
                emplacement.save()
                articles_affectes += 1
        
        self.message_user(request, f"✅ {articles_affectes} articles affectés aux zones ABC")
    affecter_auto_abc.short_description = "🎯 Affecter auto ABC + Capacités"

    def get_capacite_auto_calculee(self, article):
        """Calcule la capacité automatique basée sur le proche"""
        lot = Lot.objects.filter(id_article=article).first()
        if lot and lot.proche:
            capacites = {1: 5, 20: 50, 100: 300}
            return capacites.get(lot.proche, 0)
        return 0

    def recalculer_capacites_auto(self, request, queryset):
        count = 0
        for emplacement in queryset:
            if emplacement.id_article:
                capacite_auto = self.get_capacite_auto_calculee(emplacement.id_article)
                if capacite_auto > 0:
                    emplacement.capacite_max = capacite_auto
                    if emplacement.capacite_actuelle > capacite_auto:
                        emplacement.capacite_actuelle = capacite_auto
                    emplacement.save()
                    count += 1
        
        self.message_user(request, f"✅ {count} capacité(s) recalculée(s)")
    recalculer_capacites_auto.short_description = "🔄 Recalculer capacités auto"



@admin.register(Mouvement_Entree)
class MouvementEntreeAdmin(admin.ModelAdmin):
    list_display = ('id_entree', 'id_article', 'id_lot', 'date_entree', 'type_entree')
    list_filter = ('type_entree', 'date_entree')
    search_fields = ('id_article__nom_article',)
    list_editable = ('type_entree', 'date_entree')

@admin.register(Mouvement_Sortie_externe)
class MouvementSortieExterneAdmin(admin.ModelAdmin):
    list_display = ('id_sortie_externe', 'id_article', 'id_lot', 'date_sortie', 'quantite_sortie', 'valeur_sortie', 'type_sortie')
    list_filter = ('type_sortie', 'date_sortie')
    search_fields = ('id_article__nom_article',)
    readonly_fields = ('valeur_sortie',)
    list_editable = ('quantite_sortie', 'type_sortie','date_sortie')
    
    fieldsets = (
        ('Informations de base', {
            'fields': ('id_article', 'id_lot', 'date_sortie', 'quantite_sortie', 'type_sortie')
        }),
        ('Informations financières', {
            'fields': ('valeur_sortie', 'documents_reglementaires')
        }),
    )

@admin.register(Inventaire)
class InventaireAdmin(admin.ModelAdmin):
    list_display = ('id_inventaire', 'date_inventaire', 'type_inventaire', 'statut_inventaire', 'id_responsable', 'get_articles_list')  # ✅ AJOUT
    list_filter = ('type_inventaire', 'statut_inventaire')
    search_fields = ('id_responsable__username',)
    list_editable = ('type_inventaire', 'statut_inventaire')
    
    # ✅ SEULEMENT CE CHAMP AJOUTÉ :
    def get_articles_list(self, obj):
        """Affiche la liste des articles sélectionnés"""
        articles = obj.articles_a_inventorier.all()
        if articles:
            return ", ".join([article.nom_article for article in articles])
        return "Aucun article"
    get_articles_list.short_description = '📋 Articles choisis'
@admin.register(Comptage)
class ComptageAdmin(admin.ModelAdmin):
    list_display = ('id_comptage', 'id_inventaire', 'id_article', 'quantite_reel', 'ecart_quantite', 'ecart_valeur')
    list_filter = ('id_inventaire',)
    search_fields = ('id_article__nom_article',)
    list_editable = ('quantite_reel', 'ecart_quantite', 'ecart_valeur')


@admin.register(Depreciation)
class DepreciationAdmin(admin.ModelAdmin):
    list_display = ('id_depreciation', 'id_article', 'id_lot', 'date_depreciation', 'montant_depreciation')
    list_filter = ('date_depreciation',)
    search_fields = ('id_article__nom_article',)
    list_editable = ('montant_depreciation',)



@admin.register(Mouvement_Sortie)
class MouvementSortieAdmin(admin.ModelAdmin):
    list_display = ('id_sortie', 'id_article', 'id_lot', 'date_sortie', 'quantite_sortie', 'valeur_sortie', 'type_sortie')
    list_filter = ('type_sortie', 'date_sortie')
    search_fields = ('id_article__nom_article',)
    list_select_related = ('id_article', 'id_lot')
    readonly_fields = ('valeur_sortie',)
    list_editable = ('quantite_sortie', 'type_sortie', 'date_sortie')
    
    fieldsets = (
        ('Informations de base', {
            'fields': ('id_article', 'id_lot', 'date_sortie', 'quantite_sortie', 'type_sortie')
        }),
        ('Informations financières', {
            'fields': ('valeur_sortie',)
        }),
    )

    def save_model(self, request, obj, form, change):
        """Calcul automatique de la valeur_sortie à la sauvegarde"""
        if obj.quantite_sortie > 0 and not obj.valeur_sortie:
            # Calcul basé sur le prix unitaire de l'article
            obj.valeur_sortie = obj.quantite_sortie * obj.id_article.prix_unitaire
        super().save_model(request, obj, form, change)

@admin.register(Historique_Classification_ABC)
class HistoriqueClassificationABCAdmin(admin.ModelAdmin):
    list_display = ('id_historique', 'id_article', 'ancienne_classe', 'nouvelle_classe', 'date_changement')
    list_filter = ('date_changement',)
    search_fields = ('id_article__nom_article',)
    readonly_fields = ('date_changement',)

@admin.register(HistoriqueAction)
class HistoriqueActionAdmin(admin.ModelAdmin):
    list_display = ('date_action', 'get_utilisateur_nom', 'type_action', 'table_affectee', 'get_entite_nom', 'get_details_courts')
    list_filter = ('type_action', 'table_affectee', 'date_action')
    search_fields = ('details_modifications', 'table_affectee', 'utilisateur')
    readonly_fields = ('date_action', 'utilisateur', 'type_action', 'table_affectee', 'id_entite_affectee', 'details_modifications', 'details_simplifies')
    ordering = ('-date_action',)
    date_hierarchy = 'date_action'
    actions = ['export_as_excel']
    
    def get_utilisateur_nom(self, obj):
        if obj.utilisateur == "Système":
            return "Système"
        
        try:
            user = Utilisateur.objects.get(username=obj.utilisateur)
            return f"{user.username} ({user.role})"
        except Utilisateur.DoesNotExist:
            return obj.utilisateur
        except:
            return obj.utilisateur
    get_utilisateur_nom.short_description = 'Utilisateur'

    def get_entite_nom(self, obj):
        if obj.id_entite_affectee:
            return f"ID:{obj.id_entite_affectee}"
        return "-"
    get_entite_nom.short_description = 'Entité'

    def get_details_courts(self, obj):
        return obj.details_simplifies or "Aucun détail"
    get_details_courts.short_description = 'Détails'

    def export_as_excel(self, request, queryset):
        data = []
        for action in queryset:
            data.append({
                'Date': action.date_action.strftime('%Y-%m-%d %H:%M:%S'),
                'Utilisateur': action.utilisateur,
                'Type Action': action.type_action,
                'Table Affectée': action.table_affectee,
                'ID Entité': action.id_entite_affectee or '',
                'Détails Simplifiés': action.details_simplifies or '',
            })
        
        df = pd.DataFrame(data)
        
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        filename = f"historique_actions_{timezone.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
        response['Content-Disposition'] = f'attachment; filename="{filename}"'
        
        with pd.ExcelWriter(response, engine='openpyxl') as writer:
            df.to_excel(writer, index=False, sheet_name='Historique Actions')
            
            worksheet = writer.sheets['Historique Actions']
            for column in worksheet.columns:
                max_length = 0
                column_letter = column[0].column_letter
                for cell in column:
                    try:
                        if len(str(cell.value)) > max_length:
                            max_length = len(str(cell.value))
                    except:
                        pass
                adjusted_width = min(max_length + 2, 50)
                worksheet.column_dimensions[column_letter].width = adjusted_width
        
        self.message_user(request, f"{queryset.count()} actions exportées avec succès!")
        return response
    
    export_as_excel.short_description = "📊 Exporter les éléments sélectionnés vers Excel"

# CLASSE POUR L'AFFICHAGE DU STOCK CALCULÉ
@admin.register(ArticleStock)
class ArticleStockAdmin(admin.ModelAdmin):
    """Administration du stock calculé - Affichage seulement"""
    
    list_display = (
        'nom_article', 
        'famille_article', 
        'classe_abc', 
        'quantite_totale', 
        'seuil_securite', 
        'statut_stock', 
        'valeur_totale',
    )
    
    list_filter = (
        'famille', 
        'classe_abc',
    )
    
    search_fields = ('nom_article',)
    readonly_fields = (
        'nom_article', 'famille_article', 'classe_abc', 'quantite_totale', 
        'seuil_securite', 'statut_stock', 'valeur_totale',
    )
    
    actions = ['exporter_stock_excel', 'generer_alertes_stock']
    
    def has_add_permission(self, request):
        return False
    
    def has_change_permission(self, request, obj=None):
        return False
    
    def has_delete_permission(self, request, obj=None):
        return False

    def get_queryset(self, request):
        return ArticleStock.objects.all()
    
    def nom_article(self, obj):
        return obj.nom_article
    nom_article.short_description = 'Article'
    nom_article.admin_order_field = 'nom_article'
    
    def famille_article(self, obj):
        return obj.get_famille_display()
    famille_article.short_description = 'Famille'
    
    def classe_abc(self, obj):
        return obj.classe_abc
    classe_abc.short_description = 'Classe ABC'
    
    def quantite_totale(self, obj):
        return obj.quantite_stock_actuel()
    quantite_totale.short_description = 'Quantité Totale'
    
    def seuil_securite(self, obj):
        return obj.seuil_securite
    seuil_securite.short_description = 'Stock Sécurité'
    
    def statut_stock(self, obj):
        return obj.get_statut_stock()
    statut_stock.short_description = 'Statut Stock'
    
    def valeur_totale(self, obj):
        valeur = obj.valeur_stock_actuel()
        return f"{valeur:.2f} €" if valeur else "0.00 €"
    valeur_totale.short_description = 'Valeur Totale'
    
    def zone_affectee(self, obj):
        emplacement = Emplacement.objects.filter(id_article=obj).first()
        if emplacement:
            return f"{emplacement.zone_physique} (R{emplacement.rack} E{emplacement.etagere})"
        return "Non affecté"
    zone_affectee.short_description = 'Zone Affectée'
    
    def exporter_stock_excel(self, request, queryset):
        """Exporter le stock vers Excel"""
        try:
            data = []
            for article in queryset:
                data.append({
                    'Article': article.nom_article,
                    'Famille': article.get_famille_display(),
                    'Classe ABC': article.classe_abc,
                    'Quantité Totale': article.quantite_stock_actuel(),
                    'Stock Sécurité': article.seuil_securite,
                    'Statut': article.get_statut_stock(),
                    'Valeur Totale (€)': float(article.valeur_stock_actuel()),
                    'Zone Affectée': self.zone_affectee(article),
                    'Unité Mesure': article.unite_mesure,
                })
            
            df = pd.DataFrame(data)
            
            response = HttpResponse(
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
            filename = f"stock_complet_{timezone.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            
            with pd.ExcelWriter(response, engine='openpyxl') as writer:
                df.to_excel(writer, index=False, sheet_name='Stock Complet')
                
                worksheet = writer.sheets['Stock Complet']
                for column in worksheet.columns:
                    max_length = 0
                    column_letter = column[0].column_letter
                    for cell in column:
                        try:
                            if len(str(cell.value)) > max_length:
                                max_length = len(str(cell.value))
                        except:
                            pass
                    adjusted_width = min(max_length + 2, 50)
                    worksheet.column_dimensions[column_letter].width = adjusted_width
            
            self.message_user(request, f"✅ {queryset.count()} articles exportés avec succès!")
            return response
        except Exception as e:
            self.message_user(request, f"❌ Erreur lors de l'export: {str(e)}")
    exporter_stock_excel.short_description = "📊 Exporter le stock sélectionné vers Excel"
    
    def generer_alertes_stock(self, request, queryset):
        """Générer des alertes pour les stocks critiques"""
        alertes_crees = 0
        aujourdhui = timezone.now().date()
        
        for article in queryset:
            quantite_totale = article.quantite_stock_actuel()
            
            if quantite_totale <= article.seuil_securite:
                alerte_existante = Alerte.objects.filter(
                    id_article=article,
                    type_alerte='stock minimum',
                    date_alerte=aujourdhui
                ).exists()
                
                if not alerte_existante:
                    Alerte.objects.create(
                        id_article=article,
                        type_alerte='stock minimum',
                        date_alerte=aujourdhui,
                        statut_alerte='urgent' if quantite_totale == 0 else 'important'
                    )
                    alertes_crees += 1
        
        if alertes_crees > 0:
            self.message_user(request, f"✅ {alertes_crees} alertes stock créées avec succès!")
        else:
            self.message_user(request, "ℹ️ Aucune nouvelle alerte à créer")
    generer_alertes_stock.short_description = "⚠️ Générer des alertes pour les stocks sélectionnés"

# DÉFINIR LE FILTRE AVANT LA CLASSE ADMIN
class CriticiteFilter(admin.SimpleListFilter):
    """Filtre personnalisé pour la criticité des alertes"""
    title = 'Criticité'
    parameter_name = 'criticite'
    
    def lookups(self, request, model_admin):
        """Définit les options du filtre"""
        return (
            ('urgente', '🔴 URGENTE'),
            ('moyenne', '🟠 MOYENNE'),
            ('faible', '🟡 FAIBLE'),
            ('normale', '✅ NORMALE'),
        )
    
    def queryset(self, request, queryset):
        """Filtre le queryset selon la valeur sélectionnée"""
        if self.value() == 'urgente':
            return queryset.filter(
                id_article__in=[obj.id_article for obj in queryset if obj.get_priorite_alerte() == 1]
            )
        elif self.value() == 'moyenne':
            return queryset.filter(
                id_article__in=[obj.id_article for obj in queryset if obj.get_priorite_alerte() == 2]
            )
        elif self.value() == 'faible':
            return queryset.filter(
                id_article__in=[obj.id_article for obj in queryset if obj.get_priorite_alerte() == 3]
            )
        elif self.value() == 'normale':
            return queryset.filter(
                id_article__in=[obj.id_article for obj in queryset if obj.get_priorite_alerte() == 4]
            )
        return queryset

@admin.register(AlerteAutomatique)
class AlerteAutomatiqueAdmin(admin.ModelAdmin):
    """Administration des alertes automatiques - Affichage seulement"""
    
    list_display = (
        'get_icone_priorite',
        'nom_article',
        'get_type_alerte_stock',
        'quantite_stock_actuel',
        'seuil_securite',
        'get_jours_restants',
        'date_peremption',
        'get_criticite_alerte',
        'get_details_alerte'
    )
    
    list_filter = (
        'statut',
        CriticiteFilter,
    )
    
    search_fields = ('nom_article',)
    readonly_fields = (
        'nom_article', 'get_type_alerte_stock', 'quantite_stock_actuel',
        'seuil_securite', 'get_jours_restants', 'date_peremption',
        'get_zone_affectee', 'get_criticite_alerte', 'get_icone_priorite',
        'get_details_alerte', 'get_priorite_alerte_display'
    )
    
    actions = ['generer_alertes_auto', 'exporter_alertes_excel']
    
    def has_add_permission(self, request):
        return False
    
    def has_change_permission(self, request, obj=None):
        return False
    
    def has_delete_permission(self, request, obj=None):
        return False

    def get_queryset(self, request):
        """Filtre pour afficher seulement les articles avec alertes"""
        queryset = super().get_queryset(request)
        # Afficher tous les articles, la logique d'alerte est gérée dans les méthodes
        # Récupérer tous les articles avec leur priorité
        articles_avec_priorite = []
        for article in queryset:
            priorite = article.get_priorite_alerte()
            articles_avec_priorite.append((priorite, article.id_article))
        
        # Trier par priorité (1=urgent, 2=moyenne, 3=faible, 4=normale)
        articles_avec_priorite.sort(key=lambda x: x[0])
        
        # Récupérer les IDs dans l'ordre trié
        ids_tries = [id_article for _, id_article in articles_avec_priorite]
        
        # Retourner le queryset trié
        preserved_order = {id_val: index for index, id_val in enumerate(ids_tries)}
        return queryset.filter(id_article__in=ids_tries).order_by(
            models.Case(
                *[models.When(id_article=id_val, then=index) 
                  for id_val, index in preserved_order.items()]
            )
        )
    
    def get_icone_priorite(self, obj):
        return obj.get_icone_priorite()
    get_icone_priorite.short_description = ''
    
    def nom_article(self, obj):
        return obj.nom_article
    nom_article.short_description = 'Article'
    nom_article.admin_order_field = 'nom_article'
    
    def get_type_alerte_stock(self, obj):
        return obj.get_type_alerte_stock()
    get_type_alerte_stock.short_description = 'Alerte Stock'
    
    def quantite_stock_actuel(self, obj):
        return obj.quantite_stock_actuel()
    quantite_stock_actuel.short_description = 'Stock Actuel'
    
    def seuil_securite(self, obj):
        return obj.seuil_securite
    seuil_securite.short_description = 'Seuil Sécurité'
    
    def get_jours_restants(self, obj):
        return obj.get_jours_restants()
    get_jours_restants.short_description = 'Jours Restants'
    
    def date_peremption(self, obj):
        return obj.date_peremption
    date_peremption.short_description = 'Date Péremption'
    
    def get_criticite_alerte(self, obj):
        return obj.get_criticite_alerte()
    get_criticite_alerte.short_description = 'Criticité'
    
    def get_details_alerte(self, obj):
        return obj.get_details_alerte()
    get_details_alerte.short_description = 'Détails Alerte'
    
    def get_zone_affectee(self, obj):
        emplacement = Emplacement.objects.filter(id_article=obj).first()
        if emplacement:
            return f"{emplacement.zone_physique} (R{emplacement.rack} E{emplacement.etagere})"
        return "Non affecté"
    get_zone_affectee.short_description = 'Zone Affectée'
    
    def get_priorite_alerte_display(self, obj):
        priorite = obj.get_priorite_alerte()
        if priorite == 1:
            return "🔴 URGENT - Stock < Sécurité"
        elif priorite == 2:
            return "🟠 MOYENNE - Stock < Sécurité + Péremption 21-60j"
        elif priorite == 3:
            return "🟡 FAIBLE - Stock < Sécurité + Péremption > 60j"
        else:
            return "✅ NORMAL - Pas d'alerte"
    get_priorite_alerte_display.short_description = 'Priorité'
    
    def generer_alertes_auto(self, request, queryset):
        """Génère automatiquement les alertes dans la table Alerte selon la nouvelle logique"""
        from datetime import date
        alertes_crees = 0
        aujourdhui = date.today()
        
        for article in queryset:
            # Vérifier si une alerte existe déjà pour aujourd'hui
            alerte_existante = Alerte.objects.filter(
                id_article=article,
                date_alerte=aujourdhui
            ).exists()
            
            if not alerte_existante:
                quantite_totale = article.quantite_stock_actuel()
                type_alerte = ""
                statut_alerte = "normal"
                
                # NOUVELLE LOGIQUE : Stock actuel < stock sécurité = 🔴 URGENT IMMÉDIAT
                if quantite_totale < article.seuil_securite:
                    type_alerte = "stock minimum"
                    statut_alerte = "critique"  # 🔴 URGENT IMMÉDIAT
                    
                    # Créer l'alerte
                    Alerte.objects.create(
                        id_article=article,
                        type_alerte=type_alerte,
                        date_alerte=aujourdhui,
                        statut_alerte=statut_alerte
                    )
                    alertes_crees += 1
        
        if alertes_crees > 0:
            self.message_user(request, f"✅ {alertes_crees} alertes créées avec succès!")
        else:
            self.message_user(request, "ℹ️ Aucune nouvelle alerte à créer (stock suffisant)")
    generer_alertes_auto.short_description = "⚠️ Générer les alertes sélectionnées"
    
    def exporter_alertes_excel(self, request, queryset):
        """Exporte les alertes vers Excel"""
        try:
            data = []
            for alerte in queryset:
                data.append({
                    'Priorité': alerte.get_icone_priorite() + " " + alerte.get_criticite_alerte(),
                    'Article': alerte.nom_article,
                    'Type Alerte': alerte.get_type_alerte_stock(),
                    'Stock Actuel': alerte.quantite_stock_actuel(),
                    'Seuil Sécurité': alerte.seuil_securite,
                    'Jours Restants': alerte.get_jours_restants(),
                    'Date Péremption': alerte.date_peremption,
                    'Criticité': alerte.get_criticite_alerte(),
                    'Détails Alerte': alerte.get_details_alerte(),
                    'Zone Affectée': self.get_zone_affectee(alerte),
                    'Famille': alerte.get_famille_display(),
                    'Unité Mesure': alerte.unite_mesure,
                })
            
            df = pd.DataFrame(data)
            
            response = HttpResponse(
                content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
            )
            filename = f"alertes_automatiques_{timezone.now().strftime('%Y%m%d_%H%M%S')}.xlsx"
            response['Content-Disposition'] = f'attachment; filename="{filename}"'
            
            with pd.ExcelWriter(response, engine='openpyxl') as writer:
                df.to_excel(writer, index=False, sheet_name='Alertes Automatiques')
                
                worksheet = writer.sheets['Alertes Automatiques']
                for column in worksheet.columns:
                    max_length = 0
                    column_letter = column[0].column_letter
                    for cell in column:
                        try:
                            if len(str(cell.value)) > max_length:
                                max_length = len(str(cell.value))
                        except:
                            pass
                    adjusted_width = min(max_length + 2, 50)
                    worksheet.column_dimensions[column_letter].width = adjusted_width
            
            self.message_user(request, f"✅ {queryset.count()} alertes exportées avec succès!")
            return response
        except Exception as e:
            self.message_user(request, f"❌ Erreur lors de l'export: {str(e)}")
    exporter_alertes_excel.short_description = "📊 Exporter les alertes vers Excel"

    def changelist_view(self, request, extra_context=None):
        """Ajoute des statistiques dans la vue liste selon la nouvelle logique"""
        from datetime import date
        if extra_context is None:
            extra_context = {}
        
        queryset = self.get_queryset(request)
        
        total_alertes = 0
        alertes_urgentes = 0
        alertes_moyennes = 0
        alertes_faibles = 0
        
        for article in queryset:
            # Compter seulement les articles avec stock critique
            if article.quantite_stock_actuel() < article.seuil_securite:
                total_alertes += 1
                priorite = article.get_priorite_alerte()
                
                if priorite == 1:
                    alertes_urgentes += 1
                elif priorite == 2:
                    alertes_moyennes += 1
                elif priorite == 3:
                    alertes_faibles += 1
        
        extra_context['stats_alertes'] = {
            'total': total_alertes,
            'urgentes': alertes_urgentes,
            'moyennes': alertes_moyennes,
            'faibles': alertes_faibles,
        }
        
        return super().changelist_view(request, extra_context=extra_context)
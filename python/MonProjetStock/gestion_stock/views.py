from django.shortcuts import render, redirect, get_object_or_404
from django.contrib.auth.decorators import login_required, user_passes_test
from django.http import JsonResponse, HttpResponse
from django.db.models import Sum, Avg, Count, F, ExpressionWrapper, DecimalField
from django.utils import timezone
from datetime import timedelta, datetime
import json
import pandas as pd
from .models import *
from .forms import *
from django.http import JsonResponse
from django.views.decorators.csrf import csrf_exempt
from django.template.loader import get_template
from django.shortcuts import render
from django.contrib.auth.decorators import login_required
from .exports import exporter_historique_csv
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q
from rest_framework.response import Response
@login_required
def export_historique(request):
    """Page d'export de l'historique"""
    if request.method == 'POST':
        date_debut = request.POST.get('date_debut')
        date_fin = request.POST.get('date_fin')
        filtre_type = request.POST.get('filtre_type')
        filtre_table = request.POST.get('filtre_table')
        
        return exporter_historique_csv(date_debut, date_fin, filtre_type, filtre_table)
    
    return render(request, 'export_historique.html')

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_alertes_excel(request):
    """
    Exporte les alertes automatiques en format Excel - Même logique que l'admin
    """
    try:
        # Récupérer les paramètres de filtrage (comme dans l'API normale)
        search = request.GET.get('search', '')
        ordering = request.GET.get('ordering', '-priorite_alerte')
        criticite = request.GET.get('criticite', '')
        
        # Récupérer tous les articles (comme le proxy model AlerteAutomatique)
        articles = Article.objects.all()
        
        # Appliquer les mêmes filtres que votre API frontend
        if search:
            articles = articles.filter(
                Q(nom_article__icontains=search) |
                Q(description__icontains=search) |
                Q(famille__icontains=search)
            )
        
        # Appliquer le tri
        if ordering:
            # Gérer les champs de tri spécifiques aux alertes
            if ordering == '-priorite_alerte':
                # Trier par priorité d'alerte (logique personnalisée)
                articles = sorted(articles, key=lambda x: x.get_priorite_alerte(), reverse=True)
            elif ordering == 'nom_article':
                articles = articles.order_by('nom_article')
            elif ordering == '-nom_article':
                articles = articles.order_by('-nom_article')
            elif ordering == 'date_peremption':
                articles = articles.order_by('date_peremption')
            elif ordering == '-date_peremption':
                articles = articles.order_by('-date_peremption')
            else:
                articles = articles.order_by(ordering)
        
        # Fonction pour récupérer la zone affectée (comme dans l'admin)
        def get_zone_affectee(article):
            emplacement = Emplacement.objects.filter(id_article=article).first()
            if emplacement:
                return f"{emplacement.zone_physique} (R{emplacement.rack} E{emplacement.etagere})"
            return "Non affecté"
        
        # Préparer les données EXACTEMENT comme dans l'admin
        data = []
        for article in articles:
            # Utiliser les mêmes méthodes que dans AlerteAutomatiqueAdmin
            data.append({
                'Priorité': f"{article.get_icone_priorite()} {article.get_criticite_alerte()}",
                'Article': article.nom_article,
                'Type Alerte': article.get_type_alerte_stock(),
                'Stock Actuel': article.quantite_stock_actuel(),
                'Seuil Sécurité': article.seuil_securite,
                'Jours Restants': article.get_jours_restants(),
                'Date Péremption': article.date_peremption.strftime('%d/%m/%Y') if article.date_peremption else 'N/A',
                'Criticité': article.get_criticite_alerte(),
                'Détails Alerte': article.get_details_alerte(),
                'Zone Affectée': get_zone_affectee(article),
                'Famille': article.get_famille_display(),
                'Unité Mesure': article.unite_mesure,
                'Classe ABC': article.classe_abc,
                'Description': article.description or '',
            })
        
        # Créer le DataFrame
        df = pd.DataFrame(data)
        
        # Créer la réponse Excel (même méthode que l'admin)
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        
        # Générer un nom de fichier avec date
        date_export = datetime.now().strftime("%Y%m%d_%H%M")
        response['Content-Disposition'] = f'attachment; filename="alertes_export_{date_export}.xlsx"'
        
        # Écrire dans Excel avec formatage automatique des colonnes
        with pd.ExcelWriter(response, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='Alertes Automatiques', index=False)
            
            # Ajuster automatiquement la largeur des colonnes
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
        
        return response
        
    except Exception as e:
        print(f"❌ Erreur export Excel: {str(e)}")  # Log pour debug
        return JsonResponse(
            {'detail': f'Erreur lors de l\'export Excel: {str(e)}'}, 
            status=500
        )
@csrf_exempt
def get_capacite_auto(request):
    article_id = request.GET.get('article_id')
    
    if article_id:
        try:
            article = Article.objects.get(pk=article_id)
            lot = Lot.objects.filter(id_article=article).first()
            
            if lot:
                capacites = {1: 5, 20: 50, 100: 300}
                capacite_auto = capacites.get(lot.quantite_lot, 0)
                
                return JsonResponse({
                    'success': True,
                    'capacite_auto': capacite_auto,
                    'quantite_lot': lot.quantite_lot
                })
        except Article.DoesNotExist:
            pass
    
    return JsonResponse({'success': False, 'capacite_auto': 0})

# Décorateurs de permissions
def responsable_magasin_required(view_func):
    return user_passes_test(
        lambda u: u.role == 'responsable_magasin',
        login_url='/login/'
    )(view_func)

def magasinier_required(view_func):
    return user_passes_test(
        lambda u: u.role in ['magasinier', 'responsable_magasin'],
        login_url='/login/'
    )(view_func)

def audit_required(view_func):
    return user_passes_test(
        lambda u: u.role in ['responsable_audit', 'responsable_magasin'],
        login_url='/login/'
    )(view_func)

# Vues Dashboard
@login_required
def dashboard(request):

    # Articles à faible stock
    articles_faible_stock = Article.objects.annotate(
        stock_actuel=Sum('stock__quantite_stockee')
    ).filter(stock_actuel__lte=F('seuil_securite'))[:10]
    
    # Lots proches péremption
    lots_peremption = Lot.objects.filter(
        date_peremption__lte=timezone.now().date() + timedelta(days=30)
    ).exclude(statut='périmé')[:10]
    
    # Derniers mouvements
    dernieres_entrees = Mouvement_Entree.objects.order_by('-date_entree')[:5]
    dernieres_sorties = Mouvement_Sortie.objects.order_by('-date_sortie')[:5]
    
    context = {
       
        'articles_faible_stock': articles_faible_stock,
        'lots_peremption': lots_peremption,
        'dernieres_entrees': dernieres_entrees,
        'dernieres_sorties': dernieres_sorties,
    }
    
    return render(request, 'stock/dashboard.html', context)

# Vues Articles
@login_required
def liste_articles(request):
    articles = Article.objects.all().select_related('sous_famille', 'categorie')
    return render(request, 'stock/articles/liste.html', {'articles': articles})

@login_required
@magasinier_required
def creer_article(request):
    if request.method == 'POST':
        form = ArticleForm(request.POST)
        if form.is_valid():
            article = form.save()
            # HISTORIQUE : Log de la création d'article
            HistoriqueAction.objects.create(
                utilisateur=f"{request.user.username} ({request.user.role})",
                type_action="CREATE",
                table_affectee="Article",
                id_entite_affectee=article.id_article,
                details_modifications={
                    "nom_article": article.nom_article,
                    "famille": article.famille
                }
            )
            return redirect('liste_articles')
    else:
        form = ArticleForm()
    return render(request, 'stock/articles/form.html', {'form': form})

# Vues Stocks
@login_required
def etat_stock(request):
    stocks = Stock.objects.select_related('article', 'lot', 'emplacement')
    return render(request, 'stock/stocks/etat.html', {'stocks': stocks})

@login_required
@magasinier_required
def mouvement_stock(request):
    if request.method == 'POST':
        form_type = request.POST.get('form_type')
        
        if form_type == 'entree':
            form = MouvementEntreeForm(request.POST, request.FILES)
            if form.is_valid():
                mouvement = form.save()
                # Mettre à jour le stock
                GestionnaireStock.mettre_a_jour_stock_entree(mouvement)
                # HISTORIQUE : Log de l'entrée de stock
                HistoriqueAction.objects.create(
                    utilisateur=f"{request.user.username} ({request.user.role})",
                    type_action="Mouvement Entrée",
                    table_affectee="Mouvement_Entree",
                    id_entite_affectee=mouvement.id,
                    details_modifications={
                        "article": mouvement.id_article.nom_article,
                        "quantite": mouvement.quantite_entree
                    }
                )
                return redirect('etat_stock')
        else:
            form = MouvementSortieForm(request.POST, request.FILES)
            if form.is_valid():
                mouvement = form.save()
                # Mettre à jour le stock
                GestionnaireStock.mettre_a_jour_stock_sortie(mouvement)
                # HISTORIQUE : Log de la sortie de stock
                HistoriqueAction.objects.create(
                    utilisateur=f"{request.user.username} ({request.user.role})",
                    type_action="Mouvement Sortie",
                    table_affectee="Mouvement_Sortie",
                    id_entite_affectee=mouvement.id,
                    details_modifications={
                        "article": mouvement.id_article.nom_article,
                        "quantite": mouvement.quantite_sortie
                    }
                )
                return redirect('etat_stock')
    else:
        form_entree = MouvementEntreeForm()
        form_sortie = MouvementSortieForm()
    
    return render(request, 'stock/stocks/mouvement.html', {
        'form_entree': form_entree,
        'form_sortie': form_sortie
    })

# Vues Inventaire
@login_required
@audit_required
def planifier_inventaire(request):
    if request.method == 'POST':
        form = InventaireForm(request.POST, request.FILES)
        if form.is_valid():
            inventaire = form.save(commit=False)
            inventaire.responsable = request.user
            inventaire.save()
            # HISTORIQUE : Log de la planification d'inventaire
            HistoriqueAction.objects.create(
                utilisateur=f"{request.user.username} ({request.user.role})",
                type_action="CREATE",
                table_affectee="Inventaire",
                id_entite_affectee=inventaire.id,
                details_modifications={
                    "type_inventaire": inventaire.type_inventaire,
                    "date_prevue": str(inventaire.date_prevue)
                }
            )
            return redirect('liste_inventaires')
    else:
        form = InventaireForm()
    return render(request, 'stock/inventaires/planifier.html', {'form': form})

@login_required
def liste_inventaires(request):
    inventaires = Inventaire.objects.all()
    return render(request, 'stock/inventaires/liste.html', {'inventaires': inventaires})

# Vues Reporting
@login_required
@audit_required
def reporting_stock(request):
    # Valorisation par famille
    valorisation_famille = Stock.objects.values(
        'article__famille'
    ).annotate(
        total_valeur=Sum('valeur_stockee'),
        total_quantite=Sum('quantite_stockee')
    )
    
    # Rotation des stocks
    rotation_stock = Article.objects.annotate(
        stock_moyen=Avg('stock__quantite_stockee'),
        sorties_totales=Sum('mouvementsortie__quantite')
    ).filter(stock_moyen__gt=0).annotate(
        taux_rotation=ExpressionWrapper(
            F('sorties_totales') / F('stock_moyen'),
            output_field=DecimalField()
        )
    )
    
    # Analyse ABC
    analyse_abc = Article.objects.annotate(
        consommation=Sum('mouvementsortie__quantite')
    ).filter(consommation__isnull=False).order_by('-consommation')
    
    context = {
        'valorisation_famille': valorisation_famille,
        'rotation_stock': rotation_stock,
        'analyse_abc': analyse_abc,
    }
    
    return render(request, 'stock/reporting/stock.html', context)

# Vues API pour AJAX
@login_required
def api_article_details(request, article_id):
    article = get_object_or_404(Article, id=article_id)
    data = {
        'nom': article.nom_article,
        'stock_actuel': article.quantite_stock_actuel(),
        'seuil_securite': article.seuil_securite,
        'prix_unitaire': float(article.prix_unitaire),
    }
    return JsonResponse(data)

@login_required
def api_emplacements_disponibles(request):
    lot_id = request.GET.get('lot_id')
    if lot_id:
        lot = get_object_or_404(Lot, id=lot_id)
        emplacements = GestionnaireStock.trouver_emplacements_disponibles(lot)
        data = [{'id': emp.id, 'nom': str(emp)} for emp in emplacements]
        return JsonResponse(data, safe=False)
    return JsonResponse([], safe=False)

@login_required
def export_historique_pdf(request):
    """Exporte l'historique complet des actions au format PDF."""
    
    # 1. Récupérer les données
    historique = HistoriqueAction.objects.all().order_by('-date_action')
    
    # 2. Rendre le template HTML 
    template = get_template('gestion_stock/rapport_historique_pdf.html')
    context = {
        'historique': historique,
        'date_generation': datetime.now().strftime("%d-%m-%Y %H:%M:%S")
    }
    html_content = template.render(context)
    
    # 3. Préparer la réponse PDF
    response = HttpResponse(content_type='application/pdf')
    response['Content-Disposition'] = 'attachment; filename="rapport_historique_audit.pdf"'
    
    return response

# Dashboard de Responsable de Magasin
@login_required
def dashboard_responsable(request):
    """Dashboard pour le responsable de magasin"""
    aujourdhui = timezone.now().date()
    debut_mois = aujourdhui.replace(day=1)
    mois_dernier = (debut_mois - timedelta(days=1)).replace(day=1)
    semaine_derniere = aujourdhui - timedelta(days=7)

    # KPI 1: Valeur totale du stock
    valeur_totale = Stock.objects.aggregate(
        total=Sum('valeur_stockee')
    )['total'] or 0
    
    # Variation fictive pour le moment (à améliorer avec historique)
    variation_stock = 12.5
    
  
    
    # Nouvelles entrées cette semaine
    nouveaux_articles = Mouvement_Entree.objects.filter(
        date_entree__gte=semaine_derniere
    ).values('id_article').distinct().count()
    
    # KPI 3: Alertes actives
    # Alertes stock minimum
    alertes_stock_min = Article.objects.annotate(
        stock_actuel=Sum('stock__quantite_stockee')
    ).filter(
        stock_actuel__lte=F('seuil_securite')
    ).count()

    # Alertes péremption (30 jours)
    alertes_peremption = Lot.objects.filter(
        date_peremption__lte=aujourdhui + timedelta(days=30),
        date_peremption__gt=aujourdhui
    ).count()
    
    # Alertes capacité
    alertes_capacite = Emplacement.objects.filter(
        capacite_actuelle__gte=F('capacite_max')
    ).count()

    total_alertes = alertes_stock_min + alertes_peremption + alertes_capacite
    alertes_critiques = alertes_stock_min

    # KPI 4: TAUX DE ROTATION
    # Sorties du mois en cours
    sorties_mois = Mouvement_Sortie_externe.objects.filter(
        date_sortie__gte=debut_mois
    ).aggregate(total=Sum('quantite_sortie'))['total'] or 0
    

    # Sorties du mois dernier pour comparaison
    sorties_mois_dernier = Mouvement_Sortie_externe.objects.filter(
        date_sortie__gte=mois_dernier,
        date_sortie__lt=debut_mois
    ).aggregate(total=Sum('quantite_sortie'))['total'] or 1
    
    variation_rotation = ((sorties_mois - sorties_mois_dernier) / sorties_mois_dernier * 100) if sorties_mois_dernier else 0

    # RÉPARTITION PAR FAMILLE
    repartition = Article.objects.values('famille').annotate(
        valeur=Sum('stock__valeur_stockee'),
        nombre_articles=Count('id_article', distinct=True),
        quantite_totale=Sum('stock__quantite_stockee')
    ).filter(valeur__gt=0).order_by('-valeur')
    
    # Calculer le pourcentage pour chaque famille
    for item in repartition:
        item['pourcentage'] = (item['valeur'] / valeur_totale * 100) if valeur_totale > 0 else 0
        # Renommer pour compatibilité template
        item['id_article__famille'] = item['famille']

    # ALERTES RÉCENTES DÉTAILLÉES
    alertes_recentes = []
    
    # 1. Stock minimum (Top 5)
    articles_stock_min_list = Article.objects.annotate(
        stock_actuel=Sum('stock__quantite_stockee')
    ).filter(
        stock_actuel__lte=F('seuil_securite')
    ).order_by('stock_actuel')[:5]
    
    for article in articles_stock_min_list:
        alertes_recentes.append({
            'type': 'Critique',
            'titre': 'Stock minimum',
            'description': f"{article.id_article} - {article.nom_article}",
            'classe': 'critique'
        })
    
    # 2. Péremption proche (Top 5)
    lots_peremption = Lot.objects.filter(
        date_peremption__lte=aujourdhui + timedelta(days=30),
        date_peremption__gt=aujourdhui
    ).select_related('id_article').order_by('date_peremption')[:5]
    
    for lot in lots_peremption:
        jours_restants = (lot.date_peremption - aujourdhui).days
        alertes_recentes.append({
            'type': 'Important',
            'titre': 'Péremption proche',
            'description': f"{lot.id_article.nom_article} - Lot #{lot.id_lot} ({jours_restants}j)",
            'classe': 'important'
        })
    
    # 3. Capacité saturée
    emplacements_satures = Emplacement.objects.filter(
        capacite_actuelle__gte=F('capacite_max') * 0.9
    ).select_related('id_article')[:3]
    
    for emp in emplacements_satures:
        article_nom = emp.id_article.nom_article if emp.id_article else "Non affecté"
        occupation = (emp.capacite_actuelle / emp.capacite_max * 100) if emp.capacite_max > 0 else 0
        alertes_recentes.append({
            'type': 'Info',
            'titre': 'Capacité stockage',
            'description': f"{emp.zone_physique} - {article_nom} ({occupation:.0f}%)",
            'classe': 'info'
        })
    
    # CONTEXTE POUR LE TEMPLATE
    context = {
        'valeur_totale': valeur_totale,
        'variation_stock': round(variation_stock, 1),
        'nouveaux_articles': nouveaux_articles,
        'total_alertes': total_alertes,
        'alertes_critiques': alertes_critiques,
        'variation_rotation': round(variation_rotation, 1),
        'repartition': repartition,
        'alertes_recentes': alertes_recentes[:10],
    }
    
    return render(request, 'gestion_stock/dashboard_responsable.html', context)
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def stocks_calcules_list(request):
    """
    Endpoint spécifique pour les stocks calculés
    Retourne les articles avec leurs stocks calculés pour l'affichage frontend
    """
    try:
        # Récupérer tous les articles
        articles = Article.objects.all()
        
        # Préparer les données avec tous les calculs
        stocks_data = []
        for article in articles:
            # Récupérer l'emplacement si existant
            emplacement = Emplacement.objects.filter(id_article=article).first()
            zone_affectee = ""
            if emplacement:
                zone_affectee = f"{emplacement.zone_physique} (R{emplacement.rack} E{emplacement.etagere})"
            else:
                zone_affectee = "Non affecté"
            
            # Calculer le statut du stock
            quantite_totale = article.quantite_stock_actuel()
            statut_stock = article.get_statut_stock()
            
            stocks_data.append({
                'id_article': article.id_article,
                'nom_article': article.nom_article,
                'description': article.description,
                'famille': article.famille,
                'famille_display': article.get_famille_display(),
                'classe_abc': article.classe_abc,
                'quantite_totale': quantite_totale,
                'valeur_totale': float(article.valeur_stock_actuel()),
                'seuil_securite': article.seuil_securite,
                'statut_stock': statut_stock,
                'unite_mesure': article.unite_mesure,
                'prix_unitaire': float(article.prix_unitaire),
                'zone_affectee': zone_affectee,
            })
        
        return Response(stocks_data)
        
    except Exception as e:
        return Response(
            {'error': f'Erreur lors de la récupération des stocks: {str(e)}'}, 
            status=500
        )
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_stocks_calcules_excel(request):
    """
    Exporte les stocks calculés en format Excel (version simplifiée)
    """
    try:
        # Récupérer tous les articles avec leurs stocks calculés
        articles = Article.objects.all()
        
        # Préparer les données pour l'export
        data = []
        for article in articles:
            # Calculer le statut du stock
            quantite_totale = article.quantite_stock_actuel()
            statut_stock = article.get_statut_stock()
            
            data.append({
                'ID Article': article.id_article,
                'Nom Article': article.nom_article,
                'Famille': article.get_famille_display(),
                'Quantité Totale': quantite_totale,
                'Stock Sécurité': article.seuil_securite,
                'Statut Stock': statut_stock,
                'Valeur Totale (€)': float(article.valeur_stock_actuel()),
                'Prix Unitaire (€)': float(article.prix_unitaire),
                'Unité Mesure': article.unite_mesure,
            })
        
        # Créer le DataFrame
        df = pd.DataFrame(data)
        
        # Créer la réponse Excel
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        
        # Générer un nom de fichier avec date
        date_export = datetime.now().strftime("%Y%m%d_%H%M")
        response['Content-Disposition'] = f'attachment; filename="stocks_calcules_export_{date_export}.xlsx"'
        
        # Écrire dans Excel avec formatage
        with pd.ExcelWriter(response, engine='openpyxl') as writer:
            df.to_excel(writer, sheet_name='Stocks Calculés', index=False)
            
            # Ajuster automatiquement la largeur des colonnes
            worksheet = writer.sheets['Stocks Calculés']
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
        
        return response
        
    except Exception as e:
        return Response(
            {'error': f'Erreur lors de l\'export Excel: {str(e)}'}, 
            status=500
        ) 

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def appliquer_classement_abc(request):
    """Applique le classement ABC - AVEC LA VRAIE LOGIQUE DE admin.py"""
    try:
        articles_ids = request.data.get('articles', [])
        
        if articles_ids == 'all':
            queryset = Article.objects.all()
        else:
            queryset = Article.objects.filter(id_article__in=articles_ids)
        
        print("🎯 DÉBUT ANALYSE ABC API")
        
        # ✅ COPIER LA LOGIQUE COMPLÈTE DE admin.py
        # 1. Analyser la consommation des articles SÉLECTIONNÉS
        articles_avec_conso = []
        for article in queryset:
            conso = article.get_consommation_annuelle_quantite()
            # INCLURE TOUS LES ARTICLES, MÊME CEUX AVEC CONSOMMATION = 0
            articles_avec_conso.append((article, conso))
            print(f"📊 {article.nom_article}: {conso} pièces")
        
        if not articles_avec_conso:
            return Response({'error': "❌ Aucun article sélectionné"}, status=400)
        
        # 2. Réinitialiser à C seulement les articles sélectionnés
        queryset.update(classe_abc='C')
        
        repartition_classes = {'A': 0, 'B': 0, 'C': 0}
        details_articles = []
        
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
            repartition_classes = {'A': 1, 'B': 0, 'C': 0}
            details_articles = [{
                'id_article': article_A.id_article,
                'nom_article': article_A.nom_article, 
                'classe': 'A',
                'consommation': conso_A
            }]
            message = f"✅ 1 article classé: {article_A.nom_article} → A"
            
        elif len(articles_avec_conso) == 2:
            # 2 articles → A et B
            articles_avec_conso.sort(key=lambda x: x[1], reverse=True)
            
            article_A, conso_A = articles_avec_conso[0]
            article_A.classe_abc = 'A'
            article_A.save()
            
            article_B, conso_B = articles_avec_conso[1]
            article_B.classe_abc = 'B'
            article_B.save()
            
            Historique_Classification_ABC.objects.create(
                id_article=article_A,
                ancienne_classe='C',
                nouvelle_classe='A',
                date_changement=datetime.now().date()
            )
            Historique_Classification_ABC.objects.create(
                id_article=article_B,
                ancienne_classe='C',
                nouvelle_classe='B',
                date_changement=datetime.now().date()
            )
            
            repartition_classes = {'A': 1, 'B': 1, 'C': 0}
            details_articles = [
                {
                    'id_article': article_A.id_article,
                    'nom_article': article_A.nom_article,
                    'classe': 'A',
                    'consommation': conso_A
                },
                {
                    'id_article': article_B.id_article,
                    'nom_article': article_B.nom_article,
                    'classe': 'B', 
                    'consommation': conso_B
                }
            ]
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
                repartition_classes[classe] += 1
                details_articles.append({
                    'id_article': article.id_article,
                    'nom_article': article.nom_article,
                    'classe': classe,
                    'consommation': conso,
                    'pourcentage': round(pourcentage, 1) if pourcentage > 0 else 0
                })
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
        
        # ✅ RETOURNER LES VRAIS RÉSULTATS DÉTAILLÉS
        return Response({
            'success': True,
            'message': message,
            'articles_traites': len(articles_avec_conso),
            'repartition_classes': repartition_classes,
            'details_articles': details_articles
        })
        
    except Exception as e:
        print(f"❌ Erreur analyse ABC: {str(e)}")
        return Response({'error': f'Erreur lors de l\'analyse ABC: {str(e)}'}, status=500)
@api_view(['POST']) 
@permission_classes([IsAuthenticated])
def analyse_abc_detaille(request):
    """Retourne une analyse ABC détaillée (logique admin)"""
    try:
        articles_ids = request.data.get('articles', [])
        
        if articles_ids == 'all':
            queryset = Article.objects.all()
        else:
            queryset = Article.objects.filter(id_article__in=articles_ids)
        
        # Logique simplifiée pour commencer
        classes = {'A': 0, 'B': 0, 'C': 0}
        for article in queryset:
            classes[article.classe_abc] = classes.get(article.classe_abc, 0) + 1
        
        return Response({
            'total_articles': queryset.count(),
            'repartition_classes': classes,
            'articles_analyses': list(queryset.values('id_article', 'nom_article', 'classe_abc'))
        })
        
    except Exception as e:
        return Response({'error': str(e)}, status=500)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def comparaison_valorisation(request):
    """Compare les méthodes de valorisation (logique admin)"""
    try:
        articles_ids = request.data.get('articles', [])
        
        if articles_ids == 'all':
            queryset = Article.objects.all()
        else:
            queryset = Article.objects.filter(id_article__in=articles_ids)
        
        # Logique simplifiée pour commencer
        resultats = []
        for article in queryset:
            resultats.append({
                'id_article': article.id_article,
                'nom_article': article.nom_article,
                'methode_actuelle': article.methode_valorisation,
                'quantite_stock': article.quantite_stock_actuel(),
                'valeur_stock': float(article.valeur_stock_actuel()),
                'prix_unitaire': float(article.prix_unitaire)
            })
        
        return Response({
            'articles_analyses': len(resultats),
            'resultats': resultats
        })
        
    except Exception as e:
        return Response({'error': str(e)}, status=500)
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def test_valorisation_api(request):
    """API pour tester les méthodes de valorisation depuis le frontend"""
    try:
        from .methodes_valorisation import GestionnaireValorisation
        
        articles_ids = request.data.get('articles', [])
        quantite_test = request.data.get('quantite_test', 10)
        
        if articles_ids == 'all':
            queryset = Article.objects.all()
        else:
            queryset = Article.objects.filter(id_article__in=articles_ids)
        
        resultats_complets = {
            'articles_analyses': len(queryset),
            'resultats': []
        }
        
        for article in queryset:
            try:
                # Sauvegarder l'état original des lots
                lots_originaux = []
                for lot in Lot.objects.filter(id_article=article):
                    lots_originaux.append({
                        'lot': lot,
                        'quantite_origine': lot.quantite_restante
                    })
                
                # Lancer la comparaison des méthodes
                comparaison = GestionnaireValorisation.comparer_methodes(article, quantite_test)
                
                # Restaurer les quantités originales
                for lot_info in lots_originaux:
                    lot_info['lot'].quantite_restante = lot_info['quantite_origine']
                    lot_info['lot'].save()
                
                # Structurer les résultats comme attendu par le frontend
                resultats_complets['resultats'].append({
                    'id_article': article.id_article,
                    'nom_article': article.nom_article,
                    'methode_actuelle': article.methode_valorisation,
                    'quantite_stock': article.quantite_stock_actuel(),
                    'valeur_stock': float(article.valeur_stock_actuel()),
                    'prix_unitaire': float(article.prix_unitaire),
                    'comparaison': comparaison  # ← C'est ce que le frontend attend
                })
                
            except Exception as e:
                resultats_complets['resultats'].append({
                    'id_article': article.id_article,
                    'nom_article': article.nom_article,
                    'methode_actuelle': article.methode_valorisation,
                    'quantite_stock': article.quantite_stock_actuel(),
                    'valeur_stock': float(article.valeur_stock_actuel()),
                    'prix_unitaire': float(article.prix_unitaire),
                    'erreur': str(e)
                })
        
        return Response(resultats_complets)
        
    except Exception as e:
        return Response({'error': f'Erreur lors du test de valorisation: {str(e)}'}, status=500)    
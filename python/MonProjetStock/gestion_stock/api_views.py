from rest_framework import viewsets, status
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated, AllowAny
from django.db.models import Q, Sum, Avg, Count, F
from django.utils import timezone
from datetime import timedelta
from .models import *
from .serializers import *
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import authenticate
from django_filters.rest_framework import DjangoFilterBackend
from rest_framework import viewsets, filters
from .audit_mixin import AuditMixin

# ============= AUTHENTIFICATION ============= 

@api_view(['POST'])
@permission_classes([AllowAny])
def login(request):
    """
    Login pour React avec JWT
    POST /api/auth/login/
    Body: {"username": "...", "password": "..."}
    """
    print("🎯 FONCTION LOGIN APPELÉE!")
    username = request.data.get('username')
    password = request.data.get('password')
    print(f"🔐 Données reçues - username: '{username}', password: '{password}'")
    
    if not username or not password:
        print("❌ Données manquantes")
        return Response(
            {'error': 'Username et password requis'},
            status=status.HTTP_400_BAD_REQUEST
        )
    
    # Authentifier l'utilisateur
    print("🔐 Tentative d'authentification...")
    user = authenticate(username=username, password=password)
    print(f"🔐 Résultat authenticate: {user}")
    
    if user is None:
        print("❌ Authentification échouée")
        return Response(
            {'error': 'Identifiants invalides'},
            status=status.HTTP_401_UNAUTHORIZED
        )
    
    print(f"✅ Authentification réussie pour {user.username}")
    
    # 🔥 CRITIQUE : Générer les tokens JWT
    refresh = RefreshToken.for_user(user)
    access_token = str(refresh.access_token)
    
    print(f"✅ Token JWT généré: {access_token[:50]}...")
    
    # Déterminer le rôle de l'utilisateur
    if user.is_superuser:
        role = 'responsable'
    elif user.groups.filter(name='Magasinier').exists():
        role = 'magasinier'
    elif user.groups.filter(name='Auditeur').exists() or user.username == 'Responsable_Audit':
        role = 'responsable_audit'
    else:
        role = 'user'
    
    print("✅ Login JWT terminé avec succès")
    
    return Response({
        'success': True,
        'message': 'Connexion réussie',
        'access': access_token,
        'refresh': str(refresh),
        'user': {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'first_name': user.first_name,
            'last_name': user.last_name,
            'role': role
        }
    })

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def logout(request):
    """
    Déconnexion (invalider le token)
    POST /api/auth/logout/
    """
    try:
        refresh_token = request.data.get('refresh')
        if refresh_token:
            token = RefreshToken(refresh_token)
            token.blacklist()
        return Response({'message': 'Déconnexion réussie'})
    except Exception as e:
        return Response(
            {'error': str(e)},
            status=status.HTTP_400_BAD_REQUEST
        )


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def me(request):
    """
    Informations sur l'utilisateur connecté
    GET /api/auth/me/
    """
    user = request.user
    
    if user.is_superuser:
        role = 'responsable'
    elif user.groups.filter(name='Magasinier').exists():
        role = 'magasinier'
    elif user.groups.filter(name='Auditeur').exists() or user.username == 'Responsable_Audit':
        role = 'responsable_audit'
    else:
        role = 'user'
    
    return Response({
        'id': user.id,
        'username': user.username,
        'email': user.email,
        'first_name': user.first_name,
        'last_name': user.last_name,
        'role': role
    })


class ArticleViewSet(AuditMixin,viewsets.ModelViewSet):
    queryset = Article.objects.all()
    serializer_class = ArticleSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = super().get_queryset()
        
        famille = self.request.query_params.get('famille')
        if famille:
            queryset = queryset.filter(famille=famille)
            
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(nom_article__icontains=search) |
                Q(description__icontains=search)
            )
            
        return queryset
    
    @action(detail=False, methods=['get'])
    def stocks_faibles(self, request):
        articles = self.get_queryset().annotate(
            stock_actuel=Sum('stock__quantite_stockee')
        ).filter(stock_actuel__lte=F('seuil_securite'))
        
        serializer = self.get_serializer(articles, many=True)
        return Response(serializer.data)

class LotViewSet(AuditMixin,viewsets.ModelViewSet):
    queryset = Lot.objects.all()
    serializer_class = LotSerializer
    permission_classes = [IsAuthenticated]
    
    @action(detail=True, methods=['post'])
    def changer_statut(self, request, pk=None):
        lot = self.get_object()
        nouveau_statut = request.data.get('statut')
        
        if nouveau_statut in dict(Lot.STATUT_CHOICES):
            lot.statut = nouveau_statut
            lot.save()
            return Response({'statut': 'Statut mis à jour'})
        else:
            return Response(
                {'erreur': 'Statut invalide'}, 
                status=status.HTTP_400_BAD_REQUEST
            )

class EmplacementViewSet(AuditMixin,viewsets.ModelViewSet):
    queryset = Emplacement.objects.all()
    serializer_class = EmplacementSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = Emplacement.objects.select_related('id_article').all()
        
        # Filtre par zone physique
        zone = self.request.query_params.get('zone_physique')
        if zone:
            queryset = queryset.filter(zone_physique=zone)
            
        # Recherche par article ou emplacement
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(id_article__nom_article__icontains=search) |
                Q(etagere__icontains=search) |
                Q(zone_physique__icontains=search)
            )
            
        return queryset.order_by('zone_physique', 'rack', 'etagere')
    
    @action(detail=False, methods=['get'])
    def disponibles(self, request):
        """Emplacements avec capacité disponible"""
        emplacements = self.get_queryset().filter(
            capacite_actuelle__lt=F('capacite_max')
        )
        serializer = self.get_serializer(emplacements, many=True)
        return Response(serializer.data)
    
    @action(detail=False, methods=['get'])
    def statistiques(self, request):
        """Statistiques des emplacements"""
        total = self.get_queryset().count()
        occupation_moyenne = self.get_queryset().aggregate(
            avg=Avg(F('capacite_actuelle') / F('capacite_max') * 100)
        )['avg'] or 0
        
        par_zone = self.get_queryset().values('zone_physique').annotate(
            count=Count('id_emplacement'),
            occupation_moyenne=Avg(F('capacite_actuelle') / F('capacite_max') * 100)
        )
        
        return Response({
            'total_emplacements': total,
            'occupation_moyenne': round(occupation_moyenne, 1),
            'par_zone': list(par_zone)
        })


class MouvementEntreeViewSet(AuditMixin,viewsets.ModelViewSet):
    queryset = Mouvement_Entree.objects.all()
    serializer_class = MouvementEntreeSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        # ✅ Optimisation avec select_related pour éviter les requêtes N+1
        queryset = Mouvement_Entree.objects.select_related(
            'id_article', 'id_lot'
        ).all()
        
        # Filtres avancés
        date_debut = self.request.query_params.get('date_debut')
        date_fin = self.request.query_params.get('date_fin')
        if date_debut and date_fin:
            queryset = queryset.filter(date_entree__range=[date_debut, date_fin])
            
        type_entree = self.request.query_params.get('type_entree')
        if type_entree:
            queryset = queryset.filter(type_entree=type_entree)
            
        # Recherche par nom d'article
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(id_article__nom_article__icontains=search) |
                Q(documents_reglementaires__icontains=search)
            )
            
        return queryset.order_by('-date_entree', '-id_entree')
    
    def perform_create(self, serializer):
        """Validation et logique métier pour la création"""
        mouvement = serializer.validated_data
        
        # ✅ Vérifier que le lot appartient bien à l'article
        if mouvement['id_lot'].id_article != mouvement['id_article']:
            raise serializers.ValidationError(
                "Le lot sélectionné n'appartient pas à l'article choisi"
            )
        
        # ✅ Mettre à jour la quantité restante du lot
        lot = mouvement['id_lot']
        lot.quantite_restante += 1
        lot.save()
        
        serializer.save()
    
    def perform_update(self, serializer):
        """Logique métier pour la modification"""
        mouvement = serializer.save()
        return mouvement
    
    def perform_destroy(self, instance):
        """Logique métier pour la suppression"""
        lot = instance.id_lot
        lot.save()
        super().perform_destroy(instance)
    
    @action(detail=False, methods=['get'])
    def statistiques(self, request):
        """Statistiques des mouvements d'entrée"""
        queryset = self.get_queryset()
        
        total_entrees = queryset.count()
        
        # Entrées par type
        par_type = list(queryset.values('type_entree').annotate(
            count=Count('id_entree'),
            total=Count('id_entree')
        ))
        
        # Entrées des 30 derniers jours
        trente_jours = timezone.now().date() - timedelta(days=30)
        entrees_recentes = queryset.filter(date_entree__gte=trente_jours).count()
        
        # Articles les plus entrants
        articles_populaires = list(queryset.values(
            'id_article__nom_article'
        ).annotate(
            count=Count('id_entree')
        ).order_by('-count')[:5])
        
        return Response({
            'total_entrees': total_entrees,
            'entrees_recentes_30j': entrees_recentes,
            'par_type': par_type,
            'articles_populaires': articles_populaires
        })
    
    @action(detail=False, methods=['get'])
    def par_periode(self, request):
        """Entrées groupées par période (pour graphiques)"""
        periode = request.query_params.get('periode', 'mensuelle')
        
        queryset = self.get_queryset()
        
        if periode == 'mensuelle':
            # Group by month
            entrees_par_mois = list(queryset.extra(
                {'mois': "EXTRACT(month FROM date_entree)"}
            ).values('mois').annotate(
                count=Count('id_entree')
            ).order_by('mois'))
            
            return Response({
                'periode': 'mensuelle',
                'data': entrees_par_mois
            })
            
        elif periode == 'hebdomadaire':
            # Group by week
            entrees_par_semaine = list(queryset.extra(
                {'semaine': "EXTRACT(week FROM date_entree)"}
            ).values('semaine').annotate(
                count=Count('id_entree')
            ).order_by('semaine'))
            
            return Response({
                'periode': 'hebdomadaire', 
                'data': entrees_par_semaine
            })
        
        return Response({
            'periode': periode,
            'data': []
        })

class InventaireViewSet(AuditMixin, viewsets.ModelViewSet):
    queryset = Inventaire.objects.all().prefetch_related('articles_a_inventorier')
    serializer_class = InventaireSerializer
    permission_classes = [IsAuthenticated]
    
    def perform_create(self, serializer):
        try:
            responsable_audit = Utilisateur.objects.get(role='Responsable_Audit')
            serializer.save(id_responsable=responsable_audit)
        except Utilisateur.DoesNotExist:
            serializer.save(id_responsable=self.request.user)
        
class ComptageViewSet(AuditMixin,viewsets.ModelViewSet):
    queryset = Comptage.objects.all()
    serializer_class = ComptageSerializer
    permission_classes = [AllowAny]
    
class AlerteAutomatiqueViewSet(AuditMixin,viewsets.ReadOnlyModelViewSet):
    serializer_class = AlerteAutomatiqueSerializer
    filter_backends = [filters.SearchFilter, filters.OrderingFilter]
    search_fields = ['nom_article', 'famille']
    ordering_fields = ['nom_article', 'date_peremption']
    permission_classes = [AllowAny]
    
    def get_queryset(self):
        queryset = Article.objects.all()
        
        # Filtrer par criticité si fourni
        criticite = self.request.query_params.get('criticite', None)
        if criticite:
            articles_filtres = []
            for article in queryset:
                priorite = article.get_priorite_alerte()
                if (criticite == 'urgente' and priorite == 1) or \
                   (criticite == 'moyenne' and priorite == 2) or \
                   (criticite == 'faible' and priorite == 3) or \
                   (criticite == 'normale' and priorite == 4):
                    articles_filtres.append(article)
            return articles_filtres
        
        return queryset

    @action(detail=False, methods=['get'])
    def stats(self, request):
        queryset = Article.objects.all()
        
        total_alertes = 0
        alertes_urgentes = 0
        alertes_moyennes = 0
        alertes_faibles = 0
        
        for article in queryset:
            if article.quantite_stock_actuel() < article.seuil_securite:
                total_alertes += 1
                priorite = article.get_priorite_alerte()
                if priorite == 1:
                    alertes_urgentes += 1
                elif priorite == 2:
                    alertes_moyennes += 1
                elif priorite == 3:
                    alertes_faibles += 1
        
        return Response({
            'total_alertes': total_alertes,
            'alertes_urgentes': alertes_urgentes,
            'alertes_moyennes': alertes_moyennes,
            'alertes_faibles': alertes_faibles,
            'total_articles': len(queryset)
        })

class MouvementSortieExterneViewSet(AuditMixin,viewsets.ModelViewSet):
    """
    ViewSet pour les sorties externes (Mouvement_Sortie_externe)
    """
    queryset = Mouvement_Sortie_externe.objects.all()
    serializer_class = MouvementSortieExterneSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        queryset = Mouvement_Sortie_externe.objects.select_related('id_article', 'id_lot').all()
        
        # Filtres
        date_debut = self.request.query_params.get('date_debut')
        date_fin = self.request.query_params.get('date_fin')
        if date_debut and date_fin:
            queryset = queryset.filter(date_sortie__range=[date_debut, date_fin])
            
        type_sortie = self.request.query_params.get('type_sortie')
        if type_sortie:
            queryset = queryset.filter(type_sortie=type_sortie)
            
        search = self.request.query_params.get('search')
        if search:
            queryset = queryset.filter(
                Q(id_article__nom_article__icontains=search)
            )
            
        return queryset.order_by('-date_sortie', '-id_sortie_externe')
    
    def perform_create(self, serializer):
        """Validation et mise à jour du stock"""
        mouvement = serializer.validated_data
        lot = mouvement['id_lot']
        quantite_demandee = mouvement['quantite_sortie']
        
        if quantite_demandee > lot.quantite_restante:
            raise serializers.ValidationError(
                f"Stock insuffisant. Disponible: {lot.quantite_restante}, Demandé: {quantite_demandee}"
            )
        
        # Mettre à jour le lot
        lot.quantite_restante -= quantite_demandee
        lot.save()
        
        serializer.save()
    
    @action(detail=False, methods=['get'])
    def statistiques(self, request):
        """Statistiques des sorties externes"""
        queryset = self.get_queryset()
        
        total_sorties = queryset.count()
        quantite_totale = queryset.aggregate(total=Sum('quantite_sortie'))['total'] or 0
        
        return Response({
            'total_sorties': total_sorties,
            'quantite_totale': quantite_totale,
            'par_type': list(queryset.values('type_sortie').annotate(
                count=Count('id_sortie_externe'),
                quantite=Sum('quantite_sortie')
            ))
        })


class DepreciationViewSet(AuditMixin,viewsets.ModelViewSet):
    queryset = Depreciation.objects.all()
    serializer_class = DepreciationSerializer
    permission_classes = [IsAuthenticated]



class HistoriqueClassificationABCViewSet(AuditMixin,viewsets.ModelViewSet):
    queryset = Historique_Classification_ABC.objects.all()
    serializer_class = HistoriqueClassificationABCSerializer
    permission_classes = [IsAuthenticated]

class HistoriqueActionViewSet(viewsets.ReadOnlyModelViewSet):
    """ViewSet pour consulter toutes les actions de l'application."""
    queryset = HistoriqueAction.objects.all().order_by('-date_action')
    serializer_class = HistoriqueActionSerializer
    permission_classes = [IsAuthenticated]
        
# KPIs et Rapports
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def kpi_dashboard(request):
    total_articles = Article.objects.count()
    total_stock_valeur = sum(article.valeur_stock_actuel() for article in Article.objects.all())
    total_lots = Lot.objects.count()
    
    data = {
        'total_articles': total_articles,
        'total_stock_valeur': float(total_stock_valeur),
        'total_lots': total_lots,
    }
    return Response(data)

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analyse_abc(request):
    date_debut = timezone.now().date() - timedelta(days=365)
    
    # Calculer la consommation par article
    articles_consommation = []
    for article in Article.objects.all():
        consommation = Mouvement_Sortie_externe.objects.filter(
            id_article=article,
            date_sortie__gte=date_debut
        ).aggregate(total=Sum('quantite_sortie'))['total'] or 0
        
        if consommation > 0:
            articles_consommation.append({
                'article': article,
                'consommation': consommation
            })
    
    # Trier par consommation décroissante
    articles_consommation.sort(key=lambda x: x['consommation'], reverse=True)
    
    total_consommation = sum(item['consommation'] for item in articles_consommation)
    
    resultats = []
    cumul = 0
    
    for item in articles_consommation:
        pourcentage = (item['consommation'] / total_consommation) * 100
        cumul += pourcentage
        
        if cumul <= 80:
            classe = 'A'
        elif cumul <= 95:
            classe = 'B'
        else:
            classe = 'C'
            
        resultats.append({
            'article_id': item['article'].id_article,
            'article_nom': item['article'].nom_article,
            'consommation': item['consommation'],
            'pourcentage': round(pourcentage, 2),
            'pourcentage_cumule': round(cumul, 2),
            'classe_abc': classe
        })
    
    return Response(resultats)

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def affecter_zone_abc(request):
    try:
        return Response({'statut': 'Affectation ABC terminée'})
    except Exception as e:
        return Response(
            {'erreur': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def generer_alertes(request):
    try:
        return Response({'statut': 'Alertes générées'})
    except Exception as e:
        return Response(
            {'erreur': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

class MouvementSortieViewSet(viewsets.ModelViewSet):
    """
    ViewSet pour les sorties internes (Mouvement_Sortie)
    """
    queryset = Mouvement_Sortie.objects.all()
    serializer_class = MouvementSortieSerializer
    permission_classes = [IsAuthenticated]
    
    def get_queryset(self):
        # Optimisez avec select_related pour éviter les requêtes N+1
        queryset = Mouvement_Sortie.objects.select_related('id_article', 'id_lot').all()
        
        # Filtres optionnels
        article_id = self.request.query_params.get('article_id')
        if article_id:
            queryset = queryset.filter(id_article_id=article_id)
            
        type_sortie = self.request.query_params.get('type_sortie')
        if type_sortie:
            queryset = queryset.filter(type_sortie=type_sortie)
            
        return queryset

# ============ VALORISATION FIFO ============

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def valorisation_fifo(request):
    """
    Calcul de la valorisation FIFO pour tous les articles
    """
    try:
        # Simulation du calcul FIFO - à adapter avec votre logique métier
        articles_fifo = []
        for article in Article.objects.all():
            # Calcul basique de la valeur FIFO (premier lot entré, premier sorti)
            lots = Lot.objects.filter(
                id_article=article, 
                quantite_restante__gt=0
            ).order_by('date_entree')
            
            valeur_fifo = 0
            lots_fifo = []
            
            for lot in lots:
                valeur_lot = lot.quantite_restante * lot.cout_unitaire
                valeur_fifo += valeur_lot
                lots_fifo.append({
                    'lot_id': lot.id_lot,
                    'quantite_restante': lot.quantite_restante,
                    'cout_unitaire': float(lot.cout_unitaire),
                    'date_entree': lot.date_entree,
                    'valeur_lot': float(valeur_lot)
                })
            
            # Calcul CMP (Coût Moyen Pondéré)
            total_quantite = article.quantite_stock_actuel()
            total_valeur = article.valeur_stock_actuel()
            cout_moyen = total_valeur / total_quantite if total_quantite > 0 else 0
            
            articles_fifo.append({
                'article_id': article.id_article,
                'article_nom': article.nom_article,
                'famille': article.famille,
                'stock_actuel': total_quantite,
                'valeur_fifo': float(valeur_fifo),
                'valeur_cmp': float(total_valeur),
                'cout_moyen_pondere': float(cout_moyen),
                'methode_valorisation': article.methode_valorisation,
                'lots_fifo': lots_fifo
            })
        
        return Response(articles_fifo)
        
    except Exception as e:
        return Response(
            {'erreur': f'Erreur calcul FIFO: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def comparaison_valorisation(request):
    """
    Comparaison entre FIFO, CMP
    """
    try:
        articles_data = []
        for article in Article.objects.all():
            # Valeur FIFO
            lots = Lot.objects.filter(id_article=article, quantite_restante__gt=0).order_by('date_entree')
            valeur_fifo = sum(lot.quantite_restante * lot.cout_unitaire for lot in lots)
            
            # Valeur CMP (stock actuel)
            valeur_cmp = article.valeur_stock_actuel()
            
            difference = valeur_fifo - valeur_cmp
            pourcentage_difference = (difference / valeur_cmp * 100) if valeur_cmp > 0 else 0
            
            articles_data.append({
                'article_id': article.id_article,
                'article_nom': article.nom_article,
                'stock_actuel': article.quantite_stock_actuel(),
                'valeur_fifo': float(valeur_fifo),
                'valeur_cmp': float(valeur_cmp),
                'difference': float(difference),
                'pourcentage_difference': float(pourcentage_difference)
            })
        
        return Response(articles_data)
        
    except Exception as e:
        return Response(
            {'erreur': f'Erreur comparaison: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

# ============ ANALYSE ABC DÉTAILLÉE ============

@api_view(['GET'])
@permission_classes([IsAuthenticated])
def analyse_abc_detaille(request):
    """
    Analyse ABC détaillée avec consommation annuelle
    """
    try:
        date_debut = timezone.now().date() - timedelta(days=365)
        
        articles_analyse = []
        for article in Article.objects.all():
            consommation_quantite = article.get_consommation_annuelle_quantite()
            consommation_valeur = article.get_consommation_annuelle_valeur()
            stock_actuel = article.quantite_stock_actuel()
            valeur_stock = article.valeur_stock_actuel()
            
            articles_analyse.append({
                'article': article,
                'consommation_quantite': consommation_quantite,
                'consommation_valeur': float(consommation_valeur),
                'stock_actuel': stock_actuel,
                'valeur_stock': float(valeur_stock),
                'rotation_stock': consommation_quantite / stock_actuel if stock_actuel > 0 else 0
            })
        
        # Filtrer les articles avec consommation
        articles_avec_consommation = [a for a in articles_analyse if a['consommation_valeur'] > 0]
        articles_avec_consommation.sort(key=lambda x: x['consommation_valeur'], reverse=True)
        
        total_consommation_valeur = sum(item['consommation_valeur'] for item in articles_avec_consommation)
        
        resultats = []
        cumul_valeur = 0
        
        for item in articles_avec_consommation:
            pourcentage_valeur = (item['consommation_valeur'] / total_consommation_valeur) * 100
            cumul_valeur += pourcentage_valeur
            
            if cumul_valeur <= 80:
                classe_calculee = 'A'
            elif cumul_valeur <= 95:
                classe_calculee = 'B'
            else:
                classe_calculee = 'C'
                
            resultats.append({
                'article_id': item['article'].id_article,
                'article_nom': item['article'].nom_article,
                'famille': item['article'].famille,
                'classe_actuelle': item['article'].classe_abc,
                'classe_calculee': classe_calculee,
                'consommation_quantite': item['consommation_quantite'],
                'consommation_valeur': item['consommation_valeur'],
                'stock_actuel': item['stock_actuel'],
                'valeur_stock': item['valeur_stock'],
                'rotation_stock': round(item['rotation_stock'], 2),
                'pourcentage_valeur': round(pourcentage_valeur, 2),
                'pourcentage_cumule_valeur': round(cumul_valeur, 2),
                'doit_etre_reclasse': item['article'].classe_abc != classe_calculee
            })
        
        # Statistiques
        stats = {
            'total_articles': len(resultats),
            'total_consommation_valeur': total_consommation_valeur,
            'articles_classe_a': len([r for r in resultats if r['classe_calculee'] == 'A']),
            'articles_classe_b': len([r for r in resultats if r['classe_calculee'] == 'B']),
            'articles_classe_c': len([r for r in resultats if r['classe_calculee'] == 'C']),
            'articles_a_reclasser': len([r for r in resultats if r['doit_etre_reclasse']])
        }
        
        return Response({
            'statistiques': stats,
            'analyse': resultats
        })
        
    except Exception as e:
        return Response(
            {'erreur': f'Erreur analyse ABC: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )

@api_view(['POST'])
@permission_classes([IsAuthenticated])
def appliquer_classement_abc(request):
    """
    Appliquer le nouveau classement ABC
    """
    try:
        modifications = request.data
        changes_applied = []
        
        for modif in modifications:
            article = Article.objects.get(id_article=modif['article_id'])
            ancienne_classe = article.classe_abc
            nouvelle_classe = modif['nouvelle_classe']
            
            if ancienne_classe != nouvelle_classe:
                # Historique
                Historique_Classification_ABC.objects.create(
                    id_article=article,
                    ancienne_classe=ancienne_classe,
                    nouvelle_classe=nouvelle_classe,
                    date_changement=timezone.now().date()
                )
                
                # Mise à jour
                article.classe_abc = nouvelle_classe
                article.save()
                
                changes_applied.append({
                    'article_id': article.id_article,
                    'article_nom': article.nom_article,
                    'ancienne_classe': ancienne_classe,
                    'nouvelle_classe': nouvelle_classe
                })
        
        return Response({
            'message': f'{len(changes_applied)} articles reclassés avec succès',
            'modifications': changes_applied
        })
        
    except Exception as e:
        return Response(
            {'erreur': str(e)},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    
@api_view(['POST'])
@permission_classes([IsAuthenticated])
def simuler_sortie_fifo(request):
    """
    Simule une sortie FIFO et retourne le coût calculé
    POST /api/simuler-sortie-fifo/
    {
        "article_id": 1,
        "quantite": 10
    }
    """
    try:
        article_id = request.data.get('article_id')
        quantite = request.data.get('quantite', 0)
        
        if not article_id or quantite <= 0:
            return Response(
                {'erreur': 'Article ID et quantité positive requis'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        article = Article.objects.get(id_article=article_id)
        stock_disponible = article.quantite_stock_actuel()
        
        if quantite > stock_disponible:
            return Response(
                {'erreur': f'Stock insuffisant. Disponible: {stock_disponible}, Demandé: {quantite}'},
                status=status.HTTP_400_BAD_REQUEST
            )
        
        # Simulation FIFO
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        ).order_by('date_entree')
        
        cout_fifo = 0
        quantite_restante = quantite
        lots_utilises = []
        
        for lot in lots:
            if quantite_restante <= 0:
                break
                
            quantite_a_prelever = min(quantite_restante, lot.quantite_restante)
            cout_lot = quantite_a_prelever * lot.cout_unitaire
            cout_fifo += cout_lot
            
            lots_utilises.append({
                'lot_id': lot.id_lot,
                'quantite_prelevee': quantite_a_prelever,
                'cout_unitaire': float(lot.cout_unitaire),
                'cout_total_lot': float(cout_lot),
                'date_entree': lot.date_entree.strftime('%d/%m/%Y'),
                'quantite_restante_apres': lot.quantite_restante - quantite_a_prelever
            })
            
            quantite_restante -= quantite_a_prelever
        
        # Calcul CMP pour comparaison
        valeur_stock = article.valeur_stock_actuel()
        cout_cmp = quantite * (valeur_stock / stock_disponible) if stock_disponible > 0 else 0
        
        difference = cout_fifo - cout_cmp
        pourcentage_difference = (difference / cout_cmp * 100) if cout_cmp > 0 else 0
        
        return Response({
            'article_id': article_id,
            'article_nom': article.nom_article,
            'quantite_demandee': quantite,
            'stock_disponible': stock_disponible,
            'cout_fifo': float(cout_fifo),
            'cout_cmp': float(cout_cmp),
            'difference_cout': float(difference),
            'pourcentage_difference': float(pourcentage_difference),
            'lots_utilises': lots_utilises,
            'economie_ou_surcout': 'Économie' if cout_fifo < cout_cmp else 'Surcoût',
            'reste_a_prelever': quantite_restante
        })
        
    except Article.DoesNotExist:
        return Response(
            {'erreur': 'Article non trouvé'},
            status=status.HTTP_404_NOT_FOUND
        )
    except Exception as e:
        return Response(
            {'erreur': f'Erreur simulation: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
    
@api_view(['GET'])
@permission_classes([IsAuthenticated])
def export_alertes_excel(request):
    """
    Exporte les alertes automatiques en format Excel
    """
    try:
        import pandas as pd
        from django.http import HttpResponse
        from datetime import datetime, date
        from django.db.models import Q
        
        # Récupérer les paramètres
        search = request.GET.get('search', '')
        
        # Récupérer les articles
        articles = Article.objects.all()
        
        # Appliquer les filtres
        if search:
            articles = articles.filter(
                Q(nom_article__icontains=search) |
                Q(description__icontains=search) |
                Q(famille__icontains=search)
            )
        
        # Fonction pour récupérer la zone affectée
        def get_zone_affectee(article):
            emplacement = Emplacement.objects.filter(id_article=article).first()
            if emplacement:
                return f"{emplacement.zone_physique} (R{emplacement.rack} E{emplacement.etagere})"
            return "Non affecté"
        
        # Fonction pour calculer les jours restants (comme dans AlerteAutomatique)
        def get_jours_restants(article):
            if not article.date_peremption:
                return "N/A"
            
            aujourdhui = date.today()
            jours_restants = (article.date_peremption - aujourdhui).days
            
            if jours_restants < 0:
                return f"❌ Périmé depuis {abs(jours_restants)} jours"
            elif jours_restants == 0:
                return "⚠️ Expire aujourd'hui"
            elif jours_restants <= 20:
                return f"🔴 {jours_restants} jours"
            elif jours_restants <= 60:
                return f"🟠 {jours_restants} jours"
            else:
                return f"🟡 {jours_restants} jours"
        
        # Fonction pour calculer la criticité (comme dans AlerteAutomatique)
        def get_criticite_alerte(article):
            quantite_totale = article.quantite_stock_actuel()
            
            # 🔴 URGENT : Stock < Sécurité OU Péremption < 20j
            if quantite_totale < article.seuil_securite:
                return "🔴 CRITIQUE URGENTE"
            
            if article.date_peremption:
                jours_restants = (article.date_peremption - date.today()).days
                if jours_restants < 20:
                    return "🔴 CRITIQUE URGENTE"
            
            # 🟠 MOYEN : Stock ≥ Sécurité ET Péremption 20-60j
            if article.date_peremption:
                jours_restants = (article.date_peremption - date.today()).days
                if 20 <= jours_restants <= 60:
                    return "🟠 MOYENNE"
            
            # ✅ NORMAL : Stock ≥ Sécurité ET Péremption > 60j
            return "✅ NORMALE"
        
        # Fonction pour les détails d'alerte (comme dans AlerteAutomatique)
        def get_details_alerte(article):
            quantite_totale = article.quantite_stock_actuel()
            details = []
            
            # Logique stock
            if quantite_totale <= 0:
                details.append("🔴 Rupture totale de stock")
            elif quantite_totale < article.seuil_securite:
                details.append("🔴 Stock inférieur au seuil de sécurité")
            else:
                details.append("🟢 Stock suffisant")
            
            # Logique péremption
            if article.date_peremption:
                jours_restants = (article.date_peremption - date.today()).days
                if jours_restants < 0:
                    details.append("❌ Article périmé")
                elif jours_restants <= 20:
                    details.append(f"🔴 Péremption dans {jours_restants} jours")
                elif jours_restants <= 60:
                    details.append(f"🟠 Péremption dans {jours_restants} jours")
                else:
                    details.append(f"🟡 Péremption dans {jours_restants} jours")
            
            return " | ".join(details)
        
        # Préparer les données
        data = []
        for article in articles:
            data.append({
                'Article': article.nom_article,
                'Stock Actuel': article.quantite_stock_actuel(),
                'Seuil Sécurité': article.seuil_securite,
                'Jours Restants': get_jours_restants(article),
                'Date Péremption': article.date_peremption.strftime('%d/%m/%Y') if article.date_peremption else 'N/A',
                'Criticité': get_criticite_alerte(article),
                'Détails Alerte': get_details_alerte(article),
                'Zone Affectée': get_zone_affectee(article),
                'Famille': article.get_famille_display(),
            })
        
        # Créer le DataFrame
        df = pd.DataFrame(data)
        
        # Créer la réponse Excel
        response = HttpResponse(
            content_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
        )
        
        date_export = datetime.now().strftime("%Y%m%d_%H%M")
        response['Content-Disposition'] = f'attachment; filename="alertes_export_{date_export}.xlsx"'
        
        # Écrire dans Excel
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
        return Response(
            {'error': f'Erreur lors de l\'export Excel: {str(e)}'},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR
        )
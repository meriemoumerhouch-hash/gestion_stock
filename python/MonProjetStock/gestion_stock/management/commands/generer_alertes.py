from django.core.management.base import BaseCommand
from datetime import date, timedelta
from gestion_stock.models import Article, Lot, Emplacement, Alerte

class Command(BaseCommand):
    help = 'Génère automatiquement les alertes quotidiennes'

    def handle(self, *args, **kwargs):
        aujourdhui = date.today()
        alertes_creees = 0
        
        self.stdout.write("🔍 Génération des alertes automatiques...")
        
        # 1. ALERTES STOCK MINIMUM
        self.stdout.write("\n📦 Vérification des stocks minimums...")
        
        articles_stock_min = []
        for article in Article.objects.all():
            stock_actuel = article.quantite_stock_actuel()
            if stock_actuel <= article.seuil_securite:
                articles_stock_min.append(article)
        
        self.stdout.write(f"  📊 {len(articles_stock_min)} articles en stock minimum trouvés")
        
        for article in articles_stock_min:
            stock_actuel = article.quantite_stock_actuel()
            seuil = article.seuil_securite
            
            self.stdout.write(f"  🔍 Vérification: {article.nom_article} - Stock: {stock_actuel}, Seuil: {seuil}")
            
            # Vérifier si l'alerte existe déjà aujourd'hui
            alerte_existe = Alerte.objects.filter(
                id_article=article,
                type_alerte='stock minimum',
                date_alerte=aujourdhui
            ).exists()
            
            if not alerte_existe:
                Alerte.objects.create(
                    id_article=article,
                    type_alerte='stock minimum',
                    date_alerte=aujourdhui,
                    statut_alerte='urgent'
                )
                alertes_creees += 1
                self.stdout.write(f"  ⚠️ Alerte créée: {article.nom_article} (Stock: {stock_actuel} ≤ Seuil: {seuil})")
            else:
                self.stdout.write(f"  ✅ Alerte déjà existante pour: {article.nom_article}")
        
     
             # 2. ALERTES PÉREMPTION - ADAPTÉ À VOTRE ADMIN
        self.stdout.write("\n📅 Vérification des péremptions...")
        
        lots_peremption = Lot.objects.filter(
            date_peremption__lte=aujourdhui + timedelta(days=30),
            date_peremption__gt=aujourdhui
        )
        
        self.stdout.write(f"  📊 {lots_peremption.count()} lots en péremption trouvés")
        
        for lot in lots_peremption:
            jours_restants = (lot.date_peremption - aujourdhui).days
            statut = 'urgent' if jours_restants <= 7 else 'non urgent'
            
            # Vérifier si une alerte péremption existe déjà pour cet article aujourd'hui
            alerte_existe = Alerte.objects.filter(
                id_article=lot.id_article,
                type_alerte='péremption',
                date_alerte=aujourdhui
            ).exists()
            
            if not alerte_existe:
                # ✅ CRÉATION SIMPLE - compatible avec votre admin
                alerte = Alerte.objects.create(
                    id_article=lot.id_article,
                    type_alerte='péremption',  # Type simple
                    date_alerte=aujourdhui,
                    statut_alerte=statut
                    # id_emplacement est laissé NULL (blank=True, null=True dans votre modèle)
                )
                alertes_creees += 1
                self.stdout.write(f"  ✅ Alerte PÉREMPTION créée: {lot.id_article.nom_article} - {jours_restants}j - {statut}")
                self.stdout.write(f"     ID Alerte: {alerte.id_alerte}, Article: {alerte.id_article.nom_article}")
            else:
                self.stdout.write(f"  ⏩ Alerte péremption déjà existante pour: {lot.id_article.nom_article}")
        
        # RAPPORT DÉTAILLÉ
        self.stdout.write(f"\n📊 RAPPORT FINAL:")
        self.stdout.write(f"  Nouvelles alertes créées: {alertes_creees}")
        
        # Compter les alertes par type dans la base
        alertes_stock = Alerte.objects.filter(type_alerte='stock minimum', date_alerte=aujourdhui).count()
        alertes_peremption = Alerte.objects.filter(type_alerte='péremption', date_alerte=aujourdhui).count()
        
        self.stdout.write(f"  Alertes stock minimum aujourd'hui: {alertes_stock}")
        self.stdout.write(f"  Alertes péremption aujourd'hui: {alertes_peremption}")
        self.stdout.write(f"  Total alertes aujourd'hui: {Alerte.objects.filter(date_alerte=aujourdhui).count()}")
        
        self.stdout.write(self.style.SUCCESS(f"\n🎉 Génération d'alertes terminée avec succès !"))
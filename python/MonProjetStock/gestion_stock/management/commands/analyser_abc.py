from django.core.management.base import BaseCommand
from gestion_stock.models import GestionnaireStock, Article  # AJOUTEZ Article ici

class Command(BaseCommand):
    help = 'Analyse ABC par consommation et affecte les zones physiques'

    def add_arguments(self, parser):
        parser.add_argument(
            '--type',
            type=str,
            choices=['quantite', 'valeur'],
            default='quantite',
            help='Type d\'analyse: quantite (pièces) ou valeur (€)'
        )

    def handle(self, *args, **options):
        analyse_type = options['type']
        use_quantite = (analyse_type == 'quantite')
        
        self.stdout.write(f'Début de l\'analyse ABC par {analyse_type}...')
        
        # Analyse ABC
        nb_articles = GestionnaireStock.analyser_abc_par_consommation(use_quantite=use_quantite)
        self.stdout.write(
            self.style.SUCCESS(f'✅ Analyse ABC ({analyse_type}) terminée pour {nb_articles} articles')
        )
        
        # Affectation aux zones physiques
        nb_affectes = GestionnaireStock.affecter_zones_physiques_abc()
        self.stdout.write(
            self.style.SUCCESS(f'✅ Affectation de {nb_affectes} articles aux zones physiques')
        )
        
        # Rapport
        self.stdout.write('\n📊 RAPPORT ABC:')
        for classe in ['A', 'B', 'C']:
            articles = Article.objects.filter(classe_abc=classe)
            total_quantite = sum(a.get_consommation_annuelle_quantite() for a in articles)
            total_valeur = sum(a.get_consommation_annuelle_valeur() for a in articles)
            
            self.stdout.write(
                f"Classe {classe}: {len(articles)} articles | "
                f"Consommation: {total_quantite} pièces, {total_valeur:.2f} €"
            )
from django.db import models
from django.db.models import Sum, F
from .models import Lot, Article
from datetime import date

class MethodeFIFO:
    """First-In, First-Out - Premier Entré, Premier Sorti"""
    
    @staticmethod
    def calculer_cout_sortie(article, quantite_demandee):
        """
        Calcule le coût selon FIFO - prend les lots les plus anciens en premier
        """
        # Récupérer les lots disponibles triés par date d'entrée (plus ancien d'abord)
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        ).order_by('date_entree')
        
        cout_total = 0
        quantite_restante = quantite_demandee
        
        for lot in lots:
            if quantite_restante <= 0:
                break
                
            # Prendre ce qu'il reste dans ce lot
            quantite_a_prelever = min(quantite_restante, lot.quantite_restante)
            cout_total += quantite_a_prelever * lot.cout_unitaire
            quantite_restante -= quantite_a_prelever
            
            # Mettre à jour le lot
            lot.quantite_restante -= quantite_a_prelever
            lot.save()
            
            print(f"FIFO: Prélevé {quantite_a_prelever} unités du lot {lot.id_lot} à {lot.cout_unitaire}€")
        
        if quantite_restante > 0:
            raise ValueError(f"Stock insuffisant pour {quantite_demandee} unités. Il manque {quantite_restante} unités.")
        
        return cout_total

    @staticmethod
    def calculer_valeur_stock(article):
        """Calcule la valeur du stock selon FIFO"""
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        ).order_by('date_entree')
        
        return sum(lot.quantite_restante * lot.cout_unitaire for lot in lots)


class MethodeLIFO:
    """Last-In, First-Out - Dernier Entré, Premier Sorti"""
    
    @staticmethod
    def calculer_cout_sortie(article, quantite_demandee):
        """
        Calcule le coût selon LIFO - prend les lots les plus récents en premier
        """
        # ✅ CORRECTION : Tri par DATE décroissante
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        ).order_by('-date_entree')  # ⭐ CHANGEMENT ICI!
        
        # Debug pour vérifier l'ordre
        print("🔍 DEBUG LIFO - Ordre des lots (plus récent d'abord):")
        for i, lot in enumerate(lots):
            print(f"   {i+1}. {lot.date_entree} - {lot.cout_unitaire}€ - Lot {lot.id_lot}")
        
        cout_total = 0
        quantite_restante = quantite_demandee
        
        for lot in lots:
            if quantite_restante <= 0:
                break
                
            quantite_a_prelever = min(quantite_restante, lot.quantite_restante)
            cout_total += quantite_a_prelever * lot.cout_unitaire
            quantite_restante -= quantite_a_prelever
            
            # Mettre à jour le lot
            lot.quantite_restante -= quantite_a_prelever
            lot.save()
            
            print(f"💰 LIFO PRÉLÈVE: {quantite_a_prelever} unités du lot {lot.id_lot} à {lot.cout_unitaire}€")
        
        if quantite_restante > 0:
            raise ValueError(f"Stock insuffisant pour {quantite_demandee} unités. Il manque {quantite_restante} unités.")
        
        return cout_total

    @staticmethod
    def calculer_valeur_stock(article):
        """Calcule la valeur du stock selon LIFO"""
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        )
        
        valeur_stock = sum(lot.quantite_restante * lot.cout_unitaire for lot in lots)
        return valeur_stock
class MethodeCMP:
    """Coût Moyen Pondéré"""
    
    @staticmethod
    def calculer_cout_moyen(article):
        """Calcule le coût moyen pondéré de tous les lots"""
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        )
        
        if not lots:
            return 0
        
        total_valeur = sum(lot.quantite_restante * lot.cout_unitaire for lot in lots)
        total_quantite = sum(lot.quantite_restante for lot in lots)
        
        return total_valeur / total_quantite if total_quantite > 0 else 0

    @staticmethod
    def calculer_cout_sortie(article, quantite_demandee):
        """
        Calcule le coût selon CMP - utilise le coût moyen
        """
        cout_moyen = MethodeCMP.calculer_cout_moyen(article)
        
        if cout_moyen == 0:
            raise ValueError("Aucun stock disponible pour cet article")
        
        # Pour CMP, on ne modifie pas les lots individuels
        # On utilise simplement le coût moyen
        cout_total = quantite_demandee * cout_moyen
        
        # Mais on doit quand même réduire le stock
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        ).order_by('date_entree')  # On prend quand même par ancienneté pour la réduction
        
        quantite_restante = quantite_demandee
        for lot in lots:
            if quantite_restante <= 0:
                break
                
            quantite_a_prelever = min(quantite_restante, lot.quantite_restante)
            quantite_restante -= quantite_a_prelever
            
            lot.quantite_restante -= quantite_a_prelever
            lot.save()
            
            print(f"CMP: Prélevé {quantite_a_prelever} unités du lot {lot.id_lot}")
        
        if quantite_restante > 0:
            raise ValueError(f"Stock insuffisant pour {quantite_demandee} unités. Il manque {quantite_restante} unités.")
        
        return cout_total

    @staticmethod
    def calculer_valeur_stock(article):
        """Calcule la valeur du stock selon CMP - CORRIGÉ"""
        lots = Lot.objects.filter(
            id_article=article,
            quantite_restante__gt=0
        )
        
        # CORRECTION : Ne pas appeler calculer_cout_moyen pour éviter la récursion
        total_valeur = sum(lot.quantite_restante * lot.cout_unitaire for lot in lots)
        return total_valeur

class GestionnaireValorisation:
    """Gestionnaire unifié pour les méthodes de valorisation"""
    
    @staticmethod
    def calculer_cout_sortie(article, quantite_demandee, methode=None):
        """
        Calcule le coût d'une sortie selon la méthode spécifiée
        """
        methode = methode or article.methode_valorisation
        
        if methode == 'FIFO':
            return MethodeFIFO.calculer_cout_sortie(article, quantite_demandee)
        elif methode == 'LIFO':
            return MethodeLIFO.calculer_cout_sortie(article, quantite_demandee)
        elif methode == 'CMP':
            return MethodeCMP.calculer_cout_sortie(article, quantite_demandee)
        else:
            raise ValueError(f"Méthode de valorisation '{methode}' non supportée")

    @staticmethod
    def comparer_methodes(article, quantite_test=10):
        """
        Compare les 3 méthodes pour un article donné
        """
        resultats = {}
        
        # Sauvegarder l'état actuel des quantités
        lots_originaux = []
        for lot in Lot.objects.filter(id_article=article):
            lots_originaux.append({
                'lot': lot,
                'quantite_origine': lot.quantite_restante
            })
        
        for methode in ['FIFO', 'LIFO', 'CMP']:
            try:
                cout = GestionnaireValorisation.calculer_cout_sortie(article, quantite_test, methode)
                valeur_stock = getattr(globals()[f'Methode{methode}'], 'calculer_valeur_stock')(article)
                
                resultats[methode] = {
                    'cout_total': cout,
                    'cout_unitaire': cout / quantite_test,
                    'valeur_stock': valeur_stock,
                    'success': True
                }
                
                # Restaurer les quantités originales pour le test suivant
                for lot_info in lots_originaux:
                    lot_info['lot'].quantite_restante = lot_info['quantite_origine']
                    lot_info['lot'].save()
                    
            except Exception as e:
                resultats[methode] = {
                    'error': str(e),
                    'success': False
                }
        
        return resultats

    @staticmethod
    def recommander_methode(article):
        """
        Recommande la meilleure méthode selon les caractéristiques de l'article
        """
        # Si l'article a une date de péremption → FIFO
        if article.date_peremption:
            return 'FIFO'
        
        # Analyser la volatilité des prix
        lots = Lot.objects.filter(id_article=article).order_by('date_entree')
        if len(lots) >= 2:
            variation_prix = (lots.last().cout_unitaire - lots.first().cout_unitaire) / lots.first().cout_unitaire
            if variation_prix > 0.15:  # Plus de 15% de variation
                return 'LIFO'  # Avantageux en période d'inflation
        
        # Par défaut → CMP pour la simplicité
        return 'CMP'
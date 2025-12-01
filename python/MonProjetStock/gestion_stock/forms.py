from django import forms
from .models import *

class ArticleForm(forms.ModelForm):
    class Meta:
        model = Article
        fields = '__all__'
        widgets = {
            'description': forms.Textarea(attrs={'rows': 3}),
            'code_barre': forms.TextInput(attrs={'placeholder': 'Scanner ou saisir le code barre'}),
        }

class LotForm(forms.ModelForm):
    class Meta:
        model = Lot
        fields = '__all__'
        widgets = {
            'date_fabrication': forms.DateInput(attrs={'type': 'date'}),
            'date_peremption': forms.DateInput(attrs={'type': 'date'}),
        }

class EmplacementForm(forms.ModelForm):
    class Meta:
        model = Emplacement
        fields = '__all__'
        widgets = {
            'capacite_max': forms.NumberInput(attrs={'min': 1}),
        }

class MouvementEntreeForm(forms.ModelForm):
    class Meta:
        model = Mouvement_Entree
        fields = '__all__'
        exclude = ['statut']
        widgets = {
            'date_entree': forms.DateTimeInput(attrs={'type': 'datetime-local'}),
        }

class MouvementSortieForm(forms.ModelForm):
    class Meta:
        model = Mouvement_Sortie
        fields = '__all__'
        exclude = ['statut']
        widgets = {
            'date_sortie': forms.DateTimeInput(attrs={'type': 'datetime-local'}),
        }

class InventaireForm(forms.ModelForm):
    class Meta:
        model = Inventaire
        fields = '__all__'
        exclude = ['responsable', 'statut']
        widgets = {
            'date_debut': forms.DateTimeInput(attrs={'type': 'datetime-local'}),
            'date_fin': forms.DateTimeInput(attrs={'type': 'datetime-local'}),
        }

class ComptageForm(forms.ModelForm):
    class Meta:
        model = Comptage
        fields = ['quantite_reel']


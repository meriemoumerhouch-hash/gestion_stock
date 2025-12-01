# gestion_stock/__init__.py
import json
from decimal import Decimal

# Sauvegarder la méthode originale
_original_default = json.JSONEncoder.default

# Nouvelle méthode qui gère les Decimal
def _new_default(self, obj):
    if isinstance(obj, Decimal):
        return float(obj)
    return _original_default(self, obj)

# Appliquer le patch
json.JSONEncoder.default = _new_default

print("✅ Patch Decimal JSON appliqué avec succès!")

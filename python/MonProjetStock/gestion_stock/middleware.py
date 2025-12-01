# gestion_stock/middleware.py
from .threadlocals import set_current_user

class UserMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response
    
    def __call__(self, request):
        # Stocker l'utilisateur connecté dans le thread
        set_current_user(request.user)
        response = self.get_response(request)
        return response
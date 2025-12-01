import React, { useState } from 'react';
import { authAPI } from '../../../services/api';
import './Login.css';

const Login = ({ onLogin }) => {
    const [formData, setFormData] = useState({
        username: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleChange = (e) => {
        setFormData({
            ...formData,
            [e.target.name]: e.target.value
        });
        setError(''); // Effacer l'erreur quand l'utilisateur tape
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        // Validation basique
        if (!formData.username.trim() || !formData.password.trim()) {
            setError('Veuillez remplir tous les champs');
            return;
        }

        setLoading(true);
        setError('');

        try {
            console.log('🔄 Tentative de connexion avec:', formData.username);
            
            const data = await authAPI.login(formData.username, formData.password);
            console.log('✅ Réponse reçue:', data);

            // Plusieurs formats de réponse possibles
            if (data.access) {
                console.log('🎉 Connexion réussie, token reçu');
                onLogin(data.user);
            } else if (data.success) {
                console.log('🎉 Connexion réussie (format success)');
                onLogin(data.user);
            } else {
                console.log('❌ Réponse inattendue:', data);
                setError(data.error || data.detail || 'Format de réponse inattendu');
            }
            
        } catch (err) {
            console.error('💥 Erreur attrapée:', err);
            
            // Meilleure gestion d'erreur
            if (err.response) {
                // Erreur HTTP avec réponse
                const errorData = err.response.data;
                console.log('📡 Données erreur:', errorData);
                
                setError(
                    errorData.error || 
                    errorData.detail || 
                    errorData.message || 
                    `Erreur ${err.response.status}: ${err.response.statusText}`
                );
            } else if (err.request) {
                // Pas de réponse du serveur
                console.log('🌐 Pas de réponse du serveur');
                setError('Impossible de contacter le serveur. Vérifiez que Django est démarré.');
            } else {
                // Autre erreur
                console.log('⚡ Autre erreur:', err.message);
                setError('Erreur inattendue: ' + err.message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="login-container">
            <div className="login-form">
                <h2>🔐 Connexion - Gestion de Stock</h2>
                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label>Nom d'utilisateur</label>
                        <input
                            type="text"
                            name="username"
                            value={formData.username}
                            onChange={handleChange}
                            required
                           
                            disabled={loading}
                        />
                    </div>
                    
                    <div className="form-group">
                        <label>Mot de passe</label>
                        <input
                            type="password"
                            name="password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                            disabled={loading}
                        />
                    </div>

                    {error && (
                        <div className="error-message">
                            ❌ {error}
                        </div>
                    )}

                    <button 
                        type="submit" 
                        disabled={loading}
                        className="login-btn"
                    >
                        {loading ? (
                            <>
                                <span className="spinner"></span>
                                Connexion...
                            </>
                        ) : (
                            'Se connecter'
                        )}
                    </button>

                    
                </form>
            </div>
        </div>
    );
};

export default Login;
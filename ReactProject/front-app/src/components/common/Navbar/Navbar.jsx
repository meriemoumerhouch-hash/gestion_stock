// common/Navbar/Navbar.js
import React from 'react';
import './Navbar.css';

const Navbar = ({ user, onLogout }) => {
    return (
        <nav className="navbar">
            <div className="navbar-brand">
                <h2>Application Gestion Stock</h2>
            </div>
            
            <div className="navbar-user">
                <span>👤 Connecté en tant que: <strong>{user?.name || user?.username || 'Utilisateur'}</strong></span>
                <span className="role-badge">
                    {user?.role || 'Responsable'}
                </span>
                <button onClick={onLogout} className="logout-btn">
                    🚪 Déconnexion
                </button>
            </div>
        </nav>
    );
};

export default Navbar;
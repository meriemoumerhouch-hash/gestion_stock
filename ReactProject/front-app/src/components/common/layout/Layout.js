import React, { useState } from 'react';
import Sidebar from '../common/Sidebar/Sidebar';
import Navbar from '../common/Navbar/Navbar';
import './Layout.css';

const Layout = ({ children, user, onLogout, activeSection, onSectionChange }) => {
    return (
        <div className="layout">
            <Sidebar 
                activeSection={activeSection} 
                onSectionChange={onSectionChange} 
            />
            <div className="layout-content">
                <Navbar user={user} onLogout={onLogout} />
                <main className="main-content">
                    {children}
                </main>
            </div>
        </div>
    );
};

export default Layout;
import React from 'react';
import { Outlet } from 'react-router-dom';
import CitizenSidebar from './CitizenSidebar';

const CitizenLayout: React.FC = () => {
    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
            <CitizenSidebar />
            <div className="flex-1 overflow-auto">
                <Outlet />
            </div>
        </div>
    );
};

export default CitizenLayout;

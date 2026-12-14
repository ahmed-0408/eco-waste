import React from 'react';
import { Outlet } from 'react-router-dom';
import DriverSidebar from './DriverSidebar';

const DriverLayout: React.FC = () => {
    return (
        <div className="flex h-screen bg-gray-50 dark:bg-gray-900 transition-colors">
            <DriverSidebar />
            <div className="flex-1 overflow-auto">
                <Outlet />
            </div>
        </div>
    );
};

export default DriverLayout;

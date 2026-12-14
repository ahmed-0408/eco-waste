import React from 'react';
import { AlertCircle } from 'lucide-react';
import { type WasteContainer } from '../services/api';

interface ContainerPinProps {
    container: WasteContainer;
    onClick?: () => void;
}

import { getContainerColor, getContainerIcon } from '../utils/containerHelpers';

const ContainerPin: React.FC<ContainerPinProps> = ({ container, onClick }) => {
    const colors = getContainerColor(container.fillLevel);
    const isCritical = container.fillLevel > 80;

    return (
        <div
            onClick={onClick}
            className={`
                relative group cursor-pointer transform transition-all duration-300 hover:scale-110
                flex flex-col items-center justify-center
            `}
        >
            {/* Pin Head */}
            <div className={`
                w-8 h-8 rounded-full ${colors.bg} border-2 border-white shadow-lg ${colors.shadow}
                flex items-center justify-center z-20 relative
                ${isCritical ? 'animate-pulse' : ''}
            `}>
                {isCritical ? <AlertCircle size={16} color="white" strokeWidth={3} /> : getContainerIcon(container.type)}
            </div>

            {/* Pin Point */}
            <div className={`
                w-0 h-0
                border-l-[6px] border-l-transparent
                border-r-[6px] border-r-transparent
                border-t-[8px] border-t-${colors.bg.replace('bg-', '')}
                -mt-1 z-10
            `}></div>

            {/* Pulse Effect for Critical */}
            {isCritical && (
                <div className="absolute w-full h-full bg-red-500 rounded-full opacity-75 animate-ping z-0"></div>
            )}
        </div>
    );
};

export default ContainerPin;

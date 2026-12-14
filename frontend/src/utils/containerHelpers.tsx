
import { Trash2, Leaf, Wine } from 'lucide-react';

export const getContainerColor = (fillLevel: number) => {
    if (fillLevel > 80) return { bg: 'bg-red-500', border: 'border-red-600', shadow: 'shadow-red-500/50', fill: '#ef4444', text: 'text-red-600', bgLight: 'bg-red-50' };
    if (fillLevel > 50) return { bg: 'bg-amber-500', border: 'border-amber-600', shadow: 'shadow-amber-500/50', fill: '#f59e0b', text: 'text-amber-600', bgLight: 'bg-amber-50' };
    return { bg: 'bg-emerald-500', border: 'border-emerald-600', shadow: 'shadow-emerald-500/50', fill: '#10b981', text: 'text-emerald-600', bgLight: 'bg-emerald-50' };
};

export const getContainerIcon = (type: string) => {
    switch (type) {
        case 'ORGANIC': return <Leaf size={14} color="white" strokeWidth={3} />;
        case 'PLASTIC': return <Trash2 size={14} color="white" strokeWidth={3} />;
        case 'GLASS': return <Wine size={14} color="white" strokeWidth={3} />;
        default: return <Trash2 size={14} color="white" strokeWidth={3} />;
    }
};

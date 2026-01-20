
import React from 'react';
import { X } from 'lucide-react';

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}> = ({ children, className = '', onClick }) => (
  <div 
    onClick={onClick} 
    className={`bg-white rounded-[2.5rem] shadow-sm p-4 transition-all duration-300 ${onClick ? 'active:scale-95 cursor-pointer hover:shadow-lg' : ''} ${className}`}
  >
    {children}
  </div>
);

export const ProgressBar: React.FC<{
  value: number;
  max: number;
  colorClass?: string;
}> = ({ value, max, colorClass = 'bg-rose-500' }) => {
  const percentage = Math.max(0, Math.min((value / (max || 1)) * 100, 100));
  return (
    <div className="h-2.5 bg-slate-100/50 rounded-full overflow-hidden w-full backdrop-blur-sm">
      <div 
        className={`h-full rounded-full transition-all duration-1000 ease-out shadow-sm ${colorClass}`} 
        style={{ width: `${percentage}%` }}
      />
    </div>
  );
};

export const Modal: React.FC<{
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 bg-slate-900/40 z-[100] flex items-end sm:items-center justify-center backdrop-blur-md p-0 sm:p-4">
      <div className="bg-white/90 backdrop-blur-2xl w-full max-w-md rounded-t-[3.5rem] sm:rounded-[3.5rem] p-8 shadow-2xl animate-slide-up sm:animate-none border-t border-white">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h3 className="text-2xl font-black text-slate-800">{title}</h3>
            <div className="w-10 h-1 happiness-gradient rounded-full mt-1"></div>
          </div>
          <button 
            onClick={onClose}
            className="w-12 h-12 flex items-center justify-center rounded-2xl bg-slate-100 text-slate-400 hover:bg-rose-50 hover:text-rose-500 transition-all"
          >
            {/* Added X icon here to fix line 52 error */}
            <X size={20} />
          </button>
        </div>
        <div className="hide-scrollbar max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

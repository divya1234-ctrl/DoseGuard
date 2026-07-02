import React from 'react';
import { 
  Pill, 
  Syringe, 
  Droplet, 
  Activity, 
  Wind, 
  Sparkles, 
  GlassWater,
  Coins
} from 'lucide-react';
import { DosageType } from '../types';

interface MedicationIconProps {
  type: DosageType;
  className?: string;
}

export const MedicationIcon: React.FC<MedicationIconProps> = ({ type, className = "w-5 h-5" }) => {
  switch (type) {
    case 'pill':
      return <Pill className={`${className} text-emerald-500`} />;
    case 'capsule':
      return (
        <div className="relative">
          <Pill className={`${className} text-indigo-500 rotate-45`} />
        </div>
      );
    case 'syringe':
      return <Syringe className={`${className} text-rose-500`} />;
    case 'liquid':
      return <GlassWater className={`${className} text-blue-500`} />;
    case 'tablet':
      return <Coins className={`${className} text-cyan-500`} />;
    case 'inhaler':
      return <Wind className={`${className} text-purple-500`} />;
    case 'drops':
      return <Droplet className={`${className} text-amber-500`} />;
    case 'powder':
      return <Sparkles className={`${className} text-yellow-500`} />;
    default:
      return <Activity className={`${className} text-gray-500`} />;
  }
};

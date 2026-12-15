import React from 'react';
import {
  Compass,
  Crown,
  Flame,
  Moon,
  Shield,
  Sword,
} from 'lucide-react';
import { PortraitId } from '../game/types';

interface PortraitIconProps {
  id: PortraitId;
  className?: string;
}

export const PortraitIcon: React.FC<PortraitIconProps> = ({
  id,
  className = 'h-5 w-5',
}) => {
  switch (id) {
    case 'shield':
      return <Shield className={`${className} text-sky-400`} />;
    case 'sword':
      return <Sword className={`${className} text-amber-400`} />;
    case 'crown':
      return <Crown className={`${className} text-yellow-300`} />;
    case 'flame':
      return <Flame className={`${className} text-orange-400`} />;
    case 'moon':
      return <Moon className={`${className} text-violet-400`} />;
    case 'compass':
      return <Compass className={`${className} text-emerald-400`} />;
  }
};

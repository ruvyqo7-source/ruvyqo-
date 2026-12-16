import { useState } from 'react';
import { BadgeCheck } from 'lucide-react';

interface AvatarImgProps {
  src?: string;
  name: string;
  sizeClass?: string;
  verified?: boolean;
}

export function AvatarImg({ src, name, sizeClass = 'w-11 h-11', verified = false }: AvatarImgProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  return (
    <div className={`relative shrink-0 ${sizeClass}`}>
      {!src || failed ? (
        <div
          className="w-full h-full rounded-full bg-mobility-soft text-petrol font-bold text-sm flex items-center justify-center ring-1 ring-mist-border"
          aria-label={name}
        >
          {initials || 'RV'}
        </div>
      ) : (
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full rounded-full object-cover bg-mist ring-1 ring-mist-border"
        />
      )}
      {verified && (
        <span
          title="Verified profile"
          className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-white flex items-center justify-center"
        >
          <BadgeCheck className="w-4 h-4 text-mobility fill-mobility stroke-white" />
        </span>
      )}
    </div>
  );
}

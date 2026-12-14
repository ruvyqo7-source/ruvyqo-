import { useState } from 'react';

interface AvatarImgProps {
  src?: string;
  name: string;
  sizeClass?: string;
}

export function AvatarImg({ src, name, sizeClass = 'w-11 h-11' }: AvatarImgProps) {
  const [failed, setFailed] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

  if (!src || failed) {
    return (
      <div
        className={`${sizeClass} rounded-full bg-slate-200 text-slate-700 font-semibold text-sm flex items-center justify-center shrink-0`}
        aria-label={name}
      >
        {initials || 'RV'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`${sizeClass} rounded-full object-cover bg-slate-100 shrink-0`}
    />
  );
}

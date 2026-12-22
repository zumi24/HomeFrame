import React from 'react';

export type IconShape = 'rounded' | 'circle' | 'squircle' | 'teardrop';

interface HomeFrameIconProps {
  size?: number;
  shape?: IconShape;
  monochrome?: boolean;
  className?: string;
}

const SHAPE_CLIP: Record<IconShape, string> = {
  rounded: 'rounded-[22%]',
  circle: 'rounded-full',
  squircle: 'rounded-[32%]',
  teardrop: 'rounded-tl-[50%] rounded-tr-[50%] rounded-bl-[50%] rounded-br-[14%]',
};

export const HomeFrameIcon: React.FC<HomeFrameIconProps> = ({
  size = 44,
  shape = 'rounded',
  monochrome = false,
  className = '',
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className={`inline-flex items-center justify-center overflow-hidden shrink-0 ${SHAPE_CLIP[shape]} ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 108 108"
        width={size}
        height={size}
        xmlns="http://www.w3.org/2000/svg"
      >
        {monochrome ? (
          <>
            <rect width="108" height="108" fill="#1E293B" />
            <path
              d="M29,34 L79,34 A7,7 0 0,1 86,41 L86,67 A7,7 0 0,1 79,74 L29,74 A7,7 0 0,1 22,67 L22,41 A7,7 0 0,1 29,34 Z"
              fill="none"
              stroke="#E0F2FE"
              strokeWidth="4.2"
              strokeLinejoin="round"
            />
            <path
              d="M54,43 L67,53.5 L64.4,53.5 L64.4,65 L43.6,65 L43.6,53.5 L41,53.5 Z"
              fill="#E0F2FE"
            />
          </>
        ) : (
          <>
            {/* Háttér: mély pala */}
            <rect width="108" height="108" fill="#0F172A" />
            <path d="M0,0 L108,0 L108,58 Q54,40 0,58 Z" fill="#16233B" />

            {/* Fali tablet keret (HA Sky) */}
            <path
              d="M29,34 L79,34 A7,7 0 0,1 86,41 L86,67 A7,7 0 0,1 79,74 L29,74 A7,7 0 0,1 22,67 L22,41 A7,7 0 0,1 29,34 Z"
              fill="none"
              stroke="#38BDF8"
              strokeWidth="4.2"
              strokeLinejoin="round"
            />

            {/* Belső kijelző */}
            <path
              d="M30.5,38 L77.5,38 A3.5,3.5 0 0,1 81,41.5 L81,66.5 A3.5,3.5 0 0,1 77.5,70 L30.5,70 A3.5,3.5 0 0,1 27,66.5 L27,41.5 A3.5,3.5 0 0,1 30.5,38 Z"
              fill="#1E293B"
            />

            {/* Okosház sziluett */}
            <path
              d="M54,43 L67,53.5 L64.4,53.5 L64.4,65 L43.6,65 L43.6,53.5 L41,53.5 Z"
              fill="#F8FAFC"
            />

            {/* Ajtó / belső kivágás */}
            <path d="M48,55.5 L60,55.5 L60,65 L48,65 Z" fill="#0F172A" />

            {/* Meleg borostyán lámpa-pont */}
            <circle cx="54" cy="60.4" r="3.2" fill="#F59E0B" />
          </>
        )}
      </svg>
    </div>
  );
};

export function StarMark({ size = 36 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      className="text-[#141413]"
    >
      <path
        d="M18 2L22.2 13.1L34 13.8L24.8 21.3L27.9 32.8L18 26.3L8.1 32.8L11.2 21.3L2 13.8L13.8 13.1L18 2Z"
        fill="currentColor"
      />
    </svg>
  );
}

export function DashedHeart({ width = 38, height = 34 }: { width?: number; height?: number }) {
  return (
    <svg
      className="pointer-events-none text-[#FFFFFF]"
      width={width}
      height={height}
      viewBox="0 0 38 34"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M19 31.5C19 31.5 3 21.2 3 10.6C3 5.8 6.8 2 11.5 2C14.6 2 17.4 3.7 19 6.3C20.6 3.7 23.4 2 26.5 2C31.2 2 35 5.8 35 10.6C35 21.2 19 31.5 19 31.5Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeDasharray="4 3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

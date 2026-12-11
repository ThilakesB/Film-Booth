function RoseMotif({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 180 150"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      {/* Green leaves */}
      <path
        d="M28 84 C16 62, 18 42, 32 32 C42 46, 42 68, 28 84 Z"
        fill="#0F5132"
      />
      <path
        d="M29 76 L31 40"
        stroke="#FFE9A8"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M148 118 C164 102, 168 82, 156 66 C142 78, 138 98, 148 118 Z"
        fill="#0F5132"
      />
      <path
        d="M149 110 L154 74"
        stroke="#FFE9A8"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Rose petals */}
      <path
        d="M90 22 C112 18, 134 32, 138 54 C150 66, 148 94, 130 108 C122 126, 98 134, 78 126 C56 132, 36 116, 38 92 C28 74, 38 48, 56 42 C64 26, 76 24, 90 22 Z"
        fill="#E4002B"
      />

      {/* Spiral & scallop highlight lines */}
      <path
        d="M72 68 C72 56, 86 50, 96 56 C108 62, 106 80, 92 86 C74 94, 58 80, 60 62 C62 42, 86 34, 108 42 C126 50, 128 78, 114 96 C96 116, 62 112, 48 90"
        stroke="#FFC2C2"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <path
        d="M62 110 Q74 102 86 110 Q98 102 110 110"
        stroke="#FFC2C2"
        strokeWidth="2.8"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export function SandalRoseBackdrop() {
  return (
    <div
      className="no-print fixed inset-0 -z-10 overflow-hidden bg-[#FFE9A8] pointer-events-none"
      aria-hidden="true"
    >
      {/* Top-right rose cluster */}
      <RoseMotif className="absolute -top-10 -right-8 w-52 h-44 opacity-90 rotate-12" />
      {/* Bottom-left rose cluster */}
      <RoseMotif className="absolute -bottom-12 -left-10 w-60 h-52 opacity-90 -rotate-12" />
      {/* Subtle mid-right accent rose */}
      <RoseMotif className="hidden lg:block absolute bottom-16 right-8 w-36 h-32 opacity-75 rotate-6" />
    </div>
  );
}

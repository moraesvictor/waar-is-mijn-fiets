export type LogoVariant = "light" | "dark" | "orange";

const fills: Record<LogoVariant, { mask: string; hubs: string }> = {
  light: { mask: "#111111", hubs: "#ff7a00" },
  dark: { mask: "#ff7a00", hubs: "#ffffff" },
  orange: { mask: "#111111", hubs: "#ffffff" },
};

export function LogoMark({ variant, className }: { variant: LogoVariant; className?: string }) {
  const { mask, hubs } = fills[variant];
  return (
    <svg className={className} viewBox="0 0 64 32" aria-hidden="true" focusable="false">
      <path fill={mask} fillRule="evenodd" d="M16 2h32a14 14 0 0 1 0 28H16A14 14 0 0 1 16 2zM16 9a7 7 0 1 0 0 14a7 7 0 1 0 0-14zM48 9a7 7 0 1 0 0 14a7 7 0 1 0 0-14z" />
      <circle fill={hubs} cx="16" cy="16" r="2.6" />
      <circle fill={hubs} cx="48" cy="16" r="2.6" />
    </svg>
  );
}

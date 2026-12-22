const files = import.meta.glob<string>("./svg/*.svg", { query: "?raw", import: "default", eager: true });

const contents = Object.fromEntries(
  Object.entries(files).map(([path, svg]) => [
    path.replace(/^\.\/svg\/|\.svg$/g, ""),
    svg.replace(/^[\s\S]*?<svg[^>]*>|<\/svg>\s*$/g, "").replace(/(stroke|fill)="#212121"/g, '$1="currentColor"'),
  ]),
);

export const ICON_NAMES = ["arrow-down", "arrow-left", "arrow-up", "chart", "check", "chevron", "close", "equals", "external", "info", "list", "locate", "map", "search", "share", "sort"] as const;

export type IconName = (typeof ICON_NAMES)[number];

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
      data-icon={name}
      dangerouslySetInnerHTML={{ __html: contents[name] ?? "" }}
    />
  );
}

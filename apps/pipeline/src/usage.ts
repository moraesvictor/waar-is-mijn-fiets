import { AMSTERDAM_MUNICIPALITY_CODE } from "@fiets/core";

export function usage(): string {
  return [
    "Usage: pnpm pipeline <command>",
    "",
    `Builds bike and moped theft counts by neighbourhood for Amsterdam (${AMSTERDAM_MUNICIPALITY_CODE}).`,
    "",
    "Commands:",
    "  help    Show this message",
  ].join("\n");
}

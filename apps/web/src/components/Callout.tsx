import type { ReactNode } from "react";
import { Icon } from "../icons/Icon.tsx";

export function Callout({ children }: { children: ReactNode }) {
  return (
    <div role="note" className="callout">
      <Icon name="info" size={20} />
      <p>{children}</p>
    </div>
  );
}

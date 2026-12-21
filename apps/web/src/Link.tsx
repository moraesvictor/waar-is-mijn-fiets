import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { goTo } from "./router.ts";

type LinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function Link({ href, onClick, children, ...props }: LinkProps) {
  function handle(event: MouseEvent<HTMLAnchorElement>) {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || props.target) return;
    event.preventDefault();
    goTo(href);
  }
  return (
    <a href={href} onClick={handle} {...props}>
      {children}
    </a>
  );
}

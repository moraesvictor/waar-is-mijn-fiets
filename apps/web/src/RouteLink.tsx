import type { AnchorHTMLAttributes, MouseEvent } from "react";
import { navigate } from "./router.ts";

const history = { followed: false };

export const followedLink = () => history.followed;

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & { href: string };

export function RouteLink({ href, onClick, children, ...rest }: Props) {
  const follow = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    history.followed = true;
    navigate(href);
  };
  return (
    <a href={href} onClick={follow} {...rest}>
      {children}
    </a>
  );
}

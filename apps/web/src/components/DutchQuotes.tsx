import { Fragment } from "react";

export function DutchQuotes({ children }: { children: string }) {
  return children.split(/“([^”]+)”/).map((part, index) =>
    index % 2 === 0 ? (
      <Fragment key={index}>{part}</Fragment>
    ) : (
      <Fragment key={index}>
        “<span lang="nl">{part}</span>”
      </Fragment>
    ),
  );
}

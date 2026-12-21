import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { App } from "./App.tsx";

function visit(path: string) {
  window.history.replaceState(null, "", path);
  return render(<App />);
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("App", () => {
  it("renders the English page at /en", () => {
    visit("/en");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Waar Is Mijn Fiets?");
    expect(screen.getByText(/Bike and moped theft by neighbourhood/)).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });

  it("renders the Dutch page at /nl", () => {
    visit("/nl");
    expect(screen.getByText(/Fiets- en brommerdiefstal per buurt/)).toBeTruthy();
    expect(document.documentElement.lang).toBe("nl");
  });

  it("redirects / to English by default", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["pt-BR", "en"]);
    visit("/");
    expect(window.location.pathname).toBe("/en");
  });

  it("redirects / to Dutch when the browser prefers Dutch", () => {
    vi.spyOn(navigator, "languages", "get").mockReturnValue(["nl-NL"]);
    visit("/");
    expect(window.location.pathname).toBe("/nl");
    expect(document.documentElement.lang).toBe("nl");
  });
});

describe("LanguageSwitch", () => {
  it("exposes both languages with accessible names and marks the active one", () => {
    visit("/en");
    const english = screen.getByRole("link", { name: "EN, English" });
    const dutch = screen.getByRole("link", { name: "NL, Nederlands" });
    expect(english.textContent).toBe("EN");
    expect(dutch.textContent).toBe("NL");
    expect(english.getAttribute("aria-current")).toBe("page");
    expect(dutch.getAttribute("aria-current")).toBeNull();
    expect(dutch.getAttribute("href")).toBe("/nl");
  });

  it("switches language, URL and html lang on click", () => {
    visit("/en");
    fireEvent.click(screen.getByRole("link", { name: "NL, Nederlands" }));
    expect(window.location.pathname).toBe("/nl");
    expect(document.documentElement.lang).toBe("nl");
    expect(screen.getByRole("navigation", { name: "Taal" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "NL, Nederlands" }).getAttribute("aria-current")).toBe("page");
  });

  it("follows browser history", () => {
    visit("/en");
    fireEvent.click(screen.getByRole("link", { name: "NL, Nederlands" }));
    window.history.replaceState(null, "", "/en");
    fireEvent(window, new PopStateEvent("popstate"));
    expect(screen.getByRole("navigation", { name: "Language" })).toBeTruthy();
    expect(document.documentElement.lang).toBe("en");
  });
});

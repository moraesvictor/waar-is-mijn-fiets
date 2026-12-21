import { describe, expect, it, vi } from "vitest";
import { shareLink } from "./share.ts";

const data = { title: "Waar Is Mijn Fiets?", url: "https://example.test/en" };

describe("shareLink", () => {
  it("uses the share sheet when the browser has one", async () => {
    const share = vi.fn(async () => undefined);
    expect(await shareLink(data, { share } as unknown as Navigator)).toBe("shared");
    expect(share).toHaveBeenCalledWith(data);
  });

  it("does nothing more when the person cancels the share sheet", async () => {
    const writeText = vi.fn(async () => undefined);
    const share = vi.fn(async () => Promise.reject(new DOMException("cancelled", "AbortError")));
    expect(await shareLink(data, { share, clipboard: { writeText } } as unknown as Navigator)).toBe("cancelled");
    expect(writeText).not.toHaveBeenCalled();
  });

  it("falls back to copying the link", async () => {
    const writeText = vi.fn(async () => undefined);
    expect(await shareLink(data, { clipboard: { writeText } } as unknown as Navigator)).toBe("copied");
    expect(writeText).toHaveBeenCalledWith(data.url);
  });

  it("copies the link when sharing fails for another reason", async () => {
    const writeText = vi.fn(async () => undefined);
    const share = vi.fn(async () => Promise.reject(new DOMException("blocked", "NotAllowedError")));
    expect(await shareLink(data, { share, clipboard: { writeText } } as unknown as Navigator)).toBe("copied");
  });

  it("reports a failure when there is no clipboard either", async () => {
    expect(await shareLink(data, {} as Navigator)).toBe("failed");
  });
});

import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSearchDraft } from "@/hooks/use-search-draft";

function setup(url?: string) {
  const onCommit = vi.fn();
  const hook = renderHook(({ value }: { value?: string }) => useSearchDraft(value, onCommit), {
    initialProps: { value: url },
  });
  return { onCommit, ...hook };
}
const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));

describe("useSearchDraft", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  it("commits the trimmed term once typing pauses", () => {
    const { result, onCommit } = setup();
    act(() => result.current.setDraft("ab"));
    wait(200);
    act(() => result.current.setDraft("abc "));
    wait(349);
    expect(onCommit).not.toHaveBeenCalled();
    wait(1);
    expect(onCommit).toHaveBeenCalledExactlyOnceWith("abc");
  });

  it("adopts an outside URL change instead of restoring the old term", () => {
    const { result, rerender, onCommit } = setup("foo");
    rerender({ value: undefined });
    expect(result.current.draft).toBe("");
    wait(1000);
    expect(onCommit).not.toHaveBeenCalled();
  });

  it("keeps newer typing when its own commit reaches the URL", () => {
    const { result, rerender, onCommit } = setup();
    act(() => result.current.setDraft("foo"));
    wait(350);
    act(() => result.current.setDraft("foob"));
    rerender({ value: "foo" });
    expect(result.current.draft).toBe("foob");
    wait(350);
    expect(onCommit).toHaveBeenLastCalledWith("foob");
  });

  it("clear never recommits the old term", () => {
    const { result, rerender, onCommit } = setup("foo");
    act(() => result.current.clear());
    rerender({ value: undefined });
    wait(1000);
    expect(result.current.draft).toBe("");
    expect(onCommit).not.toHaveBeenCalled();
  });
});

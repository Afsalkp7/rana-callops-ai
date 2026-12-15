import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { LEAVE_GUARD_EXIT, useLeaveGuard } from "@/hooks/use-leave-guard";

const navigate = vi.fn((e: React.MouseEvent) => e.preventDefault());

function Page() {
  useLeaveGuard("Leave?");
  return (
    <>
      <a href="/sidebar" onClick={navigate}>Sidebar</a>
      <div {...LEAVE_GUARD_EXIT}>
        <a href="/done" onClick={navigate}>Done</a>
      </div>
    </>
  );
}

it("blocks in-app links when the prompt is declined, and allows them when accepted", () => {
  navigate.mockClear();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  render(<Page />);
  expect(fireEvent.click(screen.getByText("Sidebar"))).toBe(false);
  expect(navigate).not.toHaveBeenCalled();
  confirm.mockReturnValue(true);
  fireEvent.click(screen.getByText("Sidebar"));
  expect(navigate).toHaveBeenCalledOnce();
});

it("does not prompt for deliberate exits or after unmount", () => {
  navigate.mockClear();
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  const { unmount } = render(<Page />);
  fireEvent.click(screen.getByText("Done"));
  expect(navigate).toHaveBeenCalledOnce();
  unmount();
  render(<a href="#x">Other</a>);
  fireEvent.click(screen.getByText("Other"));
  expect(confirm).not.toHaveBeenCalled();
});

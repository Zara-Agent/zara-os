import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

vi.mock("../lib/auth", () => ({
  probeAuth: vi.fn(),
  registerPasskey: vi.fn(),
  loginPasskey: vi.fn(),
}));
import { probeAuth, registerPasskey, loginPasskey } from "../lib/auth";
import { LoginGate } from "./LoginGate";

beforeEach(() => vi.clearAllMocks());

describe("LoginGate", () => {
  it("calls onAuthed immediately when already logged in", async () => {
    (probeAuth as unknown as Mock).mockResolvedValue("logged-in");
    const onAuthed = vi.fn();
    render(<LoginGate onAuthed={onAuthed} />);
    await waitFor(() => expect(onAuthed).toHaveBeenCalled());
  });

  it("offers registration when no credential exists, then authes", async () => {
    (probeAuth as unknown as Mock).mockResolvedValue("no-credential");
    (registerPasskey as unknown as Mock).mockResolvedValue(undefined);
    const onAuthed = vi.fn();
    render(<LoginGate onAuthed={onAuthed} />);
    const btn = await screen.findByRole("button", { name: /register passkey/i });
    await userEvent.click(btn);
    await waitFor(() => expect(onAuthed).toHaveBeenCalled());
  });

  it("offers login when logged out and surfaces errors", async () => {
    (probeAuth as unknown as Mock).mockResolvedValue("logged-out");
    (loginPasskey as unknown as Mock).mockRejectedValue(new Error("login/complete failed (401)"));
    render(<LoginGate onAuthed={vi.fn()} />);
    const btn = await screen.findByRole("button", { name: /log in/i });
    await userEvent.click(btn);
    expect(await screen.findByText(/login\/complete failed/i)).toBeInTheDocument();
  });

  it("offers Retry on an indeterminate probe, then resolves on re-probe", async () => {
    // First probe can't determine auth (e.g. transient backend 5xx); a retry
    // succeeds and reveals the login screen instead of stranding on "checking…".
    (probeAuth as unknown as Mock)
      .mockResolvedValueOnce("unknown")
      .mockResolvedValueOnce("logged-out");
    render(<LoginGate onAuthed={vi.fn()} />);
    const retry = await screen.findByRole("button", { name: /retry/i });
    await userEvent.click(retry);
    expect(await screen.findByRole("button", { name: /log in/i })).toBeInTheDocument();
  });
});

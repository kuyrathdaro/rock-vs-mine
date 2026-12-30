// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { SWRConfig } from "swr";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import MainForm from "./MainForm";

const fetchMock = vi.fn();
const reply = (data: unknown) => new Response(JSON.stringify({ message: "ok", data }));

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("matchMedia", () => ({ matches: true })); // reduced motion: no scan delay
  Element.prototype.scrollIntoView = vi.fn();
});

afterEach(() => {
  cleanup();
  fetchMock.mockReset();
  vi.unstubAllGlobals();
});

const show = () =>
  render(
    <SWRConfig value={{ provider: () => new Map() }}>
      <MainForm />
    </SWRConfig>
  );

it.each([
  ["Try a sample rock", "R", "All clear! It's a Rock."],
  ["Try a sample mine", "M", "💥 KABOOM! It's a Mine!"],
])("%s loads a sample and predicts it in one click", async (button, label, verdict) => {
  const features = Array(60).fill("0.25").join(",");
  fetchMock.mockImplementation((url: string) =>
    Promise.resolve(
      url.includes("/sample")
        ? reply({ features, actual: label })
        : reply({ features, prediction: label, confidence: 0.9 })
    )
  );
  show();
  fireEvent.click(screen.getByRole("button", { name: button }));

  expect(await screen.findByText(verdict)).toBeTruthy();
  expect(screen.getByText(/✓ Correct/)).toBeTruthy();
  const calls = fetchMock.mock.calls;
  expect(calls.map(([url]) => url)).toEqual([`/api/sample?label=${label}`, "/api/predict"]);
  expect(screen.queryByRole("button", { name: /^Load a/ })).toBeNull();
  expect(JSON.parse(calls[1][1].body).data).toHaveLength(60);
});

it("explains when the sample can't be loaded, and predicts nothing", async () => {
  fetchMock.mockRejectedValue(new TypeError("offline"));
  show();
  fireEvent.click(screen.getByRole("button", { name: "Try a sample rock" }));
  expect(await screen.findByText(/Can't reach the server/)).toBeTruthy();
  expect(fetchMock).toHaveBeenCalledTimes(1);
});

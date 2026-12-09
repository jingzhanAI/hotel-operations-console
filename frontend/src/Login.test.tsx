import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import Login from "./Login";

function render(element: ReactElement): string {
  return renderToStaticMarkup(
    <QueryClientProvider client={new QueryClient()}>{element}</QueryClientProvider>,
  );
}

describe("Login page", () => {
  it("renders an accessible sign-in form with password-manager hints", () => {
    const html = render(<Login />);
    expect(html).toContain("Sign in to the console.");
    expect(html).toContain("Hotel Operations");
    expect(html).toMatch(/autocomplete="username"/i);
    expect(html).toContain('type="password"');
    expect(html).toMatch(/autocomplete="current-password"/i);
    expect(html).toContain('role="alert"');
    expect(html).toContain("Sign in");
  });
  it("explains when the server cannot be reached", () => {
    expect(render(<Login serviceError />)).toContain("cannot reach its server");
  });
});

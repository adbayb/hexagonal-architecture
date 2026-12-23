// @vitest-environment jsdom
import { act, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

describe("browser startup", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		document.body.replaceChildren();
	});

	test("should load products using browser fetch with its global receiver", async () => {
		vi.stubGlobal("fetch", async function fetchWithReceiver(this: unknown): Promise<Response> {
			expect(this).toBe(globalThis);

			return Response.json({ products: [] });
		});

		const root = document.createElement("div");

		root.id = "root";
		document.body.append(root);

		await act(async () => {
			await import("./index");
		});

		await expect(screen.findByText("No products found")).resolves.toBeInstanceOf(HTMLElement);
	});
});

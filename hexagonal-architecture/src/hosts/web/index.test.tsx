// @vitest-environment jsdom
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, test, vi } from "vitest";

describe("web host", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		document.body.replaceChildren();
	});

	test("should compose both modules with the browser fetch and one bookmark store", async () => {
		vi.stubGlobal("fetch", async function fetchWithReceiver(this: unknown): Promise<Response> {
			expect(this).toBe(globalThis);

			return Response.json({
				products: [{ id: 1, title: "Phone", price: 99, thumbnail: "image" }],
			});
		});

		const root = document.createElement("div");

		root.id = "root";
		document.body.append(root);

		await act(async () => {
			await import("./index");
		});

		fireEvent.click(await screen.findByRole("button", { name: "Bookmark" }));

		await expect(
			screen.findByRole("button", { name: "Bookmarks (1)" }),
		).resolves.toBeInstanceOf(HTMLElement);
	});
});

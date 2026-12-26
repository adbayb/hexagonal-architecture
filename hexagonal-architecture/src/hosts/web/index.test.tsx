// @vitest-environment jsdom
import { act, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, assert, describe, expect, test, vi } from "vitest";

describe("web host", () => {
	afterEach(() => {
		vi.unstubAllGlobals();
		document.body.replaceChildren();
	});

	test("should compose both modules with the browser fetch and one bookmark store", async () => {
		vi.stubGlobal("fetch", async function fetchWithReceiver(this: unknown): Promise<Response> {
			expect(this).toBe(globalThis);

			return Response.json({
				products: [
					{ id: 1, title: "Phone", price: 99, thumbnail: "image" },
					{ id: 2, title: "Phone", price: 49, thumbnail: "image" },
				],
			});
		});

		const root = document.createElement("div");

		root.id = "root";
		document.body.append(root);

		await act(async () => {
			await import("./index");
		});

		const [firstButton] = await screen.findAllByRole("button", { name: "Bookmark" });

		assert(firstButton);
		fireEvent.click(firstButton);

		const counter = await screen.findByRole("button", { name: "Bookmarks (1)" });

		// Products are bookmarked by id: the other one with the same title is not affected.
		expect(screen.getAllByRole("button", { name: "Remove" })).toHaveLength(1);
		expect(screen.getAllByRole("button", { name: "Bookmark" })).toHaveLength(1);
		fireEvent.click(counter);

		const dialog = await screen.findByRole("dialog");

		expect(within(dialog).getByText("Phone")).toBeInstanceOf(HTMLElement);
	});
});

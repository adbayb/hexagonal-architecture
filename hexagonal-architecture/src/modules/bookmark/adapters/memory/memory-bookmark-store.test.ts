import { describe, expect, test } from "vitest";
import { testBookmarkStoreContract } from "../../hexagon/ports/driven/bookmark-store.contract";
import { MemoryBookmarkStoreAdapter } from "./memory-bookmark-store";

describe("in-memory bookmark store", () => {
	test("should satisfy the bookmark store contract", async () => {
		await expect(
			testBookmarkStoreContract(new MemoryBookmarkStoreAdapter()),
		).resolves.toBeUndefined();
	});
});

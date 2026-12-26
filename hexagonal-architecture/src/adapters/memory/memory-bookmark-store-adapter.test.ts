import { describe, expect, test } from "vitest";
import { expectBookmarkStoreContract } from "../../hexagon/ports/driven/bookmark-store-port.contract";
import { MemoryBookmarkStoreAdapter } from "./memory-bookmark-store-adapter";

describe("in-memory bookmark store", () => {
	test("should satisfy the bookmark store contract", async () => {
		await expect(
			expectBookmarkStoreContract(new MemoryBookmarkStoreAdapter()),
		).resolves.toBeUndefined();
	});
});

import config from "@adbayb/stack/oxlint";
import { defineConfig } from "oxlint";

export default defineConfig({
	...config,
	overrides: [
		...config.overrides,
		{
			// The hexagon must stay independent of its runtime devices.
			files: ["**/src/modules/*/hexagon/**/*.{ts,tsx}"],
			rules: {
				"no-restricted-globals": [
					"error",
					"crypto",
					"document",
					"EventSource",
					"fetch",
					"globalThis",
					"history",
					"indexedDB",
					"localStorage",
					"location",
					"navigator",
					"process",
					"sessionStorage",
					"WebSocket",
					"window",
					"XMLHttpRequest",
				],
			},
		},
		{
			files: ["**/adapters/memory/*.ts", "**/*.test.ts", "**/*.test.tsx"],
			rules: {
				"typescript/require-await": "off",
			},
		},
	],
});

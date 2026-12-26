import config from "@adbayb/stack/oxlint";
import { defineConfig } from "oxlint";

export default defineConfig({
	...config,
	overrides: [
		...config.overrides,
		{
			// The hexagon must stay independent of its runtime devices.
			files: ["**/src/hexagon/**/*.ts"],
			rules: {
				"no-restricted-globals": [
					"error",
					"document",
					"fetch",
					"globalThis",
					"indexedDB",
					"localStorage",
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
			files: ["**/memory/*-adapter.ts", "**/*.test.ts", "**/*.test.tsx"],
			rules: {
				"typescript/require-await": "off",
			},
		},
	],
});

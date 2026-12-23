import config from "@adbayb/stack/oxlint";
import { defineConfig } from "oxlint";

export default defineConfig({
	...config,
	overrides: [
		...config.overrides,
		{
			files: ["**/memory/*-adapter.ts", "**/*.test.ts", "**/*.test.tsx"],
			rules: {
				"typescript/require-await": "off",
			},
		},
	],
});

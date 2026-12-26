import { readdir, readFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseSync, Visitor } from "vite";
import { describe, expect, test } from "vitest";

const root = fileURLToPath(new URL(".", import.meta.url));
const testOnlyPath = /\.(?:contract|test)$/u;

const withoutExtension = (path: string): string => {
	return path.replace(/\.[jt]sx?$/u, "");
};

// Paths are relative to `src/`; a trailing slash allows the whole folder.
const getAllowedPaths = (file: string): readonly string[] => {
	const [area, folder, side] = file.split("/");

	if (area === "adapters") {
		return ["hexagon/index", `adapters/${folder}/`];
	}

	if (area === "hosts") {
		return ["hexagon/index", "adapters/", "hosts/"];
	}

	if (file === "hexagon/index.ts") {
		return ["hexagon/"];
	}

	if (area === "hexagon" && folder === "domain") {
		return ["hexagon/domain/"];
	}

	if (area === "hexagon" && folder === "ports") {
		return ["hexagon/domain/", `hexagon/ports/${side}/`];
	}

	if (area === "hexagon" && folder === "use-cases") {
		return ["hexagon/domain/", "hexagon/ports/", "hexagon/use-cases/"];
	}

	return [];
};

const getImports = (file: string, source: string): string[] => {
	const { errors, program } = parseSync(file, source);
	const modules: string[] = [];

	const addModule = (specifier: null | undefined | { type: string; value?: unknown }) => {
		const isLiteral = specifier?.type === "Literal" && typeof specifier.value === "string";

		modules.push(isLiteral ? String(specifier.value) : "<non-literal>");
	};

	expect(errors).toStrictEqual([]);

	new Visitor({
		CallExpression(node) {
			if (node.callee.type === "Identifier" && node.callee.name === "require") {
				addModule(node.arguments[0]);
			}
		},
		ExportAllDeclaration(node) {
			addModule(node.source);
		},
		ExportNamedDeclaration(node) {
			if (node.source) {
				addModule(node.source);
			}
		},
		ImportDeclaration(node) {
			addModule(node.source);
		},
		ImportExpression(node) {
			addModule(node.source);
		},
		MetaProperty(node) {
			if (node.meta.name === "import") {
				modules.push("import.meta");
			}
		},
		TSImportType(node) {
			addModule(node.source);
		},
	}).visit(program);

	return modules;
};

const getViolations = (file: string, source: string): string[] => {
	const allowedPaths = getAllowedPaths(file);

	return getImports(file, source)
		.filter((specifier) => {
			if (!specifier.startsWith(".")) {
				return file.startsWith("hexagon/") || specifier === "<non-literal>";
			}

			const path = relative(root, resolve(root, dirname(file), specifier))
				.split(sep)
				.join("/");

			const target = path === "hexagon" ? "hexagon/index" : withoutExtension(path);

			if (testOnlyPath.test(target)) {
				return true;
			}

			return !allowedPaths.some((allowed) => {
				return allowed.endsWith("/") ? target.startsWith(allowed) : target === allowed;
			});
		})
		.map((specifier) => {
			return `${file} must not import ${specifier}`;
		});
};

const getProductionFiles = async (): Promise<string[]> => {
	const files = await readdir(root, { recursive: true });

	return files
		.map((file) => {
			return file.split(sep).join("/");
		})
		.filter((file) => {
			return /\.tsx?$/u.test(file) && !testOnlyPath.test(withoutExtension(file));
		});
};

describe("architecture boundaries", () => {
	test("should respect the dependency rule in every production file", async () => {
		const files = await getProductionFiles();

		const violations = await Promise.all(
			files.map(async (file) => {
				return getViolations(file, await readFile(resolve(root, file), "utf8"));
			}),
		);

		// JSX depends on React without a written import.
		const hexagonJsxFiles = files.filter((file) => {
			return /^hexagon\/.*\.tsx$/u.test(file);
		});

		expect(files).toContain("hexagon/index.ts");
		expect(hexagonJsxFiles).toStrictEqual([]);
		expect(violations.flat()).toStrictEqual([]);
	});

	test.each([
		["hexagon/domain/product.ts", "../ports/driven/product-directory-port"],
		["hexagon/ports/driver/get-products-port.ts", "../../use-cases/get-products"],
		["hexagon/ports/driver/get-products-port.ts", "../driven/product-directory-port"],
		[
			"hexagon/use-cases/get-products.ts",
			"../../adapters/memory/memory-bookmark-store-adapter",
		],
		["hexagon/use-cases/get-products.ts", "react"],
		["adapters/web/catalog-view.tsx", "../memory/memory-bookmark-store-adapter"],
		["adapters/web/catalog-view.tsx", "../../hexagon/use-cases/get-products"],
		["adapters/web/catalog-view.tsx", "../../hosts/web"],
		["hosts/web/index.tsx", "../../hexagon/use-cases/get-products"],
		["hexagon/use-cases/get-products.ts", "../ports/driven/bookmark-store-port.contract"],
		["hexagon/index.ts", "./ports/driven/bookmark-store-port.contract.ts"],
		["hexagon/index.ts", "./ports/driven/bookmark-store-port.contract.js"],
		["hosts/web/index.tsx", "../../adapters/web/catalog-view.test"],
	])("should prevent %s from importing %s", (file, specifier) => {
		for (const source of [
			`import "${specifier}";`,
			`export * from "${specifier}";`,
			`void import("${specifier}");`,
			`type Value = import("${specifier}").Value;`,
			`require("${specifier}");`,
		]) {
			expect(getViolations(file, source)).toStrictEqual([
				`${file} must not import ${specifier}`,
			]);
		}
	});

	test.each([
		["hexagon/use-cases/get-products.ts", "../ports/driver/get-products-port"],
		["adapters/dummy-json/dummy-json-product-directory-adapter.ts", "./schema"],
		["adapters/web/catalog-view.tsx", "../../hexagon"],
		["adapters/web/catalog-view.tsx", "../../hexagon/index.ts"],
		["adapters/web/catalog-view.tsx", "../../hexagon/index.js"],
		["adapters/web/catalog-view.tsx", "react"],
		["hosts/web/index.tsx", "../../adapters/web/catalog-view"],
	])("should allow %s to import %s", (file, specifier) => {
		expect(getViolations(file, `import "${specifier}";`)).toStrictEqual([]);
	});

	test.each(["void import(path);", "require(path);"])(
		"should prevent imports that cannot be checked: %s",
		(source) => {
			expect(getViolations("adapters/web/catalog-view.tsx", source)).toStrictEqual([
				"adapters/web/catalog-view.tsx must not import <non-literal>",
			]);
		},
	);

	test("should prevent only the hexagon from reading bundler metadata", () => {
		const source = "export const mode = import.meta.env.MODE;";

		expect(getViolations("hexagon/use-cases/get-products.ts", source)).toStrictEqual([
			"hexagon/use-cases/get-products.ts must not import import.meta",
		]);

		expect(getViolations("hosts/web/index.tsx", source)).toStrictEqual([]);
	});
});

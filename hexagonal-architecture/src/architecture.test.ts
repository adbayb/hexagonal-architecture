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

const isHexagonFile = (file: string): boolean => {
	return /^modules\/[^/]+\/hexagon\//u.test(file);
};

// Modules and hexagons are imported through their folder, which resolves to its `index.ts`.
const toTarget = (path: string): string => {
	return /^modules\/[^/]+(?:\/hexagon)?$/u.test(path) ? `${path}/index` : withoutExtension(path);
};

// Paths are relative to `src/`.
const isAllowed = (file: string, target: string): boolean => {
	const [area, name, ...rest] = file.split("/");

	if (area === "hosts") {
		return target.startsWith("hosts/") || /^modules\/[^/]+\/index$/u.test(target);
	}

	const module = `modules/${name}/`;

	if (area !== "modules" || !target.startsWith(module)) {
		return false;
	}

	return getAllowedModulePaths(rest).some((allowed) => {
		const path = target.slice(module.length);

		return allowed.endsWith("/") ? path.startsWith(allowed) : path === allowed;
	});
};

// Paths are relative to the module; a trailing slash allows the whole folder.
const getAllowedModulePaths = ([area, folder, side]: readonly string[]): readonly string[] => {
	if (area === "index.ts") {
		return ["hexagon/index", "adapters/"];
	}

	if (area === "adapters") {
		return ["hexagon/index", `adapters/${folder}/`];
	}

	if (area !== "hexagon") {
		return [];
	}

	switch (folder) {
		case "domain": {
			return ["hexagon/domain/"];
		}
		case "index.ts": {
			return ["hexagon/"];
		}
		case "ports": {
			return ["hexagon/domain/", `hexagon/ports/${side}/`];
		}
		case "use-cases": {
			return ["hexagon/domain/", "hexagon/ports/", "hexagon/use-cases/"];
		}
		case undefined: {
			throw new Error("Not implemented yet: undefined case");
		}
		default: {
			return [];
		}
	}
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
		MemberExpression(node) {
			if (
				node.object.type === "MetaProperty" &&
				node.property.type === "Identifier" &&
				node.property.name === "glob"
			) {
				modules.push("<non-literal>");
			}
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
	return getImports(file, source)
		.filter((specifier) => {
			if (!specifier.startsWith(".")) {
				return isHexagonFile(file) || specifier === "<non-literal>";
			}

			const path = relative(root, resolve(root, dirname(file), specifier))
				.split(sep)
				.join("/");

			const target = toTarget(path);

			return testOnlyPath.test(target) || !isAllowed(file, target);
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
			return /^modules\/[^/]+\/hexagon\/.*\.tsx$/u.test(file);
		});

		expect(files).toContain("modules/catalog/hexagon/index.ts");
		expect(hexagonJsxFiles).toStrictEqual([]);
		expect(violations.flat()).toStrictEqual([]);
	});

	test.each([
		["modules/catalog/hexagon/domain/product.ts", "../ports/driven/product-directory-port"],
		[
			"modules/catalog/hexagon/ports/driver/get-products-port.ts",
			"../../use-cases/get-products",
		],
		[
			"modules/catalog/hexagon/ports/driver/get-products-port.ts",
			"../driven/product-directory-port",
		],
		[
			"modules/catalog/hexagon/use-cases/get-products.ts",
			"../../adapters/web/get-products-view",
		],
		["modules/catalog/hexagon/use-cases/get-products.ts", "../../../bookmark"],
		["modules/catalog/hexagon/use-cases/get-products.ts", "react"],
		[
			"modules/catalog/adapters/web/get-products-view.tsx",
			"../dummy-json/dummy-json-product-directory-adapter",
		],
		[
			"modules/catalog/adapters/web/get-products-view.tsx",
			"../../hexagon/use-cases/get-products",
		],
		["modules/catalog/adapters/web/get-products-view.tsx", "../.."],
		["modules/catalog/adapters/web/get-products-view.tsx", "../../../bookmark"],
		[
			"modules/catalog/adapters/web/get-products-view.tsx",
			"../../../bookmark/adapters/web/bookmark-button",
		],
		["modules/catalog/adapters/web/get-products-view.tsx", "../../../../hosts/web"],
		["modules/catalog/index.ts", "../bookmark"],
		["modules/catalog/index.ts", "./hexagon/use-cases/get-products"],
		["hosts/web/index.tsx", "../../modules/catalog/hexagon"],
		["hosts/web/index.tsx", "../../modules/catalog/adapters/web/get-products-view"],
		[
			"modules/bookmark/hexagon/use-cases/toggle-bookmark.ts",
			"../ports/driven/bookmark-store-port.contract",
		],
		["modules/bookmark/hexagon/index.ts", "./ports/driven/bookmark-store-port.contract.ts"],
		["modules/bookmark/hexagon/index.ts", "./ports/driven/bookmark-store-port.contract.js"],
		["modules/bookmark/index.ts", "./adapters/web/bookmarks-view.test"],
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
		["modules/catalog/hexagon/use-cases/get-products.ts", "../ports/driver/get-products-port"],
		["modules/catalog/adapters/dummy-json/dummy-json-product-directory-adapter.ts", "./schema"],
		["modules/catalog/adapters/web/get-products-view.tsx", "../../hexagon"],
		["modules/catalog/adapters/web/get-products-view.tsx", "../../hexagon/index.ts"],
		["modules/catalog/adapters/web/get-products-view.tsx", "../../hexagon/index.js"],
		["modules/catalog/adapters/web/get-products-view.tsx", "react"],
		["modules/catalog/index.ts", "./hexagon"],
		["modules/catalog/index.ts", "./adapters/web/get-products-view"],
		["hosts/web/index.tsx", "../../modules/catalog"],
	])("should allow %s to import %s", (file, specifier) => {
		expect(getViolations(file, `import "${specifier}";`)).toStrictEqual([]);
	});

	test.each(["void import(path);", "require(path);", 'import.meta.glob("../dummy-json/*.ts");'])(
		"should prevent imports that cannot be checked: %s",
		(source) => {
			expect(
				getViolations("modules/catalog/adapters/web/get-products-view.tsx", source),
			).toStrictEqual([
				"modules/catalog/adapters/web/get-products-view.tsx must not import <non-literal>",
			]);
		},
	);

	test("should prevent only the hexagon from reading bundler metadata", () => {
		const source = "export const mode = import.meta.env.MODE;";

		expect(
			getViolations("modules/catalog/hexagon/use-cases/get-products.ts", source),
		).toStrictEqual([
			"modules/catalog/hexagon/use-cases/get-products.ts must not import import.meta",
		]);

		expect(getViolations("hosts/web/index.tsx", source)).toStrictEqual([]);
	});
});

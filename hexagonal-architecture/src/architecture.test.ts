import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import { dirname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { describe, test } from "vitest";

const catalog = fileURLToPath(new URL(".", import.meta.url));

const imports = (source: string, file: string): string[] => {
	const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
	const modules: string[] = [];

	const visit = (node: ts.Node) => {
		if (
			(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
			node.moduleSpecifier
		) {
			assert.ok(ts.isStringLiteral(node.moduleSpecifier), `${file}: non-literal module`);
			modules.push(node.moduleSpecifier.text);
		}

		if (
			ts.isCallExpression(node) &&
			(node.expression.kind === ts.SyntaxKind.ImportKeyword ||
				(ts.isIdentifier(node.expression) && node.expression.text === "require"))
		) {
			const [argument] = node.arguments;

			assert.ok(
				node.arguments.length === 1 && argument && ts.isStringLiteral(argument),
				`${file}: non-literal import`,
			);

			modules.push(argument.text);
		}

		ts.forEachChild(node, visit);
	};

	visit(tree);

	return modules;
};

const inside = (path: string, directory: string): boolean => {
	const location = relative(directory, path);

	return location !== ".." && !location.startsWith(`..${sep}`) && !location.startsWith(sep);
};

const sourceFiles = async (directory: string): Promise<string[]> => {
	const entries = await readdir(directory, { withFileTypes: true });

	const files = await Promise.all(
		entries.map(async (entry) => {
			const path = resolve(directory, entry.name);

			if (entry.isDirectory()) {
				return sourceFiles(path);
			}

			return entry.isFile() &&
				(path.endsWith(".ts") || path.endsWith(".tsx")) &&
				!path.includes(".test.")
				? [path]
				: [];
		}),
	);

	return files.flat();
};

const checkImports = async () => {
	const hexagon = resolve(catalog, "hexagon");
	const domain = resolve(hexagon, "domain");
	const adapters = resolve(catalog, "adapters");

	for (const file of await sourceFiles(catalog)) {
		if (!inside(file, hexagon) && !inside(file, adapters)) {
			continue;
		}

		for (const specifier of imports(await readFile(file, "utf8"), file)) {
			if (inside(file, hexagon)) {
				assert.ok(
					specifier.startsWith("."),
					`${file} imports external module ${specifier}`,
				);

				const target = resolve(dirname(file), specifier);

				assert.ok(
					inside(target, hexagon),
					`${file} imports outside the hexagon: ${specifier}`,
				);

				if (inside(file, domain)) {
					assert.ok(
						inside(target, domain),
						`${file} imports outside the domain: ${specifier}`,
					);
				}
			} else if (specifier.startsWith(".")) {
				const target = resolve(dirname(file), specifier);

				assert.equal(
					target,
					hexagon,
					`${file} imports outside the hexagon entry point: ${specifier}`,
				);
			}
		}
	}
};

describe("architecture boundaries", () => {
	test("should keep the hexagon independent and adapters behind its public entry point", async () => {
		await assert.doesNotReject(checkImports());
	});
});

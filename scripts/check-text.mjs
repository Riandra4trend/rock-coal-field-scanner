// Repository text rules from AGENTS.md, checked on every lint:
// 1. No em dash (U+2014) and no en dash (U+2013) in any text file
// 2. A Markdown list item does not end with a full stop (an ellipsis may stay)
// Usage: node scripts/check-text.mjs (exit code 1 lists every offending line)

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SKIP_DIRECTORIES = new Set([
	".git",
	".venv",
	"node_modules",
	"dist",
	".expo",
	"data",
	".mypy_cache",
	".ruff_cache",
	".pytest_cache",
	".hypothesis",
	"__pycache__",
	"web-build",
]);
const TEXT_EXTENSIONS = new Set([
	".md",
	".py",
	".ts",
	".tsx",
	".mjs",
	".js",
	".json",
	".toml",
	".yml",
	".yaml",
	".csv",
	".txt",
	".cfg",
	".ini",
	".example",
	".gitignore",
	".dockerignore",
	".python-version",
]);
const TEXT_NAMES = new Set(["Makefile", "Dockerfile", "CLAUDE.md", "AGENTS.md"]);
const DASHES = new RegExp(`[${String.fromCharCode(0x2013)}${String.fromCharCode(0x2014)}]`);
const LIST_ITEM = /^\s*(?:[-*+]|\d+\.)\s+\S/;
const FENCE = /^\s*```/;

const walk = async (directory) => {
	const entries = await readdir(directory, { withFileTypes: true });
	const nested = await Promise.all(
		entries.map(async (entry) => {
			const full = path.join(directory, entry.name);
			if (entry.isDirectory()) {
				return SKIP_DIRECTORIES.has(entry.name) ? [] : walk(full);
			}
			const extension = path.extname(entry.name) || entry.name;
			return TEXT_EXTENSIONS.has(extension) || TEXT_NAMES.has(entry.name) ? [full] : [];
		}),
	);
	return nested.flat();
};

const listItemProblems = (lines) => {
	let inFence = false;
	return lines.flatMap((line, index) => {
		if (FENCE.test(line)) {
			inFence = !inFence;
			return [];
		}
		const trimmed = line.trimEnd();
		const endsWithStop = trimmed.endsWith(".") && !trimmed.endsWith("...");
		return !inFence && LIST_ITEM.test(line) && endsWithStop ? [{ line: index + 1, rule: "list item ends with a full stop" }] : [];
	});
};

const check = async (file) => {
	const lines = (await readFile(file, "utf8")).split(/\r?\n/);
	const dashes = lines.flatMap((line, index) =>
		DASHES.test(line) ? [{ line: index + 1, rule: "em or en dash" }] : [],
	);
	const lists = file.endsWith(".md") ? listItemProblems(lines) : [];
	return [...dashes, ...lists].map((problem) => ({ file: path.relative(root, file), ...problem }));
};

const main = async () => {
	const files = await walk(root);
	const problems = (await Promise.all(files.map(check))).flat();
	for (const problem of problems) {
		process.stdout.write(`${problem.file}:${problem.line}: ${problem.rule}\n`);
	}
	process.stdout.write(`Checked ${files.length} text files, ${problems.length} problems.\n`);
	process.exitCode = problems.length > 0 ? 1 : 0;
};

await main();

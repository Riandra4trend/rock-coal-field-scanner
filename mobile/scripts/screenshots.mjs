// Capture the docs/screenshots PNGs from the real running stack with synthetic data.
// Seeds a fresh demo database through the API's own services, starts the API, serves the Expo web export,
// drives Chrome through the capture, result, sync, lab and mineral flows, then stops everything it started.
// Usage: npm run build:mobile, then npm run screenshots (from the repository root).
// Pass --review to also save extra frames into the folder named by the REVIEW_DIR environment variable.

import { execFileSync, spawn } from "node:child_process";
import { mkdir, readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";
import { captureFlow, labFlow, mineralFlow, queueFlow, resultFlow } from "./screenshot-flows.mjs";
import { reviewFrames } from "./screenshot-review.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const mobileRoot = path.resolve(here, "..");
const repoRoot = path.resolve(mobileRoot, "..");
const dist = path.join(mobileRoot, "dist");
const outDir = path.join(repoRoot, "docs", "screenshots");
const dataDir = path.join(repoRoot, "data", "screenshots");
const API_PORT = 8765;
const WEB_PORT = 8766;
const API = `http://127.0.0.1:${API_PORT}`;
const WEB = `http://127.0.0.1:${WEB_PORT}`;
const TYPES = {
	".html": "text/html",
	".js": "text/javascript",
	".css": "text/css",
	".png": "image/png",
	".ttf": "font/ttf",
	".ico": "image/x-icon",
	".json": "application/json",
};

const apiEnv = {
	...process.env,
	SCANNER_DATA_DIR: dataDir,
	SCANNER_CORS_ORIGINS: WEB,
	LOG_LEVEL: "warning",
};

const seed = () => {
	execFileSync("uv", ["run", "python", "-m", "field_scanner.demo.seed", "--reset"], {
		cwd: repoRoot,
		env: apiEnv,
		stdio: "ignore",
	});
};

const waitForHealth = async () => {
	for (let attempt = 0; attempt < 120; attempt += 1) {
		try {
			const response = await fetch(`${API}/health`);
			if (response.ok) {
				return;
			}
		} catch {}
		await new Promise((resolve) => setTimeout(resolve, 500));
	}
	throw new Error("API did not become healthy");
};

const serveDist = () =>
	createServer(async (request, response) => {
		const url = new URL(request.url ?? "/", WEB);
		const candidate = path.join(dist, decodeURIComponent(url.pathname));
		const file = path.extname(candidate) ? candidate : path.join(dist, "index.html");
		try {
			const body = await readFile(file);
			response.writeHead(200, { "Content-Type": TYPES[path.extname(file)] ?? "application/octet-stream" });
			response.end(body);
		} catch {
			response.writeHead(404);
			response.end();
		}
	}).listen(WEB_PORT, "127.0.0.1");

const stopProcessTree = (child) => {
	if (process.platform === "win32") {
		execFileSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
	} else {
		child.kill("SIGTERM");
	}
};

const main = async () => {
	await mkdir(outDir, { recursive: true });
	seed();
	const api = spawn(
		"uv",
		["run", "uvicorn", "field_scanner.main:app", "--host", "127.0.0.1", "--port", String(API_PORT)],
		{ cwd: repoRoot, env: apiEnv, stdio: "ignore" },
	);
	const server = serveDist();
	const browser = await chromium.launch({ channel: "chrome", headless: true });
	const settings = {
		browser,
		web: WEB,
		api: API,
		outDir,
		repoRoot,
		review: process.argv.includes("--review") ? process.env.REVIEW_DIR : null,
	};
	try {
		await waitForHealth();
		await captureFlow(settings);
		await resultFlow(settings);
		await queueFlow(settings);
		await labFlow(settings);
		await mineralFlow(settings);
		if (settings.review) {
			await reviewFrames(settings);
		}
	} finally {
		await browser.close();
		server.close();
		stopProcessTree(api);
	}
};

main().catch((error) => {
	console.error(error);
	process.exitCode = 1;
});

import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const config = defineConfig({
	resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
	test: {
		include: ["src/**/*.test.ts"],
		environment: "node",
		pool: "threads",
		maxWorkers: 2,
	},
});

export default config;

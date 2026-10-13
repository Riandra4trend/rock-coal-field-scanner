import { readFileSync } from "node:fs";
import type { TPixels } from "@/lib/vision/types";

export type TResizeCase = { width: number; height: number; size: number; input: string; expected: string };
export type TPreparedCase = {
	photo: string;
	pixels: string;
	features: number[];
	probabilities: number[];
	prediction_set: string[];
	guard_distance: number;
};
export type TAgreementCase = { photo: string; prediction_set: string[] };
export type TParityFixture = {
	onnx_sha256: string;
	resize: TResizeCase[];
	prepared: TPreparedCase[];
	agreement: TAgreementCase[];
};

const RGB = 3;
const ENCODING = "utf8";
const BASE64 = "base64";

export const REPOSITORY = new URL("../../../../", import.meta.url);

export const readRepositoryFile = (path: string): Buffer => readFileSync(new URL(path, REPOSITORY));

export const PARITY: TParityFixture = JSON.parse(
	readFileSync(new URL("./fixtures/parity.json", import.meta.url), ENCODING),
) as TParityFixture;

export const rgbPixels = (encoded: string, width: number, height: number): TPixels => ({
	width,
	height,
	channels: RGB,
	data: Uint8Array.from(Buffer.from(encoded, BASE64)),
});

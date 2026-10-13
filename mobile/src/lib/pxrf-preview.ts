import { A, S } from "@mobily/ts-belt";

export type TPxrfPreview = { readings: number; elements: string[]; sampleIds: string[] };

const ELEMENT_HEADERS = ["element", "analyte", "symbol"];
const SAMPLE_HEADERS = ["sample_id", "sample", "sample id", "sampleid", "sample_no"];

const BYTE_ORDER_MARK = String.fromCharCode(0xfeff);
const CARRIAGE_RETURN = String.fromCharCode(13);
const LINE_FEED = String.fromCharCode(10);

const stripByteOrderMark = (text: string): string =>
	text.startsWith(BYTE_ORDER_MARK) ? text.slice(1) : text;

const delimiterOf = (header: string): string =>
	A.reduce([";", "\t", ","], ",", (best, candidate) =>
		S.split(header, candidate).length > S.split(header, best).length ? candidate : best,
	);

const columnIndex = (cells: readonly string[], names: readonly string[]): number =>
	A.getIndexBy(cells, (cell) => A.includes(names, cell.trim().toLowerCase())) ?? -1;

export const previewPxrf = (text: string): TPxrfPreview => {
	const normalized = S.replaceAll(stripByteOrderMark(text), CARRIAGE_RETURN, "");
	const lines = A.filter(S.split(normalized, LINE_FEED), (line) => line.trim() !== "");
	const header = A.head(lines);
	if (header === undefined || header === null) {
		return { readings: 0, elements: [], sampleIds: [] };
	}
	const delimiter = delimiterOf(header);
	const headerCells = S.split(header, delimiter);
	const elementColumn = columnIndex(headerCells, ELEMENT_HEADERS);
	const sampleColumn = columnIndex(headerCells, SAMPLE_HEADERS);
	const rows = A.map(A.drop(lines, 1), (line) => S.split(line, delimiter));
	const pick = (column: number): string[] =>
		column < 0
			? []
			: [
					...A.uniq(
						A.filter(
							A.map(rows, (row) => (row[column] ?? "").trim()),
							(cell) => cell !== "",
						),
					),
				];
	return { readings: rows.length, elements: pick(elementColumn), sampleIds: pick(sampleColumn) };
};

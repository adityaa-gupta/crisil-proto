import ExcelJS from "exceljs";
import {
  RawMetaRowSchema,
  RawCountryRowSchema,
  RawPillarRowSchema,
  RawScoreRowSchema,
  RawReferenceRowSchema,
} from "./schema";

export type SheetName = "meta" | "countries" | "pillars" | "scores" | "references";

export type RawRow = { __row: number; [column: string]: string | number };

export type SheetReadResult = {
  found: boolean;
  missingColumns: string[];
  rows: RawRow[];
};

export type ParsedWorkbook = {
  meta: SheetReadResult;
  countries: SheetReadResult;
  pillars: SheetReadResult;
  scores: SheetReadResult;
  references: SheetReadResult;
};

export type ParseWorkbookResult = { ok: true; workbook: ParsedWorkbook } | { ok: false; error: string };

// Column presence is derived from the row schemas in schema.ts, so there is
// one place that names what belongs in each tab.
const EXPECTED_COLUMNS: Record<SheetName, string[]> = {
  meta: Object.keys(RawMetaRowSchema.shape),
  countries: Object.keys(RawCountryRowSchema.shape),
  pillars: Object.keys(RawPillarRowSchema.shape),
  scores: Object.keys(RawScoreRowSchema.shape),
  references: Object.keys(RawReferenceRowSchema.shape),
};

export const SHEET_NAMES: SheetName[] = ["meta", "countries", "pillars", "scores", "references"];

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .trim()
    .toLowerCase();
}

function cellToString(value: ExcelJS.CellValue): string {
  if (value === null || value === undefined) {
    return "";
  }
  if (value instanceof Date) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "object") {
    if ("result" in value && value.result !== undefined) {
      return cellToString(value.result as ExcelJS.CellValue);
    }
    if ("richText" in value && Array.isArray(value.richText)) {
      return value.richText.map((run) => run.text).join("");
    }
    if ("text" in value && typeof value.text === "string") {
      return value.text;
    }
  }
  return String(value).trim();
}

function readSheet(workbook: ExcelJS.Workbook, sheetName: SheetName): SheetReadResult {
  const worksheet = workbook.worksheets.find((ws) => ws.name.trim().toLowerCase() === sheetName);
  const expectedColumns = EXPECTED_COLUMNS[sheetName];

  if (!worksheet) {
    return { found: false, missingColumns: expectedColumns, rows: [] };
  }

  const headerMap = new Map<string, number>();
  worksheet.getRow(1).eachCell({ includeEmpty: false }, (cell, colNumber) => {
    headerMap.set(normalizeHeader(cell.value), colNumber);
  });

  const missingColumns = expectedColumns.filter((column) => !headerMap.has(column));

  const rows: RawRow[] = [];
  for (let rowNumber = 2; rowNumber <= worksheet.actualRowCount; rowNumber++) {
    const row = worksheet.getRow(rowNumber);
    const rawRow: RawRow = { __row: rowNumber };
    for (const column of expectedColumns) {
      const colIndex = headerMap.get(column);
      rawRow[column] = colIndex ? cellToString(row.getCell(colIndex).value) : "";
    }
    const isBlank = expectedColumns.every((column) => rawRow[column] === "");
    if (!isBlank) {
      rows.push(rawRow);
    }
  }

  return { found: true, missingColumns, rows };
}

export async function parseWorkbook(buffer: Buffer): Promise<ParseWorkbookResult> {
  const workbook = new ExcelJS.Workbook();
  try {
    await workbook.xlsx.load(buffer as unknown as ExcelJS.Buffer);
  } catch {
    return { ok: false, error: "This file could not be read as an Excel workbook" };
  }

  const parsed = Object.fromEntries(
    SHEET_NAMES.map((name) => [name, readSheet(workbook, name)])
  ) as ParsedWorkbook;

  return { ok: true, workbook: parsed };
}

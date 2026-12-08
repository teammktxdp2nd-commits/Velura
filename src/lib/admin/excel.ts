import "server-only";
import ExcelJS from "exceljs";
import { manilaDateStr } from "./time";

export type ExcelColumn = { header: string; key: string; width?: number; numFmt?: string };

/** Builds an .xlsx download response with a bold header row and fixed column widths. */
export async function excelResponse(
  sheetName: string,
  columns: ExcelColumn[],
  rows: Record<string, string | number | boolean | null | undefined>[],
  filePrefix: string,
) {
  const wb = new ExcelJS.Workbook();
  wb.creator = "Velura Admin";
  wb.created = new Date();
  const ws = wb.addWorksheet(sheetName.slice(0, 31), { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = columns.map((c) => ({ header: c.header, key: c.key, width: c.width ?? 16, style: c.numFmt ? { numFmt: c.numFmt } : {} }));
  const header = ws.getRow(1);
  header.font = { bold: true, color: { argb: "FF2E2521" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF2EBE1" } };
  header.alignment = { vertical: "middle", wrapText: true };
  header.height = 22;
  for (const r of rows) ws.addRow(r);
  ws.eachRow((row, i) => {
    if (i > 1) row.alignment = { vertical: "top", wrapText: true };
  });
  if (rows.length) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: columns.length } };

  const buf = await wb.xlsx.writeBuffer();
  const filename = `${filePrefix}-${manilaDateStr()}.xlsx`;
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}

export const MONEY_FMT = "#,##0";

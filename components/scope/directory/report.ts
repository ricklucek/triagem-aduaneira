import {
  areas,
  cnpj,
  columns,
  exportFields,
  localDay,
  value,
  type Area,
  type Column,
  type RecordRow,
} from "./model";

export async function buildReport(
  area: Area,
  rows: RecordRow[],
  visible?: Column[],
) {
  const ExcelJS = await import("exceljs");
  const book = new ExcelJS.Workbook();
  book.creator = "Grupo Casco";
  const sheet = book.addWorksheet(areas[area], {
    views: [{ state: "frozen", xSplit: 1, ySplit: 1, showGridLines: false }],
  });
  const fields = exportFields(area, visible);
  const labels = [
    "Razão social",
    "Nome resumido",
    "CNPJ",
    ...fields.map((k) => columns[k]),
  ];
  sheet.columns = labels.map((header, i) => ({
    header,
    width:
      [44, 40, 23][i] ??
      (["da", "ae", "manager", "services"].includes(fields[i - 3]) ? 35 : 21),
  }));
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: labels.length },
  };
  for (const r of rows) {
    const row = sheet.addRow([
      r.client ?? "",
      r.alias ?? "",
      cnpj(r.cnpj),
      ...fields.map((k) =>
        k === "date" && r.date
          ? new Date(localDay(r.date) + "T00:00:00Z")
          : value(r, k),
      ),
    ]);
    row.alignment = { wrapText: true, vertical: "middle" };
    row.eachCell((cell) => {
      if (cell.value instanceof Date) cell.numFmt = "dd/mm/yyyy";
      if (row.number % 2 === 0)
        cell.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: { argb: "FFF3F5F8" },
        };
    });
  }
  const header = sheet.getRow(1);
  header.height = 25;
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF28282B" },
  };
  header.alignment = { vertical: "middle" };
  return book.xlsx.writeBuffer();
}

export async function downloadReport(
  area: Area,
  rows: RecordRow[],
  visible?: Column[],
) {
  const bytes = await buildReport(area, rows, visible);
  const url = URL.createObjectURL(
    new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download =
    "Casco-" +
    areas[area].replaceAll(" ", "-") +
    "-" +
    localDay(new Date().toISOString()) +
    ".xlsx";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

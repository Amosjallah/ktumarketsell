/**
 * Helper to download an array of JavaScript objects as a clean CSV file.
 */
export function exportToCsv(filename: string, rows: Record<string, any>[]) {
  if (!rows || !rows.length) {
    alert("No data available to export.");
    return;
  }

  // Extract headers
  const headers = Object.keys(rows[0]);
  const csvContent: string[] = [];

  // Add header row
  csvContent.push(headers.map((h) => `"${h.replace(/"/g, '""')}"`).join(","));

  // Add data rows
  for (const row of rows) {
    const values = headers.map((header) => {
      const val = row[header];
      if (val === null || val === undefined) return '""';
      if (typeof val === "object") return `"${JSON.stringify(val).replace(/"/g, '""')}"`;
      return `"${String(val).replace(/"/g, '""')}"`;
    });
    csvContent.push(values.join(","));
  }

  // Create Blob and trigger browser download
  const blob = new Blob([csvContent.join("\n")], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.setAttribute("href", url);
  link.setAttribute("download", filename.endsWith(".csv") ? filename : `${filename}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

import type { jsPDF as JsPDFDocument } from "jspdf";
import type { ApiOrder } from "../api/client";

type RGB = [number, number, number];

const GREEN: RGB = [6, 61, 50];
const TAN: RGB = [154, 119, 80];
const INK: RGB = [38, 51, 45];
const MUTED: RGB = [100, 116, 105];
const SAGE: RGB = [238, 242, 233];
const RULE: RGB = [218, 224, 214];
const WHITE: RGB = [255, 255, 255];

const dateLabel = (value: string | Date) =>
  new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

const capitalize = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

export async function createInvoicePdf(order: ApiOrder): Promise<Blob> {
  const [{ jsPDF }, { default: autoTable }] = await Promise.all([
    import("jspdf"),
    import("jspdf-autotable"),
  ]);
  const pdf = new jsPDF({ unit: "mm", format: "a4" });
  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 14;
  const right = pageWidth - margin;
  const currency = order.payment.currency || "INR";
  const money = (amount: number) =>
    `${currency} ${new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount)}`;

  const write = (
    text: string | string[],
    x: number,
    y: number,
    { size = 9, color = INK, bold = false, align = "left" as "left" | "right" } = {},
  ) => {
    pdf.setFont("helvetica", bold ? "bold" : "normal");
    pdf.setFontSize(size);
    pdf.setTextColor(...color);
    pdf.text(text, x, y, { align });
  };

  // Wraps at the current 9pt body size so long names or emails never overflow.
  const wrap = (text: string, width: number): string[] => {
    pdf.setFont("helvetica", "normal");
    pdf.setFontSize(9);
    return pdf.splitTextToSize(text, width);
  };

  // Header band
  pdf.setFillColor(...GREEN);
  pdf.rect(0, 0, pageWidth, 36, "F");
  write("ALPINE", margin, 19, { size: 24, color: WHITE, bold: true });
  write("Live better", margin, 26, { color: [200, 214, 206] });
  write("Invoice", right, 18, { size: 20, color: WHITE, bold: true, align: "right" });
  write(`INV-${order.reference}`, right, 26, { color: [200, 214, 206], align: "right" });

  // Three columns: order, customer, shipping
  const columnWidth = 56;
  const columns = [margin, margin + 63, margin + 126];

  const address = [
    order.customer.houseBuilding,
    order.customer.street,
    order.customer.area,
    order.customer.city,
    order.customer.state,
    order.customer.postalCode,
    order.customer.country,
    order.customer.address,
  ]
    .filter((part) => typeof part === "string" && part.trim())
    .join(", ");

  const blocks: [string, string[]][] = [
    [
      "Order details",
      [
        `Order ID: ${order.reference}`,
        `Order date: ${dateLabel(order.createdAt)}`,
        `Invoice date: ${dateLabel(new Date())}`,
      ],
    ],
    ["Billed to", [order.customer.name, order.customer.email, order.customer.phone]],
    ["Ship to", [address || "Not provided"]],
  ];

  let detailsEnd = 0;
  blocks.forEach(([title, rows], index) => {
    const lines = rows.flatMap((row) => wrap(String(row ?? ""), columnWidth));
    write(title, columns[index], 48, { size: 10, color: TAN, bold: true });
    write(lines, columns[index], 55);
    detailsEnd = Math.max(detailsEnd, 55 + lines.length * 4.2);
  });

  autoTable(pdf, {
    startY: detailsEnd + 6,
    head: [["Product", "Qty", "Unit price", "Amount"]],
    body: order.items.map((item) => [
      item.name,
      String(item.quantity),
      money(item.price),
      money(item.price * item.quantity),
    ]),
    theme: "plain",
    styles: {
      font: "helvetica",
      fontSize: 9,
      cellPadding: 3.2,
      textColor: INK,
      lineColor: RULE,
      lineWidth: { bottom: 0.2 },
    },
    headStyles: { fillColor: GREEN, textColor: WHITE, fontStyle: "bold" },
    columnStyles: {
      0: { cellWidth: "auto" },
      1: { halign: "center", cellWidth: 16 },
      2: { halign: "right", cellWidth: 34 },
      3: { halign: "right", cellWidth: 36 },
    },
    didParseCell: ({ section, column, cell }) => {
      if (section !== "head") return;
      if (column.index === 1) cell.styles.halign = "center";
      if (column.index > 1) cell.styles.halign = "right";
    },
    rowPageBreak: "avoid",
    margin: { left: margin, right: margin, bottom: 22 },
  });

  let y =
    (pdf as JsPDFDocument & { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ??
    detailsEnd;
  y += 10;
  if (y + 40 > pageHeight - 22) {
    pdf.addPage();
    y = 20;
  }

  // Payment details on the left
  write("Payment", margin, y, { size: 10, color: TAN, bold: true });
  const payment = [
    `Method: ${order.payment.platform}`,
    `Payment status: ${capitalize(String(order.payment.status))}`,
    `Order status: ${capitalize(order.status)}`,
  ].flatMap((row) => wrap(row, 75));
  write(payment, margin, y + 7);

  // Totals on the right
  const totalsX = right - 82;
  const totalLine = (label: string, value: string) => {
    write(label, totalsX + 4, y, { color: MUTED });
    write(value, right - 4, y, { align: "right" });
    y += 6.5;
  };
  totalLine("Product subtotal", money(order.subtotal));
  if (order.discount > 0) totalLine("Discount (already applied)", money(order.discount));
  totalLine("Shipping", money(order.shipping));

  pdf.setFillColor(...SAGE);
  pdf.roundedRect(totalsX, y - 2, 82, 13, 2, 2, "F");
  write("Total payable", totalsX + 4, y + 6, { size: 11, color: GREEN, bold: true });
  write(money(order.total), right - 4, y + 6, {
    size: 12,
    color: GREEN,
    bold: true,
    align: "right",
  });

  // Footer on every page
  const pages = pdf.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    pdf.setPage(page);
    pdf.setDrawColor(...RULE);
    pdf.setLineWidth(0.3);
    pdf.line(margin, pageHeight - 16, right, pageHeight - 16);
    write("Thank you for shopping with Alpine.", margin, pageHeight - 10, { color: MUTED });
    write(`Page ${page} of ${pages}`, right, pageHeight - 10, { color: MUTED, align: "right" });
  }

  return pdf.output("blob");
}
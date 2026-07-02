const PDFDocument = require('pdfkit');

// Import shared templates and helpers
const { appointment: appointmentTemplate } = require('../constant/pdfTemplates');

/**
 * Helper to collect PDFKit output into a Buffer.
 * @param {PDFDocument} doc
 * @returns {Promise<Buffer>}
 */
function collectPdfBuffer(doc) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    doc.on('data', (c) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
  });
}

/**
 * Generate a PDF appointment slip and return it as a Base64 string.
 * No file is written to disk.
 * @param {Object} appointmentData - Appointment record.
 * @returns {Promise<string>} Base64‑encoded PDF.
 */
async function generateSlipBase64(appointmentData) {
  const doc = new PDFDocument({ margin: 0, size: 'A4' });

  // Pull data and palette from the shared template
  const tmpl = appointmentTemplate(appointmentData);
  const palette = tmpl.palette;
  const data = tmpl.details;

  const PAGE_W = doc.page.width;
  const MARGIN = 48;
  const CONTENT_W = PAGE_W - MARGIN * 2;

  // ── HEADER BAND (simplified) ──────────────────────────────────────────────
  doc.rect(0, 0, PAGE_W, 80).fill(palette.headerBg);
  doc.rect(0, 72, PAGE_W, 8).fill(palette.headerAccent);

  // Simple text logo instead of complex graphics
  doc.fillColor(palette.white)
    .font('Helvetica-Bold')
    .fontSize(28)
    .text('MedLab', MARGIN, 25, { continued: true })
    .fillColor(palette.headerAccent)
    .text(' Healthcare');

  doc.fillColor('rgba(255,255,255,0.8)')
    .font('Helvetica')
    .fontSize(10)
    .text(tmpl.tagline, MARGIN, 55);

  doc.fillColor(palette.white)
    .font('Helvetica-Bold')
    .fontSize(12)
    .text('APPOINTMENT SLIP', 0, 30, { align: 'right', width: PAGE_W - MARGIN });

  doc.y = 100;

  // ── TOKEN & STATUS (simplified) ───────────────────────────────────────────
  const tokenBoxW = 160;
  const statusBoxW = 140;
  const tokenX = MARGIN;
  const statusX = PAGE_W - MARGIN - statusBoxW;
  const boxY = doc.y;
  const boxH = 50;

  if (data.tokenNumber) {
    doc.rect(tokenX, boxY, tokenBoxW, boxH)
      .fillAndStroke(palette.tokenBg, palette.tokenBorder);
    doc.fillColor(palette.muted)
      .font('Helvetica-Bold')
      .fontSize(8)
      .text('TOKEN', tokenX + 10, boxY + 8);
    doc.fillColor(palette.tokenText)
      .font('Helvetica-Bold')
      .fontSize(20)
      .text(String(data.tokenNumber), tokenX + 10, boxY + 22);
  }

  const rawStatus = data.status.trim().toLowerCase();
  let statusBg = palette.statusOrangeBg;
  let statusColor = palette.statusOrange;
  if (rawStatus === 'confirmed') { statusBg = palette.statusBlueBg; statusColor = palette.statusBlue; }
  else if (rawStatus === 'checked-in' || rawStatus === 'completed') { statusBg = palette.statusGreenBg; statusColor = palette.statusGreen; }
  else if (rawStatus === 'cancelled') { statusBg = palette.statusRedBg; statusColor = palette.statusRed; }

  doc.rect(statusX, boxY, statusBoxW, boxH)
    .fillAndStroke(statusBg, statusColor);
  doc.fillColor(palette.muted)
    .font('Helvetica-Bold')
    .fontSize(8)
    .text('STATUS', statusX + 10, boxY + 8);
  doc.fillColor(statusColor)
    .font('Helvetica-Bold')
    .fontSize(14)
    .text(data.status.toUpperCase(), statusX + 10, boxY + 22);

  doc.y = boxY + boxH + 20;

  // Simple divider
  const drawDivider = (label) => {
    const y = doc.y;
    doc.moveTo(MARGIN, y)
      .lineTo(PAGE_W - MARGIN, y)
      .strokeColor(palette.divider)
      .lineWidth(1)
      .stroke();
    doc.y = y + 10;
    if (label) {
      doc.fillColor(palette.headerBg)
        .font('Helvetica-Bold')
        .fontSize(9)
        .text(label.toUpperCase(), MARGIN, doc.y);
      doc.y += 4;
    }
  };

  drawDivider('Appointment Details');

  const rows = [];
  rows.push(['Appointment ID', `APT-${String(data.id).padStart(6, '0')}`]);
  rows.push(['Patient Name', data.patientName]);
  rows.push(['Consulting Doctor', data.doctorName]);
  rows.push(['Specialty', data.specialty]);
  rows.push(['Clinic', data.clinic]);
  rows.push(['Date', data.date]);
  rows.push(['Time', data.time]);
  if (data.reason) rows.push(['Reason', data.reason]);
  if (data.paymentMethod) rows.push(['Payment Method', data.paymentMethod]);

  const ROW_H = 24;
  const LABEL_W = 160;

  rows.forEach(([label, value], i) => {
    const rowY = doc.y;
    const bg = i % 2 === 0 ? palette.rowEven : palette.rowOdd;
    doc.rect(MARGIN, rowY, CONTENT_W, ROW_H).fill(bg);
    doc.fillColor(palette.muted)
      .font('Helvetica-Bold')
      .fontSize(9)
      .text(label, MARGIN + 8, rowY + 6, { width: LABEL_W });
    doc.fillColor(palette.dark)
      .font('Helvetica')
      .fontSize(9)
      .text(value, MARGIN + LABEL_W + 8, rowY + 6, { width: CONTENT_W - LABEL_W - 16 });
    doc.y = rowY + ROW_H;
  });

  doc.moveDown(1);

  // Optional notes
  if (data.notes) {
    drawDivider('Additional Notes');
    doc.fillColor(palette.text)
      .font('Helvetica')
      .fontSize(9)
      .text(data.notes, MARGIN, doc.y, { width: CONTENT_W });
  }

  // ── FOOTER (simplified) ───────────────────────────────────────────────────
  const footerY = doc.page.height - 50;
  doc.moveTo(MARGIN, footerY - 8)
     .lineTo(PAGE_W - MARGIN, footerY - 8)
     .strokeColor(palette.divider)
     .lineWidth(1)
     .stroke();

  doc.fillColor(palette.dark)
     .font('Helvetica-Bold')
     .fontSize(9)
     .text('Thank you for choosing MedLab!', MARGIN, footerY, { align: 'center', width: CONTENT_W });

  doc.fillColor(palette.muted)
     .font('Helvetica')
     .fontSize(8)
     .text(`Generated: ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`, MARGIN, footerY + 12, { align: 'center', width: CONTENT_W });

  // Finish PDF and return Base64
  const buffer = await collectPdfBuffer(doc);
  return buffer.toString('base64');
}

module.exports = {
  generateSlipBase64,
  generateSlip: generateSlipBase64
};


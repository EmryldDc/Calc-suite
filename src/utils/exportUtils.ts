import jsPDF from 'jspdf';
import { BeamConfig, AnalysisResult } from '../types/engineering';

/**
 * Exports beam calculation analysis to a structured CSV file.
 */
export function exportToCSV(config: BeamConfig, result: AnalysisResult) {
  const headers = ['Station (m)', 'Shear Force V (kN)', 'Bending Moment M (kN.m)'];
  const rows = result.dataPoints.map((dp) => [dp.x, dp.shear, dp.moment]);

  let csvContent = 'data:text/csv;charset=utf-8,';
  
  // Add metadata header
  csvContent += `# CIVIL ENGINEERING CALCULATOR SUITE REPORT\n`;
  csvContent += `# Date: ${new Date().toLocaleString()}\n`;
  csvContent += `# Beam Length: ${config.length} m\n`;
  csvContent += `# Support Type: ${config.supportType === 'simply-supported' ? 'Simply Supported' : 'Cantilever'}\n`;
  csvContent += `# Reactions: Ra=${result.reactions.Ra} kN, Rb=${result.reactions.Rb} kN, Ma=${result.reactions.Ma} kN.m\n`;
  csvContent += `# Max Abs Shear: ${result.maxShearAbs.value} kN at x=${result.maxShearAbs.location} m\n`;
  csvContent += `# Max Abs Moment: ${result.maxMomentAbs.value} kN.m at x=${result.maxMomentAbs.location} m\n\n`;

  csvContent += headers.join(',') + '\n';
  rows.forEach((row) => {
    csvContent += row.join(',') + '\n';
  });

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `beam_analysis_L${config.length}m_${Date.now()}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

/**
 * Generates a clean PDF Calculation Sheet for civil engineering records.
 */
export function exportToPDF(config: BeamConfig, result: AnalysisResult) {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 15;
  let y = margin;

  // Header Title Block
  doc.setFillColor(30, 41, 59); // Slate-800
  doc.rect(margin, y, pageWidth - 2 * margin, 24, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('STRUCTURAL BEAM CALCULATION SHEET', margin + 6, y + 10);

  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(`Project: Civil Engineering Calculator Suite | Date: ${new Date().toLocaleDateString()}`, margin + 6, y + 18);

  y += 30;

  // 1. Beam Configuration & Support Summary
  doc.setTextColor(30, 41, 59);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('1. BEAM GEOMETRY & APPLIED LOADS', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`• Support Type: ${config.supportType === 'simply-supported' ? 'Simply Supported Beam' : 'Cantilever Beam (Fixed at x = 0)'}`, margin + 4, y);
  y += 5;
  doc.text(`• Total Span Length (L): ${config.length} meters`, margin + 4, y);
  y += 5;
  doc.text(`• Total Applied Downward Load: ${result.totalVerticalLoad} kN`, margin + 4, y);
  y += 8;

  // Point Loads Table
  if (config.pointLoads.length > 0) {
    doc.setFont('helvetica', 'bold');
    doc.text('Point Loads:', margin + 4, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    config.pointLoads.forEach((pl, idx) => {
      doc.text(`   [P${idx + 1}] Magnitude: ${pl.magnitude} kN  |  Position: ${pl.position} m`, margin + 4, y);
      y += 5;
    });
  }

  // UDLs Table
  if (config.udls.length > 0) {
    y += 2;
    doc.setFont('helvetica', 'bold');
    doc.text('Uniformly Distributed Loads (UDLs):', margin + 4, y);
    y += 5;
    doc.setFont('helvetica', 'normal');
    config.udls.forEach((udl, idx) => {
      doc.text(`   [w${idx + 1}] Magnitude: ${udl.magnitude} kN/m  |  Span: x = ${udl.startPos}m to ${udl.endPos}m`, margin + 4, y);
      y += 5;
    });
  }

  y += 6;
  doc.setLineWidth(0.4);
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // 2. Support Reactions
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('2. SUPPORT REACTIONS', margin, y);
  y += 7;

  // Reactions Box
  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y, pageWidth - 2 * margin, 20, 3, 3, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);

  if (config.supportType === 'simply-supported') {
    doc.text(`Reaction Ra (at x = 0m):`, margin + 8, y + 8);
    doc.setTextColor(37, 99, 235);
    doc.text(`${result.reactions.Ra} kN (Upward)`, margin + 60, y + 8);

    doc.setTextColor(15, 23, 42);
    doc.text(`Reaction Rb (at x = ${config.length}m):`, margin + 8, y + 14);
    doc.setTextColor(37, 99, 235);
    doc.text(`${result.reactions.Rb} kN (Upward)`, margin + 60, y + 14);
  } else {
    doc.text(`Reaction Ra (at x = 0m):`, margin + 8, y + 8);
    doc.setTextColor(37, 99, 235);
    doc.text(`${result.reactions.Ra} kN (Upward)`, margin + 60, y + 8);

    doc.setTextColor(15, 23, 42);
    doc.text(`Fixed Moment Ma (at x = 0m):`, margin + 8, y + 14);
    doc.setTextColor(225, 29, 72);
    doc.text(`${result.reactions.Ma} kN·m (Anti-clockwise)`, margin + 60, y + 14);
  }

  y += 28;

  // 3. Critical Design Forces Summary
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(30, 41, 59);
  doc.text('3. CRITICAL DESIGN VALUES (MAX SHEAR & MOMENT)', margin, y);
  y += 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`• Max Positive Shear Force (+V): ${result.maxPositiveShear.value} kN at x = ${result.maxPositiveShear.location} m`, margin + 4, y);
  y += 5;
  doc.text(`• Max Negative Shear Force (-V): ${result.maxNegativeShear.value} kN at x = ${result.maxNegativeShear.location} m`, margin + 4, y);
  y += 5;
  doc.text(`• Governing Shear (|V_max|): ${result.maxShearAbs.value} kN at x = ${result.maxShearAbs.location} m`, margin + 4, y);
  y += 7;
  doc.text(`• Max Positive Bending Moment (+M): ${result.maxBendingMoment.value} kN·m at x = ${result.maxBendingMoment.location} m`, margin + 4, y);
  y += 5;
  doc.text(`• Max Negative Bending Moment (-M): ${result.minBendingMoment.value} kN·m at x = ${result.minBendingMoment.location} m`, margin + 4, y);
  y += 5;
  doc.text(`• Governing Moment (|M_max|): ${result.maxMomentAbs.value} kN·m at x = ${result.maxMomentAbs.location} m`, margin + 4, y);

  if (result.zeroShearPoints.length > 0) {
    y += 5;
    doc.text(`• Zero Shear Locations (Peak Moments): x = ${result.zeroShearPoints.join(', ')} m`, margin + 4, y);
  }

  y += 10;
  doc.setLineWidth(0.4);
  doc.setDrawColor(203, 213, 225);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  // 4. Key Stations Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text('4. KEY STATION RESULTS TABLE', margin, y);
  y += 7;

  // Table Headers
  const colX = margin;
  const colV = margin + 35;
  const colM = margin + 75;
  const colDesc = margin + 115;

  doc.setFillColor(226, 232, 240);
  doc.rect(margin, y, pageWidth - 2 * margin, 7, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('Station x (m)', colX + 2, y + 5);
  doc.text('Shear Force V (kN)', colV, y + 5);
  doc.text('Moment M (kN·m)', colM, y + 5);
  doc.text('Station Description', colDesc, y + 5);

  y += 7;
  doc.setFont('helvetica', 'normal');

  result.stations.forEach((st, i) => {
    if (y > 270) {
      doc.addPage();
      y = margin;
    }

    if (i % 2 === 1) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y, pageWidth - 2 * margin, 6, 'F');
    }

    doc.text(`${st.x.toFixed(2)}`, colX + 2, y + 4.5);
    doc.text(`${st.shear.toFixed(2)}`, colV, y + 4.5);
    doc.text(`${st.moment.toFixed(2)}`, colM, y + 4.5);
    doc.text(`${st.description}`, colDesc, y + 4.5);
    y += 6;
  });

  // Footer note
  y += 10;
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('Generated by Civil Engineering Calculator Suite. All calculations subject to structural verification.', margin, y);

  doc.save(`structural_beam_report_L${config.length}m_${Date.now()}.pdf`);
}

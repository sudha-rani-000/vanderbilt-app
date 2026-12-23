import PDFDocument from 'pdfkit';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const Q = JSON.parse(fs.readFileSync(path.join(here, '../../../shared/questions.json'), 'utf8'));
export const questions = Q;

const label = (scale, v) => (scale === 'symptom' ? Q.symptomScale : Q.performanceScale).find((s) => s.value === v)?.en ?? String(v);
const medLabel = (v) => Q.medicationStatus.options.find((o) => o.value === v)?.en ?? v;

/**
 * Builds the PDF report. English only: the standard PDF fonts cannot render Telugu, and the
 * original form wording is English. (To add Telugu, embed a Noto Sans Telugu font.)
 */
export function buildReport(a, { generatedBy } = {}) {
  const doc = new PDFDocument({ size: 'A4', margin: 40, info: { Title: `Vanderbilt Teacher Assessment ${a.recordId}`, Author: 'Rama Reddy Clinics' } });
  const W = doc.page.width - 80;

  const footer = () => {
    const saved = doc.page.margins.bottom; const sy = doc.y;
    doc.page.margins.bottom = 0; // allow drawing in the margin without triggering a new page
    doc.font('Helvetica').fontSize(7).fillColor('#666').text(
      'Confidential patient information. Screening-scale responses only - this report is not a diagnosis. Interpretation requires a qualified clinician.',
      40, doc.page.height - 30, { width: W, align: 'center', lineBreak: true });
    doc.page.margins.bottom = saved; doc.y = sy;
  };
  doc.on('pageAdded', () => { doc.y = 40; footer(); doc.x = 40; doc.y = 40; });
  footer();

  const X = 40;
  const LIMIT = () => doc.page.height - 60;
  const need = (h) => { if (doc.y + h > LIMIT()) doc.addPage(); };
  const T = (str, o = {}) => doc.text(str, X, doc.y, { width: W, ...o });

  doc.fillColor('#0b4f6c').font('Helvetica-Bold').fontSize(18); T('Rama Reddy Clinics', { align: 'center' });
  doc.fontSize(11).fillColor('#000'); T('NICHQ Vanderbilt Assessment Scale - TEACHER Informant', { align: 'center' });
  doc.font('Helvetica').fontSize(9).fillColor('#444');
  T(`Record ID: ${a.recordId}    Generated: ${new Date().toISOString().slice(0, 10)}${generatedBy ? `    By: ${generatedBy}` : ''}`, { align: 'center' });
  doc.moveDown(0.8);

  const row = (k, v) => {
    need(14);
    doc.font('Helvetica-Bold').fontSize(9).fillColor('#000').text(`${k}: `, X, doc.y, { width: W, continued: true })
      .font('Helvetica').text(String(v || '-'));
  };
  row('Child\u2019s Name', a.student.name); row('Grade Level', a.student.gradeLevel);
  row('Date of Birth', a.student.dateOfBirth); row('School', a.student.schoolName);
  row('Teacher\u2019s Name', a.teacher.name); row('Class Name/Period', a.teacher.classNamePeriod); row('Class Time', a.teacher.classTime);
  row('Today\u2019s Date', a.assessmentDate);
  row('Time able to evaluate behaviors', `${a.observationPeriod.value} ${a.observationPeriod.unit}`);
  row('Evaluation based on a time when the child', medLabel(a.medicationStatus));
  doc.moveDown(0.6);

  const RW = 150; // width of the response column
  for (const s of Q.sections) {
    need(60);
    doc.font('Helvetica-Bold').fontSize(11).fillColor('#0b4f6c'); T(s.title.en);
    doc.moveDown(0.2);
    for (const it of Q.items.filter((i) => i.n >= s.from && i.n <= s.to)) {
      const v = a.responses[String(it.n)];
      const txt = `${it.n}. ${it.en}`;
      doc.font('Helvetica').fontSize(9);
      const h = doc.heightOfString(txt, { width: W - RW - 10 });
      need(h + 4);
      const y = doc.y;
      doc.fillColor('#000').text(txt, X, y, { width: W - RW - 10 });
      doc.font('Helvetica-Bold').text(`${v} - ${label(s.scale, v)}`, X + W - RW, y, { width: RW, align: 'right' });
      doc.y = y + h + 3;
    }
    doc.moveDown(0.4);
  }

  need(200);
  doc.font('Helvetica-Bold').fontSize(11).fillColor('#0b4f6c'); T('For Office Use Only (counts and totals as printed on the form)');
  doc.moveDown(0.2);
  for (const f of Q.officeUseFields) {
    need(14);
    doc.font('Helvetica').fontSize(9).fillColor('#000').text(`${f.en}: `, X, doc.y, { width: W, continued: true })
      .font('Helvetica-Bold').text(String(a.scores[f.key]));
  }

  const block = (title, body) => {
    doc.moveDown(0.6); need(40);
    doc.font('Helvetica-Bold').fontSize(10).fillColor('#000'); T(title);
    doc.font('Helvetica').fontSize(9); T(body);
  };
  if (a.comments) block('Comments (teacher)', a.comments);
  if (a.doctorNotes) block('Clinician notes', a.doctorNotes);

  doc.end();
  return doc;
}

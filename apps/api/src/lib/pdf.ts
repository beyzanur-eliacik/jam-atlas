/**
 * Dis bagimlilik gerektirmeyen hafif PDF 1.4 tablo/rapor ureticisi.
 * Turkce karakterleri ASCII'ye donusturerek standart Type1 Helvetica ile
 * tum PDF okuyucularinda deterministik goruntuleme saglar.
 */
function normalizePdfText(input: string): string {
  const map: Record<string, string> = {
    ç: 'c',
    Ç: 'C',
    ğ: 'g',
    Ğ: 'G',
    ı: 'i',
    İ: 'I',
    ö: 'o',
    Ö: 'O',
    ş: 's',
    Ş: 'S',
    ü: 'u',
    Ü: 'U',
    '₺': 'TRY ',
  };
  return input
    .replace(/[çÇğĞıİöÖşŞüÜ₺]/g, (ch) => map[ch] ?? ch)
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

export function buildSimplePdf(title: string, lines: readonly string[]): Buffer {
  const pageLines = [title, '', ...lines].slice(0, 48);
  const textOps: string[] = ['BT', '/F1 11 Tf', '40 790 Td', '14 TL'];

  pageLines.forEach((line, idx) => {
    const safe = normalizePdfText(line).slice(0, 105);
    if (idx === 0) {
      textOps.push('/F1 14 Tf', `(${safe}) Tj`, '/F1 9 Tf', 'T*');
    } else {
      textOps.push(`(${safe}) Tj`, 'T*');
    }
  });
  textOps.push('ET');

  const stream = textOps.join('\n');
  const objects: string[] = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >> endobj',
    '4 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
    `5 0 obj << /Length ${Buffer.byteLength(stream, 'utf8')} >> stream\n${stream}\nendstream endobj`,
  ];

  let body = '%PDF-1.4\n';
  const offsets: number[] = [0];

  for (const obj of objects) {
    offsets.push(Buffer.byteLength(body, 'utf8'));
    body += `${obj}\n`;
  }

  const xrefOffset = Buffer.byteLength(body, 'utf8');
  body += `xref\n0 ${objects.length + 1}\n`;
  body += '0000000000 65535 f \n';
  for (let i = 1; i < offsets.length; i += 1) {
    body += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(body, 'utf8');
}

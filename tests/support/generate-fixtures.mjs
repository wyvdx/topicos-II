import fs from 'node:fs';
import path from 'node:path';

export function buildPdf(text) {
  const cleanText = String(text).replace(/[()\\]/g, '');
  const stream = `BT /F1 12 Tf 50 750 Td (${cleanText}) Tj ET`;
  const objects = [
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n',
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n',
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 5 0 R >> >> /Contents 4 0 R >>\nendobj\n',
    `4 0 obj\n<< /Length ${Buffer.byteLength(stream, 'utf8')} >>\nstream\n${stream}\nendstream\nendobj\n`,
    '5 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>\nendobj\n',
  ];

  const header = '%PDF-1.4\n';
  let body = '';
  const offsets = [0];
  let cursor = Buffer.byteLength(header, 'utf8');

  for (const obj of objects) {
    offsets.push(cursor);
    body += obj;
    cursor += Buffer.byteLength(obj, 'utf8');
  }

  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    xref += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${cursor}\n%%EOF`;
  return Buffer.from(header + body + xref + trailer, 'utf8');
}

export function buildPdfWithSize(text, targetBytes) {
  const base = buildPdf(text);
  const prefix = Buffer.from('\n% PADDING: ', 'utf8');
  const suffix = Buffer.from('\n', 'utf8');
  const missingBytes = targetBytes - base.length - prefix.length - suffix.length;
  return Buffer.concat([base, prefix, Buffer.alloc(missingBytes, 'X'), suffix]);
}

export function ensureFixtures(outDir = path.resolve('test_fixtures')) {
  fs.mkdirSync(outDir, { recursive: true });

  const tenMb = 10 * 1024 * 1024;
  const files = {
    'cafe.pdf': buildPdf(
      'O cafe e uma bebida produzida a partir dos graos torrados do cafeeiro. O Brasil e o maior produtor e exportador mundial de cafe. A cafeina e seu principal estimulante.',
    ),
    'arquivo.txt': Buffer.from('Este e um arquivo de texto comum, nao PDF.', 'utf8'),
    'falso.pdf': Buffer.from('Este conteudo e texto puro e NAO e um PDF valido.', 'utf8'),
    'falso1.pdf': Buffer.from('Corrupted PDF file 1 - invalid content.', 'utf8'),
    'falso2.pdf': Buffer.from('Corrupted PDF file 2 - invalid content.', 'utf8'),
    'size_9_9mb.pdf': buildPdfWithSize(
      'Documento com tamanho 9.9 MB abaixo do limite.',
      Math.round(9.9 * 1024 * 1024),
    ),
    'size_10_0mb_exact.pdf': buildPdfWithSize(
      'Documento com tamanho exatamente 10.0 MB no limite.',
      tenMb,
    ),
    'size_10_1mb.pdf': buildPdfWithSize(
      'Documento com tamanho 10.1 MB acima do limite.',
      Math.round(10.1 * 1024 * 1024),
    ),
  };

  for (let i = 1; i <= 6; i++) {
    files[`doc_${i}.pdf`] = buildPdf(
      `Documento de teste numero ${i}. Conteudo valido para ingestao no chatbot.`,
    );
  }

  for (const [name, content] of Object.entries(files)) {
    const filePath = path.join(outDir, name);
    const sameSize = fs.existsSync(filePath) && fs.statSync(filePath).size === content.length;
    if (!sameSize) {
      fs.writeFileSync(filePath, content);
    }
  }

  return outDir;
}

if (process.argv[1] && process.argv[1].endsWith('generate-fixtures.mjs')) {
  const dir = ensureFixtures();
  console.log(`Fixtures prontas em ${dir}`);
}

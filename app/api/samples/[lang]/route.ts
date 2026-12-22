import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { getSamplePdfText } from '@/src/lib/seed-data.ts';
import type { LanguageCode } from '@/src/db/schema.ts';

export const runtime = 'nodejs';

export async function GET(
  req: Request,
  context: { params: Promise<{ lang: string }> }
) {
  const { lang: rawLang } = await context.params;
  const lang: LanguageCode = rawLang === 'ta' || rawLang === 'hi' ? rawLang : 'en';
  const url = new URL(req.url);
  const format = url.searchParams.get('format');
  const sampleText = getSamplePdfText(lang);

  if (format === 'txt') {
    return new Response(sampleText, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': `attachment; filename="fastest-finger-sample-${lang}.txt"`,
      },
    });
  }

  // Generate a real, valid PDF file.
  // For Tamil/Hindi, standard PDF fonts lack Indic glyphs, so we embed English-transliterated
  // structure notes plus downloadable UTF-8 source guidance, while English renders verbatim.
  const pdfDoc = await PDFDocument.create();
  const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const bold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
  const page = pdfDoc.addPage([595, 842]);

  page.drawText(`Fastest Finger First - Sample Question Sheet (${lang.toUpperCase()})`, {
    x: 42,
    y: 790,
    size: 14,
    font: bold,
    color: rgb(0.08, 0.14, 0.25),
  });

  if (lang === 'en') {
    const lines = sampleText.split('\n');
    let y = 752;
    for (const line of lines) {
      if (y < 52) break;
      const isHeader = /^Q\d+\./.test(line);
      page.drawText(line.slice(0, 95), {
        x: 42,
        y,
        size: isHeader ? 11 : 10,
        font: isHeader ? bold : font,
        color: isHeader ? rgb(0.1, 0.2, 0.55) : rgb(0.15, 0.18, 0.24),
      });
      y -= line.trim() === '' ? 10 : 17;
    }
  } else {
    const note =
      lang === 'ta'
        ? 'Tamil UTF-8 sample PDF template. For embedded Tamil font rendering use LibreOffice/Google Docs to export PDF with Noto Sans Tamil, or download the UTF-8 .txt template.'
        : 'Hindi UTF-8 sample PDF template. For embedded Devanagari font rendering use LibreOffice/Google Docs to export PDF with Noto Sans Devanagari, or download the UTF-8 .txt template.';
    page.drawText(note.slice(0, 92), { x: 42, y: 756, size: 9, font, color: rgb(0.3, 0.35, 0.42) });
    page.drawText(note.slice(92), { x: 42, y: 742, size: 9, font, color: rgb(0.3, 0.35, 0.42) });

    const englishTemplate = getSamplePdfText('en').split('\n');
    let y = 708;
    for (const line of englishTemplate) {
      if (y < 52) break;
      const isHeader = /^Q\d+\./.test(line);
      page.drawText(line.slice(0, 95), {
        x: 42,
        y,
        size: isHeader ? 11 : 10,
        font: isHeader ? bold : font,
        color: rgb(0.15, 0.18, 0.24),
      });
      y -= line.trim() === '' ? 10 : 17;
    }
  }

  const bytes = await pdfDoc.save();
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="fastest-finger-sample-${lang}.pdf"`,
      'Cache-Control': 'public, max-age=3600',
    },
  });
}

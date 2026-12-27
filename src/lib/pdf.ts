import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from 'pdf-lib';

const A4_WIDTH = 595.28;
const A4_HEIGHT = 841.89;

const COLOR_BRAND = rgb(7 / 255, 61 / 255, 50 / 255);
const COLOR_GOLD = rgb(182 / 255, 154 / 255, 85 / 255);
const COLOR_TEXT = rgb(34 / 255, 34 / 255, 34 / 255);
const COLOR_MUTED = rgb(90 / 255, 90 / 255, 90 / 255);
const COLOR_LINE = rgb(215 / 255, 215 / 255, 215 / 255);

/** Normalize characters outside WinAnsi so pdf-lib standard fonts never throw. */
function toWinAnsi(input: string): string {
  return input
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/[–—]/g, '-')
    .replace(/…/g, '...')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, '?');
}

function wrapText(text: string, font: PDFFont, size: number, maxWidth: number): string[] {
  const words = toWinAnsi(text).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [''];
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (font.widthOfTextAtSize(candidate, size) <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export class SimplePdfBuilder {
  private readonly doc: PDFDocument;
  private page: PDFPage;
  private readonly regular: PDFFont;
  private readonly bold: PDFFont;
  private readonly margin: number;
  private y: number;

  private constructor(doc: PDFDocument, page: PDFPage, regular: PDFFont, bold: PDFFont, margin: number) {
    this.doc = doc;
    this.page = page;
    this.regular = regular;
    this.bold = bold;
    this.margin = margin;
    this.y = A4_HEIGHT - margin;
  }

  static async create(options: { title: string; author: string; margin?: number }): Promise<SimplePdfBuilder> {
    const doc = await PDFDocument.create();
    doc.setTitle(toWinAnsi(options.title));
    doc.setAuthor(toWinAnsi(options.author));
    const regular = await doc.embedFont(StandardFonts.Helvetica);
    const bold = await doc.embedFont(StandardFonts.HelveticaBold);
    const page = doc.addPage([A4_WIDTH, A4_HEIGHT]);
    return new SimplePdfBuilder(doc, page, regular, bold, options.margin ?? 48);
  }

  private get contentWidth(): number {
    return A4_WIDTH - this.margin * 2;
  }

  private ensureSpace(needed: number) {
    if (this.y - needed < this.margin) {
      this.page = this.doc.addPage([A4_WIDTH, A4_HEIGHT]);
      this.y = A4_HEIGHT - this.margin;
    }
  }

  header(title: string, subtitle: string) {
    const cleanTitle = toWinAnsi(title);
    const cleanSubtitle = toWinAnsi(subtitle);
    const titleWidth = this.bold.widthOfTextAtSize(cleanTitle, 17);
    this.page.drawText(cleanTitle, {
      x: (A4_WIDTH - titleWidth) / 2,
      y: this.y,
      size: 17,
      font: this.bold,
      color: COLOR_BRAND,
    });
    this.y -= 18;

    const subWidth = this.regular.widthOfTextAtSize(cleanSubtitle, 10);
    this.page.drawText(cleanSubtitle, {
      x: (A4_WIDTH - subWidth) / 2,
      y: this.y,
      size: 10,
      font: this.regular,
      color: COLOR_MUTED,
    });
    this.y -= 14;
    this.divider(COLOR_GOLD);
    this.y -= 8;
  }

  divider(color = COLOR_LINE) {
    this.ensureSpace(12);
    this.page.drawLine({
      start: { x: this.margin, y: this.y },
      end: { x: A4_WIDTH - this.margin, y: this.y },
      thickness: 1,
      color,
    });
    this.y -= 14;
  }

  sectionTitle(text: string) {
    this.y -= 6;
    this.ensureSpace(22);
    this.page.drawText(toWinAnsi(text), {
      x: this.margin,
      y: this.y,
      size: 12,
      font: this.bold,
      color: COLOR_BRAND,
    });
    this.y -= 18;
  }

  line(text: string, options?: { size?: number; muted?: boolean; align?: 'left' | 'center' | 'right'; bold?: boolean }) {
    const size = options?.size ?? 10;
    const font = options?.bold ? this.bold : this.regular;
    const color = options?.muted ? COLOR_MUTED : COLOR_TEXT;
    const lines = wrapText(text, font, size, this.contentWidth);
    const lineHeight = size + 4;
    this.ensureSpace(lines.length * lineHeight + 2);

    for (const part of lines) {
      let x = this.margin;
      if (options?.align === 'center') {
        x = (A4_WIDTH - font.widthOfTextAtSize(part, size)) / 2;
      } else if (options?.align === 'right') {
        x = A4_WIDTH - this.margin - font.widthOfTextAtSize(part, size);
      }
      this.page.drawText(part, { x, y: this.y, size, font, color });
      this.y -= lineHeight;
    }
  }

  keyValue(label: string, value: string, labelWidth = 230) {
    const size = 10;
    const valueMaxWidth = Math.max(120, this.contentWidth - labelWidth);
    const valueLines = wrapText(value, this.regular, size, valueMaxWidth);
    const lineHeight = 14;
    this.ensureSpace(valueLines.length * lineHeight + 4);

    this.page.drawText(toWinAnsi(label), {
      x: this.margin,
      y: this.y,
      size,
      font: this.regular,
      color: COLOR_MUTED,
    });

    for (let i = 0; i < valueLines.length; i++) {
      this.page.drawText(valueLines[i], {
        x: this.margin + labelWidth,
        y: this.y - i * lineHeight,
        size,
        font: this.regular,
        color: COLOR_TEXT,
      });
    }
    this.y -= valueLines.length * lineHeight + 4;
  }

  spacer(height = 10) {
    this.y -= height;
  }

  async save(): Promise<Uint8Array> {
    return this.doc.save();
  }
}

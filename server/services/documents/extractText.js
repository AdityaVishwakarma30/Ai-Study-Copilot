const fs = require('fs/promises');
const pdfParse = require('pdf-parse');
const mammoth = require('mammoth');
const JSZip = require('jszip');

function normalizeWhitespace(text = '') {
  return text
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function decodeXmlEntities(str = '') {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

async function extractPdf(filePath) {
  const buffer = await fs.readFile(filePath);
  const pages = [];

  const options = {
    pagerender: async (pageData) => {
      const textContent = await pageData.getTextContent({
        normalizeWhitespace: false,
        disableCombineTextItems: false,
      });

      let lastY;
      let pageText = '';
      for (const item of textContent.items) {
        if (lastY === item.transform[5] || lastY === undefined) {
          pageText += item.str;
        } else {
          pageText += `\n${item.str}`;
        }
        lastY = item.transform[5];
      }

      const cleaned = normalizeWhitespace(pageText);
      pages.push({
        pageNumber: pages.length + 1,
        sectionTitle: `Page ${pages.length + 1}`,
        text: cleaned,
      });

      return cleaned;
    },
  };

  const data = await pdfParse(buffer, options);
  const nonEmptyPages = pages.filter((p) => p.text.length > 0);
  const fullText = normalizeWhitespace(
    nonEmptyPages.map((p) => p.text).join('\n\n') || data.text || ''
  );

  return {
    pageCount: data.numpages || pages.length || 1,
    pages: nonEmptyPages,
    fullText,
  };
}

async function extractDocx(filePath) {
  const result = await mammoth.extractRawText({ path: filePath });
  const fullText = normalizeWhitespace(result.value || '');

  if (!fullText) {
    return { pageCount: 0, pages: [], fullText: '' };
  }

  // Group paragraphs into ~1800-char sections for clean citation references
  const paragraphs = fullText.split(/\n{2,}/);
  const pages = [];
  let buffer = '';

  for (const para of paragraphs) {
    if (buffer && buffer.length + para.length > 1800) {
      pages.push({
        pageNumber: pages.length + 1,
        sectionTitle: `Section ${pages.length + 1}`,
        text: buffer.trim(),
      });
      buffer = para;
    } else {
      buffer = buffer ? `${buffer}\n\n${para}` : para;
    }
  }
  if (buffer.trim()) {
    pages.push({
      pageNumber: pages.length + 1,
      sectionTitle: `Section ${pages.length + 1}`,
      text: buffer.trim(),
    });
  }

  return {
    pageCount: pages.length,
    pages,
    fullText,
  };
}

async function extractPptx(filePath) {
  const buffer = await fs.readFile(filePath);
  const zip = await JSZip.loadAsync(buffer);

  const slidePaths = Object.keys(zip.files)
    .filter((name) => /^ppt\/slides\/slide\d+\.xml$/i.test(name))
    .sort((a, b) => {
      const numA = Number(a.match(/slide(\d+)\.xml/i)?.[1] || 0);
      const numB = Number(b.match(/slide(\d+)\.xml/i)?.[1] || 0);
      return numA - numB;
    });

  const pages = [];
  for (let i = 0; i < slidePaths.length; i += 1) {
    const xml = await zip.files[slidePaths[i]].async('string');
    // Extract text runs inside <a:t> or <a:t ...> (never <a:tab>/<a:tbl>) and preserve paragraph breaks
    const withBreaks = xml.replace(/<\/a:p>/g, '\n');
    const matches = [...withBreaks.matchAll(/<a:t(?:\s[^>]*)?>([\s\S]*?)<\/a:t>|\n/g)];
    let slideRaw = '';
    for (const m of matches) {
      if (m[0] === '\n') {
        slideRaw += '\n';
      } else if (m[1]) {
        const cleanRun = decodeXmlEntities(m[1]).replace(/<[^>]+>/g, '');
        slideRaw += `${cleanRun} `;
      }
    }

    const cleaned = normalizeWhitespace(slideRaw);
    if (cleaned) {
      const firstLine = cleaned.split('\n')[0]?.slice(0, 70) || '';
      pages.push({
        pageNumber: i + 1,
        sectionTitle: firstLine ? `Slide ${i + 1}: ${firstLine}` : `Slide ${i + 1}`,
        text: cleaned,
      });
    }
  }

  const fullText = normalizeWhitespace(pages.map((p) => p.text).join('\n\n'));
  return {
    pageCount: slidePaths.length || pages.length,
    pages,
    fullText,
  };
}

async function extractDocumentText(filePath, fileType) {
  if (fileType === 'PDF') return extractPdf(filePath);
  if (fileType === 'DOCX') return extractDocx(filePath);
  if (fileType === 'PPTX') return extractPptx(filePath);
  throw new Error(`Unsupported document type: ${fileType}`);
}

module.exports = { extractDocumentText };

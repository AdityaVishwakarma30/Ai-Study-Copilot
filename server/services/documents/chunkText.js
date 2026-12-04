/**
 * Split extracted pages/slides into overlapping chunks suitable for AI context & RAG.
 */
function chunkDocumentPages(pages = [], options = {}) {
  const maxChars = options.maxChars || 1000;
  const overlapChars = options.overlapChars || 140;
  const chunks = [];

  for (const page of pages) {
    const text = (page.text || '').trim();
    if (!text) continue;

    if (text.length <= maxChars) {
      chunks.push({
        chunkIndex: chunks.length,
        content: text,
        pageNumber: page.pageNumber || 1,
        sectionTitle: page.sectionTitle || `Page ${page.pageNumber || 1}`,
        tokenEstimate: Math.ceil(text.length / 4),
      });
      continue;
    }

    let start = 0;
    while (start < text.length) {
      let end = Math.min(start + maxChars, text.length);

      // Prefer breaking on a sentence or whitespace boundary when not at end of page
      if (end < text.length) {
        const lastPeriod = text.lastIndexOf('. ', end);
        const lastSpace = text.lastIndexOf(' ', end);
        if (lastPeriod > start + maxChars * 0.55) {
          end = lastPeriod + 1;
        } else if (lastSpace > start + maxChars * 0.55) {
          end = lastSpace;
        }
      }

      const slice = text.slice(start, end).trim();
      if (slice) {
        chunks.push({
          chunkIndex: chunks.length,
          content: slice,
          pageNumber: page.pageNumber || 1,
          sectionTitle: page.sectionTitle || `Page ${page.pageNumber || 1}`,
          tokenEstimate: Math.ceil(slice.length / 4),
        });
      }

      if (end >= text.length) break;
      start = Math.max(end - overlapChars, start + 1);
    }
  }

  return chunks;
}

module.exports = { chunkDocumentPages };

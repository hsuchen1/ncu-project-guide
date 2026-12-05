/**
 * 瀏覽器端附件文字擷取工具
 * 支援直接於前端解析 TXT／MD／CSV、PDF（pdfjs-dist，停用 eval）與 DOCX（fflate 解壓 word/document.xml），
 * 並限制單檔上限 12 MB、彙整總文字上限 24,000 字，避免超出模型上下文額度。
 */
export const acceptedFiles = '.txt,.md,.csv,.pdf,.docx';

/** 讀取使用者附加的參考檔案並整理成帶檔名標記的純文字段落。 */
export async function readAttachments(files: File[]) {
  const parts: string[] = [];
  for (const file of files) {
    if (file.size > 12 * 1024 * 1024)
      throw Error(file.name + ' 超過 12 MB，請縮小或貼上相關段落。');
    const ext = file.name.split('.').pop()?.toLowerCase();
    let content = '';
    if (ext === 'pdf') {
      const pdf = await import('pdfjs-dist');
      pdf.GlobalWorkerOptions.workerSrc = (
        await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
      ).default;
      const doc = await pdf.getDocument({
        data: await file.arrayBuffer(),
        isEvalSupported: false,
      }).promise;
      try {
        for (let n = 1; n <= doc.numPages; n++) {
          const page = await doc.getPage(n);
          const items = (await page.getTextContent()).items;
          const line = items
            .map((i) => ('str' in i ? i.str : ''))
            .join(' ')
            .trim();
          if (line) content += '\n第 ' + n + ' 頁\n' + line;
          if (content.length > 24000) break;
        }
      } finally {
        await doc.destroy();
      }
    } else if (ext === 'docx') {
      const { unzipSync, strFromU8 } = await import('fflate');
      const entry = unzipSync(new Uint8Array(await file.arrayBuffer()), {
        filter: (f) =>
          f.name === 'word/document.xml' && f.originalSize <= 8 * 1024 * 1024,
      })['word/document.xml'];
      if (!entry) throw Error(file.name + ' 無法讀取正文');
      const xml = new DOMParser().parseFromString(
        strFromU8(entry),
        'application/xml',
      );
      content = Array.from(xml.getElementsByTagNameNS('*', 'p'), (p) =>
        Array.from(
          p.getElementsByTagNameNS('*', 't'),
          (t) => t.textContent,
        ).join(''),
      ).join('\n');
    } else if (ext && ['txt', 'md', 'csv'].includes(ext)) {
      content = await file.text();
    } else
      throw Error(
        file.name + ' 格式尚未支援，請使用 TXT、MD、CSV、PDF 或 DOCX。',
      );
    if (!content.trim())
      throw Error(file.name + ' 沒有可擷取文字，掃描檔請先轉文字。');
    parts.push('【附件：' + file.name + '】\n' + content.trim());
    if (parts.join('\n').length > 24000)
      throw Error('附件文字超過 24,000 字，請選取相關頁面或貼上節錄。');
  }
  return parts.join('\n\n');
}

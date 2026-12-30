
import type { FetchedDocumentData } from "@/lib/election-data/fetchers/document-fetchers";

export interface ParsedPdfData {
  sourceId: string;
  sourceName: string;
  countryCode: string;
  sourceUrl: string;
  finalUrl: string;
  retrievedAt: string;
  title: string | null;
  author: string | null;
  pageCount: number;
  text: string;
  wordCount: number;
}

export interface PdfParserResult {
  success: boolean;
  data: ParsedPdfData | null;
  message: string;
}

export async function parseOfficialPdf(
  document: FetchedDocumentData
): Promise<PdfParserResult> {
  try {
    const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");

const loadingTask = pdfjs.getDocument({
  data: new Uint8Array(document.buffer),
  useSystemFonts: true,
});

    const pdf = await loadingTask.promise;
    const pages: string[] = [];

    for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
      const page = await pdf.getPage(pageNumber);
      const content = await page.getTextContent();

      const pageText = content.items
        .map((item) =>
          "str" in item && typeof item.str === "string"
            ? item.str
            : ""
        )
        .filter(Boolean)
        .join(" ");

      pages.push(pageText);
    }

    const text = pages.join("\n\n").trim();

    if (!text) {
      return {
        success: false,
        data: null,
        message: "PDF has no extractable text. OCR may be required.",
      };
    }

    return {
      success: true,
      data: {
        sourceId: document.sourceId,
        sourceName: document.sourceName,
        countryCode: document.countryCode,
        sourceUrl: document.originalUrl,
        finalUrl: document.finalUrl,
        retrievedAt: document.retrievedAt,
        title: null,
        author: null,
        pageCount: pdf.numPages,
        text,
        wordCount: text.split(/\s+/).filter(Boolean).length,
      },
      message: "Official PDF parsed successfully.",
    };
  } catch (error) {
    console.error("VOTA PDF parsing error:", error);

    return {
      success: false,
      data: null,
      message:
        error instanceof Error
          ? error.message
          : "Unable to parse the PDF.",
    };
  }
}

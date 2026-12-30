declare module "pdf-parse" {
  interface PDFInfo {
    Title?: string;
    Author?: string;
    Subject?: string;
    Creator?: string;
    Producer?: string;
    CreationDate?: string;
    ModDate?: string;
    [key: string]: unknown;
  }

  interface PDFParseResult {
    numpages: number;
    numrender: number;
    info: PDFInfo;
    text: string;
    version: string;
  }

  function pdfParse(
    data: Buffer
  ): Promise<PDFParseResult>;

  export default pdfParse;
}
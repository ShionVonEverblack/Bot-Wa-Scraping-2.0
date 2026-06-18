const fs = require('fs');
const path = require('path');
const { PassThrough } = require('stream');

const mockGet = jest.fn();

jest.mock('axios', () => ({
  create: jest.fn(() => ({
    get: mockGet
  }))
}));

jest.mock('../src/config', () => ({
  httpTimeoutMs: 15000,
  maxDownloadMb: 0
}));

jest.mock('../src/services/security/ssrfGuard', () => ({
  assertSafeUrl: jest.fn(async () => undefined)
}));

jest.mock('../src/utils/fsUtil', () => ({
  ensureDir: jest.fn(async (dirPath) => {
    await require('fs').promises.mkdir(dirPath, { recursive: true });
  })
}));

const { downloadPdf } = require('../src/services/pdf/pdfDownloader');

function makeDownloadResponse({ contentType, payload }) {
  const data = new PassThrough();
  setImmediate(() => {
    data.end(payload);
  });
  return {
    headers: {
      'content-type': contentType,
      'content-length': String(payload.length)
    },
    data,
    request: {
      res: {
        responseUrl: 'https://example.org/download.pdf'
      }
    }
  };
}

describe('pdfDownloader file operations', () => {
  let outputDir;

  beforeEach(async () => {
    outputDir = path.join(process.cwd(), 'tmp', `pdf-downloader-${Date.now()}-${Math.random().toString(16).slice(2)}`);
    await fs.promises.mkdir(outputDir, { recursive: true });
    mockGet.mockReset();
    jest.restoreAllMocks();
  });

  afterEach(async () => {
    try {
      await fs.promises.rm(outputDir, { recursive: true, force: true });
    } catch (err) {
      // ignore cleanup race on Windows file-lock timing
    }
  });

  test('removes temporary file when downloaded payload is not PDF', async () => {
    mockGet.mockResolvedValueOnce(
      makeDownloadResponse({
        contentType: 'image/png',
        payload: Buffer.from('not-a-pdf')
      })
    );

    await expect(
      downloadPdf('https://example.org/file', outputDir, 'result.pdf')
    ).rejects.toThrow('Downloaded file is not a PDF');
  });

  test('falls back to copy+unlink when rename fails', async () => {
    mockGet.mockResolvedValueOnce(
      makeDownloadResponse({
        contentType: 'application/pdf',
        payload: Buffer.from('%PDF-1.7\ncontent')
      })
    );

    const renameSpy = jest.spyOn(fs.promises, 'rename').mockRejectedValueOnce(
      Object.assign(new Error('Cross-device link not permitted'), { code: 'EXDEV' })
    );
    const copySpy = jest.spyOn(fs.promises, 'copyFile');
    const unlinkSpy = jest.spyOn(fs.promises, 'unlink');

    const result = await downloadPdf('https://example.org/file', outputDir, 'result.pdf');

    expect(renameSpy).toHaveBeenCalledTimes(1);
    expect(copySpy).toHaveBeenCalledTimes(1);
    expect(unlinkSpy).toHaveBeenCalled();
    expect(result.filePath).toBe(path.join(outputDir, 'result.pdf'));
    expect(fs.existsSync(result.filePath)).toBe(true);
  });
});

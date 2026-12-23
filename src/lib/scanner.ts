import type { BrowserMultiFormatReader, IScannerControls } from "@zxing/browser";
import { extractCandidates } from "./normalize";

/* ---------- ZXing: QR и штрих-коды ---------- */
let readerPromise: Promise<BrowserMultiFormatReader> | null = null;

export function getReader(): Promise<BrowserMultiFormatReader> {
  if (!readerPromise) {
    readerPromise = (async () => {
      const [{ BrowserMultiFormatReader: Reader }, { DecodeHintType }] = await Promise.all([
        import("@zxing/browser"),
        import("@zxing/library"),
      ]);
      return new Reader(new Map([[DecodeHintType.TRY_HARDER, true]]));
    })().catch((e) => {
      readerPromise = null;
      throw e;
    });
  }
  return readerPromise;
}

export async function startCamera(
  video: HTMLVideoElement,
  onResult: (text: string) => void,
): Promise<IScannerControls> {
  if (!navigator.mediaDevices?.getUserMedia) {
    throw new Error("mediaDevices unavailable");
  }
  const reader = await getReader();
  return reader.decodeFromConstraints(
    {
      video: {
        facingMode: { ideal: "environment" },
        width: { ideal: 1920 },
        height: { ideal: 1080 },
      },
    },
    video,
    (result) => {
      if (result) onResult(result.getText());
    },
  );
}

export async function decodeCanvas(canvas: HTMLCanvasElement): Promise<string> {
  const reader = await getReader();
  return reader.decodeFromCanvas(canvas).getText();
}

/* ---------- Canvas ---------- */
export function drawToCanvas(
  source: CanvasImageSource,
  sx: number,
  sy: number,
  sw: number,
  sh: number,
  width: number,
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(width);
  canvas.height = Math.max(1, Math.round((width * sh) / sw));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("canvas 2d unavailable");
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  return canvas;
}

/* ---------- Tesseract: напечатанные цифры ---------- */
type Worker = Awaited<ReturnType<typeof import("tesseract.js")["createWorker"]>>;
let workerPromise: Promise<Worker> | null = null;
let progressHandler: ((p: number) => void) | null = null;

async function getWorker(): Promise<Worker> {
  if (!workerPromise) {
    workerPromise = (async () => {
      const Tesseract = await import("tesseract.js");
      return Tesseract.createWorker("eng", 1, {
        logger: (m: { status?: string; progress?: number }) => {
          if (m.status === "recognizing text" && progressHandler && typeof m.progress === "number") {
            progressHandler(m.progress);
          }
        },
      });
    })().catch((e) => {
      workerPromise = null;
      throw e;
    });
  }
  return workerPromise;
}

export async function readDigits(
  canvas: HTMLCanvasElement,
  singleLine: boolean,
  onProgress?: (p: number) => void,
): Promise<string[]> {
  const Tesseract = await import("tesseract.js");
  const worker = await getWorker();
  await worker.setParameters({
    tessedit_pageseg_mode: singleLine ? Tesseract.PSM.SINGLE_LINE : Tesseract.PSM.SPARSE_TEXT,
    tessedit_char_whitelist: "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ-",
  });
  progressHandler = onProgress ?? null;
  try {
    const { data } = await worker.recognize(canvas);
    return extractCandidates(data.text);
  } finally {
    progressHandler = null;
  }
}

export async function disposeOcr() {
  if (!workerPromise) return;
  const p = workerPromise;
  workerPromise = null;
  try {
    (await p).terminate();
  } catch {
    /* ignore */
  }
}

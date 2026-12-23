import { useEffect, useRef, useState } from "react";
import { Camera, ImageUp, ScanLine, X, Keyboard, FlaskConical, Crosshair } from "lucide-react";
import type { IScannerControls } from "@zxing/browser";
import { Btn, Corners, Field, type NoteData } from "./ui";
import { decodeCanvas, drawToCanvas, readDigits, startCamera } from "../lib/scanner";
import { sound } from "../lib/sound";

type LogKind = "sys" | "ok" | "err" | "scan" | "warn";

export function NumberStep({
  value,
  onChange,
  onSubmit,
  onScanned,
  onNote,
  onLog,
  busy,
  locked,
  onStartDemo,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onScanned: (v: string) => void;
  onNote: (n: NoteData) => void;
  onLog: (kind: LogKind, text: string) => void;
  busy: boolean;
  locked: boolean;
  onStartDemo: () => void;
}) {
  const [cameraOpen, setCameraOpen] = useState(false);
  const [status, setStatus] = useState("");
  const [progress, setProgress] = useState<number | null>(null);
  const [chips, setChips] = useState<string[]>([]);
  const [ocrBusy, setOcrBusy] = useState(false);
  const [photoBusy, setPhotoBusy] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const scannedRef = useRef<(v: string) => void>(() => {});
  scannedRef.current = (v: string) => {
    setCameraOpen(false);
    setChips([]);
    sound.scan();
    onLog("scan", `Код считан: ${v.slice(0, 48)}`);
    onScanned(v);
  };

  /* Камера живёт ровно столько, сколько открыт блок сканера. */
  useEffect(() => {
    if (!cameraOpen || !videoRef.current) return;
    let cancelled = false;
    let controls: IScannerControls | null = null;
    setStatus("ЗАПУСК КАМЕРЫ…");
    startCamera(videoRef.current, (text) => {
      if (!cancelled) scannedRef.current(text);
    })
      .then((c) => {
        if (cancelled) {
          c.stop();
          return;
        }
        controls = c;
        setStatus("КАМЕРА АКТИВНА · QR И ШТРИХ-КОД ЧИТАЮТСЯ САМИ");
        onLog("scan", "Камера запущена");
      })
      .catch(() => {
        if (cancelled) return;
        setCameraOpen(false);
        setStatus("");
        sound.warn();
        onLog("err", "Камера недоступна");
        onNote({
          text: "Камера недоступна. Разрешите доступ, загрузите фото купона или введите номер вручную.",
          tone: "warn",
        });
      });
    return () => {
      cancelled = true;
      controls?.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cameraOpen]);

  useEffect(() => {
    if (!cameraOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCameraOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cameraOpen]);

  async function runOcr(canvas: HTMLCanvasElement, singleLine: boolean) {
    setOcrBusy(true);
    setProgress(null);
    setStatus("РАСПОЗНАЮ НОМЕР… ПЕРВЫЙ ЗАПУСК ЗАНИМАЕТ ЧУТЬ ДОЛЬШЕ");
    onNote(null);
    try {
      const found = await readDigits(canvas, singleLine, (p) => setProgress(p));
      if (found.length) {
        setCameraOpen(false);
        onChange(found[0]);
        setChips(found.length > 1 ? found : []);
        sound.scan();
        onLog("scan", `OCR распознал: ${found[0]}`);
        onNote({
          text: "Номер распознан. Сверьте его с купоном и нажмите «Проверить».",
          tone: "info",
        });
        inputRef.current?.focus();
      } else {
        sound.warn();
        onLog("warn", "OCR: номер не найден");
        onNote({
          text: "Номер не читается. Поднесите ближе, улучшите свет или введите номер вручную.",
          tone: "warn",
        });
      }
    } catch {
      sound.warn();
      onLog("err", "OCR недоступен");
      onNote({
        text: "Не удалось запустить распознавание. Проверьте интернет или введите номер вручную.",
        tone: "warn",
      });
    }
    setOcrBusy(false);
    setProgress(null);
    setStatus("");
  }

  function capture() {
    const video = videoRef.current;
    if (!video || !video.videoWidth) return;
    const scale = Math.max(
      video.clientWidth / video.videoWidth,
      video.clientHeight / video.videoHeight,
    );
    const w = (video.clientWidth / scale) * 0.86;
    const h = (video.clientHeight / scale) * 0.3;
    const canvas = drawToCanvas(
      video,
      (video.videoWidth - w) / 2,
      (video.videoHeight - h) / 2,
      w,
      h,
      Math.min(1600, Math.max(1000, w)),
    );
    void runOcr(canvas, true);
  }

  async function onPhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    onNote(null);
    setPhotoBusy(true);
    onLog("sys", `Фото загружено: ${file.name.slice(0, 28)}`);
    let canvas: HTMLCanvasElement;
    try {
      const bitmap = await createImageBitmap(file);
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      canvas = drawToCanvas(bitmap, 0, 0, bitmap.width, bitmap.height, bitmap.width * scale);
      bitmap.close();
    } catch {
      setPhotoBusy(false);
      sound.warn();
      onNote({ text: "Не удалось открыть изображение. Попробуйте JPG или PNG.", tone: "warn" });
      return;
    }
    try {
      const text = await decodeCanvas(canvas);
      setPhotoBusy(false);
      scannedRef.current(text);
    } catch {
      setPhotoBusy(false);
      await runOcr(canvas, false); // штрих-кода нет — читаем напечатанный номер
    }
  }

  const blocks = 22;
  const filledBlocks = progress == null ? 0 : Math.round(progress * blocks);

  return (
    <div className="fade-up space-y-4">
      <div>
        <h2 className="pixel glow text-[0.82rem] text-[var(--phos-bright)] sm:text-[0.95rem]">
          ОТСКАНИРУЙТЕ КУПОН
        </h2>
        <p className="mt-2 text-[0.82rem] text-[var(--phos-muted)]">
          Камерой, по фото или введите номер вручную.
        </p>
      </div>

      {!cameraOpen && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Btn
            icon={<ScanLine size={15} />}
            disabled={photoBusy || ocrBusy}
            onClick={() => {
              onNote(null);
              setChips([]);
              sound.scan();
              setCameraOpen(true);
            }}
          >
            Сканировать
          </Btn>
          <Btn
            icon={<ImageUp size={15} />}
            onClick={() => fileRef.current?.click()}
            loading={photoBusy}
            disabled={ocrBusy}
          >
            Фото купона
          </Btn>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={onPhoto}
            aria-label="Загрузить фото купона"
          />
        </div>
      )}

      {cameraOpen && (
        <div className="space-y-3">
          <div className="cam-view">
            <video ref={videoRef} muted playsInline />
            <div className="cam-frame">
              <Corners />
              <div className="cam-laser" />
            </div>
            <div className="absolute top-2 left-2 flex items-center gap-2 bg-black/55 px-2 py-1 text-[0.55rem] font-bold tracking-[0.18em] text-[var(--phos)] uppercase">
              <span className="rec-dot" /> CAM 01 · LIVE
            </div>
            <div className="absolute right-2 bottom-2 flex items-center gap-1.5 bg-black/55 px-2 py-1 text-[0.55rem] tracking-[0.14em] text-[rgb(var(--phos-rgb)/0.75)] uppercase">
              <Crosshair size={11} /> номер — в рамку
            </div>
            {ocrBusy && (
              <div className="absolute inset-0 grid place-items-center bg-black/55">
                <div className="pixel text-[0.6rem] text-[var(--phos)] glow">
                  OCR {progress == null ? "INIT…" : `${Math.round(progress * 100)}%`}
                </div>
              </div>
            )}
          </div>
          <p className="text-[0.74rem] leading-relaxed text-[var(--phos-muted)]">
            QR и штрих-код считаются сами. Номер цифрами — поместите в рамку и нажмите
            «Распознать».
          </p>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <Btn icon={<Camera size={15} />} loading={ocrBusy} onClick={capture}>
              Распознать цифры
            </Btn>
            <Btn
              variant="ghost"
              icon={<X size={15} />}
              onClick={() => {
                setCameraOpen(false);
                setStatus("");
                onLog("sys", "Камера закрыта");
              }}
            >
              Закрыть · ESC
            </Btn>
          </div>
        </div>
      )}

      {(status || progress != null) && (
        <div role="status" className="space-y-1.5">
          {status && (
            <p className="flex items-center gap-2 text-[0.68rem] tracking-[0.1em] text-[var(--phos)] uppercase">
              <span className="cursor-block h-3 w-2" /> {status}
            </p>
          )}
          {progress != null && (
            <div className="flex gap-[3px]" aria-hidden="true">
              {Array.from({ length: blocks }, (_, i) => (
                <span
                  key={i}
                  className="h-2 flex-1"
                  style={{
                    background:
                      i < filledBlocks ? "var(--phos)" : "rgb(var(--phos-rgb) / 0.14)",
                    boxShadow: i < filledBlocks ? "0 0 8px rgb(var(--phos-rgb) / .6)" : "none",
                  }}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {chips.length > 0 && (
        <div className="space-y-1.5">
          <p className="label text-[0.58rem]">Варианты номера — выберите верный:</p>
          <div className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                className="chip"
                data-on={c === value}
                onClick={() => {
                  sound.click();
                  onChange(c);
                  inputRef.current?.focus();
                }}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="divider" />

      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <Field
          label="Номер купона"
          htmlFor="number"
          hint={<span className="text-[rgb(var(--phos-rgb)/0.5)]">ENTER — проверить</span>}
        >
          <input
            id="number"
            ref={inputRef}
            className="input input-big"
            maxLength={200}
            autoComplete="off"
            spellCheck={false}
            placeholder="RB-0000"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key.length === 1 || e.key === "Backspace") sound.key();
            }}
          />
        </Field>
        <Btn
          type="submit"
          variant="primary"
          className="w-full"
          loading={busy}
          disabled={locked}
          icon={<Keyboard size={15} />}
        >
          Проверить купон
        </Btn>
        {locked && (
          <>
            <Btn
              variant="primary"
              className="w-full"
              icon={<FlaskConical size={15} />}
              onClick={onStartDemo}
            >
              Запустить демо-режим
            </Btn>
            <p className="text-center text-[0.66rem] leading-relaxed text-[var(--phos-muted)]">
              Сервер не подключён — проверка купона станет доступна после настройки{" "}
              <b className="text-[var(--phos)]">config.js</b> или запуска локального стенда.
            </p>
          </>
        )}
      </form>
    </div>
  );
}

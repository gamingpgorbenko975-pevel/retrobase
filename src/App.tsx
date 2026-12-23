import { useCallback, useEffect, useRef, useState } from "react";
import { Ticket, Power, Waves, Cpu } from "lucide-react";
import { Boot, Logo, Ticker, TopBar } from "./components/Chrome";
import { Btn, NoteView, Panel, Steps, type NoteData, type StepName, type Tone } from "./components/ui";
import { NumberStep } from "./components/NumberStep";
import { CodeStep } from "./components/CodeStep";
import { FormStep } from "./components/FormStep";
import { DoneStep } from "./components/DoneStep";
import {
  ConnectionPanel,
  HintPanel,
  MonitorPanel,
  PendingPanel,
  SystemLog,
  type LogEntry,
  type LogKind,
} from "./components/SidePanel";
import { api, ApiError, type Mode, type Reply } from "./lib/api";
import { CODE_LENGTH, normalizeCode, normalizeNumber } from "./lib/normalize";
import { readPending, writePending, type Pending } from "./lib/storage";
import { DEMO_FLAG, demoCodeFor, resetDemo } from "./lib/demo";
import { crtVars, DEFAULT_CRT, loadCrt, saveCrt, type CrtSettings } from "./lib/crt";
import { sound } from "./lib/sound";
import { cn } from "./utils/cn";

function initialMode(): Mode {
  if (typeof window === "undefined") return "offline";
  if (window.API_URL) return "server";
  try {
    if (localStorage.getItem(DEMO_FLAG) === "1") return "demo";
  } catch {
    /* ignore */
  }
  return "offline";
}

const timeNow = () => new Date().toLocaleTimeString("ru-RU", { hour12: false });

export default function App() {
  /* ---------- монитор ---------- */
  const [crt, setCrt] = useState<CrtSettings>(() => loadCrt());
  const [booting, setBooting] = useState(true);
  const [powered, setPowered] = useState(true);
  const [anim, setAnim] = useState<"" | "power-on" | "power-off" | "degauss">("");
  const [online, setOnline] = useState(() => navigator.onLine);

  /* ---------- сценарий ---------- */
  const [mode, setMode] = useState<Mode>(initialMode);
  const [step, setStep] = useState<StepName>("number");
  const [number, setNumber] = useState("");
  const [token, setToken] = useState("");
  const [numberInput, setNumberInput] = useState("");
  const [codeInput, setCodeInput] = useState("");
  const [note, setNote] = useState<NoteData>(null);
  const [busyKey, setBusyKey] = useState<"number" | "code" | "form" | null>(null);
  const [doneText, setDoneText] = useState("");
  const [doneStamp, setDoneStamp] = useState("");
  const [resetCount, setResetCount] = useState(0);
  const [pending, setPending] = useState<Pending[]>([]);
  const [demoVersion, setDemoVersion] = useState(0);

  const [log, setLog] = useState<LogEntry[]>([]);
  const logId = useRef(0);
  const formRef = useRef<HTMLFormElement>(null);
  const startedRef = useRef(false);
  const session = useRef(String(Math.floor(1000 + Math.random() * 9000))).current;

  const pushLog = useCallback((kind: LogKind, text: string) => {
    logId.current += 1;
    const entry: LogEntry = { id: logId.current, time: timeNow(), kind, text };
    setLog((prev) => [...prev.slice(-59), entry]);
  }, []);

  const refreshPending = useCallback(() => setPending(readPending()), []);
  const bumpDemo = useCallback(() => setDemoVersion((v) => v + 1), []);

  /* ---------- эффекты монитора ---------- */
  useEffect(() => {
    saveCrt(crt);
    sound.setEnabled(crt.sound);
  }, [crt]);

  useEffect(() => {
    const unlock = () => sound.unlock();
    window.addEventListener("pointerdown", unlock, { once: true });
    window.addEventListener("keydown", unlock, { once: true });
    const on = () => {
      setOnline(true);
      pushLog("ok", "Сеть восстановлена");
    };
    const off = () => {
      setOnline(false);
      pushLog("err", "Сеть потеряна");
    };
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, [pushLog]);

  const patchCrt = useCallback((patch: Partial<CrtSettings>) => {
    setCrt((c) => ({ ...c, ...patch }));
  }, []);

  const degauss = useCallback(() => {
    sound.degauss();
    setAnim("degauss");
    pushLog("sys", "Размагничивание кинескопа");
    window.setTimeout(() => setAnim(""), 900);
  }, [pushLog]);

  const togglePower = useCallback(() => {
    if (powered) {
      sound.power(true);
      setAnim("power-off");
      pushLog("warn", "Питание экрана выключено");
      window.setTimeout(() => setPowered(false), 400);
    } else {
      sound.power(false);
      setPowered(true);
      setAnim("power-on");
      pushLog("ok", "Питание экрана включено");
      window.setTimeout(() => setAnim(""), 700);
    }
  }, [powered, pushLog]);

  const onBootDone = useCallback(() => {
    setBooting(false);
    setAnim("power-on");
    sound.boot();
    window.setTimeout(() => setAnim(""), 700);
  }, []);

  /* ---------- серверные сценарии (логика исходника) ---------- */
  const showNote = useCallback((text: string, tone: Tone = "error") => {
    setNote(text ? { text, tone } : null);
  }, []);

  const refusal = useCallback(
    (r: Reply) => {
      if (r.status === "not_found") {
        sound.error();
        pushLog("err", `Купон ${r.number} не найден`);
        return showNote(`Купон № ${r.number} не найден в списке.`, "error");
      }
      if (r.status === "activated") {
        sound.error();
        pushLog("err", `Купон ${r.number} уже активирован`);
        return showNote(
          `Купон № ${r.number} уже активирован. Повторно использовать его нельзя.`,
          "error",
        );
      }
      if (r.status === "locked") {
        sound.warn();
        pushLog("warn", `Купон ${r.number} заблокирован на ${r.minutes} мин`);
        return showNote(
          `Слишком много неверных шифров. Купон заблокирован на ${r.minutes} мин.`,
          "warn",
        );
      }
      sound.warn();
      pushLog("warn", `Неверный шифр, осталось попыток: ${r.attemptsLeft}`);
      showNote(`Неверный шифр. Осталось попыток: ${r.attemptsLeft}.`, "warn");
    },
    [pushLog, showNote],
  );

  const runBusy = useCallback(
    async (key: "number" | "code" | "form", task: () => Promise<void>) => {
      setBusyKey(key);
      setNote(null);
      try {
        await task();
      } catch (e) {
        const msg = e instanceof Error ? e.message : "Неизвестная ошибка.";
        sound.error();
        pushLog("err", msg);
        showNote(msg, "error");
      } finally {
        setBusyKey(null);
      }
    },
    [pushLog, showNote],
  );

  const checkNumber = useCallback(
    (value: string) => {
      const n = normalizeNumber(value);
      setNumber(n);
      setNumberInput(n);
      if (!n) {
        sound.warn();
        return showNote("Отсканируйте купон или введите его номер.", "warn");
      }
      void runBusy("number", async () => {
        const saved = readPending().find((p) => p.number === n);
        pushLog("sys", `Проверка купона ${n}`);
        const r = await api("check", { number: n, token: saved?.token }, mode);
        if (r.status === "ok") {
          sound.success();
          pushLog("ok", `Купон ${n} найден в списке`);
          setCodeInput("");
          setStep("code");
        } else if (r.status === "resume" && saved) {
          sound.success();
          pushLog("ok", `Возобновление анкеты ${n}`);
          setToken(saved.token);
          setStep("form");
        } else {
          refusal(r);
        }
      });
    },
    [mode, pushLog, refusal, runBusy, showNote],
  );

  const activate = useCallback(() => {
    void runBusy("code", async () => {
      pushLog("sys", `Активация ${number}`);
      const r = await api("activate", { number, code: normalizeCode(codeInput) }, mode);
      if (r.status === "ok" && r.token) {
        setToken(r.token);
        writePending(number, r.token);
        refreshPending();
        bumpDemo();
        sound.success();
        pushLog("ok", `Купон ${number} активирован`);
        setStep("form");
        return;
      }
      if (r.status !== "wrong_code") setStep("number");
      setCodeInput("");
      bumpDemo();
      refusal(r);
    });
  }, [bumpDemo, codeInput, mode, number, pushLog, refusal, refreshPending, runBusy]);

  const submitForm = useCallback(
    (data: Record<string, string>) => {
      void runBusy("form", async () => {
        pushLog("sys", `Отправка анкеты по ${number}`);
        try {
          await api("submit", { ...data, consent: data.consent === "on", token }, mode);
        } catch (error) {
          if (error instanceof ApiError && error.expired) {
            writePending(number);
            refreshPending();
          }
          throw error;
        }
        writePending(number);
        refreshPending();
        bumpDemo();
        formRef.current?.reset();
        setDoneStamp(new Date().toLocaleString("ru-RU"));
        setDoneText(`Купон № ${number} активирован, анкета принята.`);
        pushLog("ok", `Анкета по ${number} принята`);
        setStep("done");
      });
    },
    [bumpDemo, mode, number, pushLog, refreshPending, runBusy, token],
  );

  const resetAll = useCallback(() => {
    setNumber("");
    setToken("");
    setNumberInput("");
    setCodeInput("");
    formRef.current?.reset();
    setNote(null);
    history.replaceState(null, "", location.pathname);
    setStep("number");
    setResetCount((c) => c + 1);
    pushLog("sys", "Сессия сброшена — готов к новому купону");
  }, [pushLog]);

  const resumePending = useCallback(
    async (m: Mode) => {
      refreshPending();
      const last = readPending().pop();
      if (!last) return;
      try {
        const r = await api("check", last, m);
        if (r.status === "resume") {
          setNumber(last.number);
          setToken(last.token);
          setStep("form");
          pushLog("ok", `Возобновление анкеты ${last.number}`);
          showNote(
            `Купон № ${last.number} уже активирован на этом устройстве — осталось отправить анкету.`,
            "info",
          );
          return;
        }
        writePending(last.number);
        refreshPending();
      } catch {
        /* сервер недоступен — продолжаем обычный сценарий */
      }
    },
    [pushLog, refreshPending, showNote],
  );

  const startDemo = useCallback(() => {
    try {
      localStorage.setItem(DEMO_FLAG, "1");
    } catch {
      /* ignore */
    }
    setMode("demo");
    sound.success();
    pushLog("ok", "Включён локальный демо-режим");
    showNote(
      "Демо-режим: купоны проверяются локально в браузере. Номера и шифры — в панели «Демо-база».",
      "info",
    );
    void resumePending("demo");
  }, [pushLog, resumePending, showNote]);

  const resetDemoBase = useCallback(() => {
    resetDemo();
    bumpDemo();
    resetAll();
    sound.warn();
    pushLog("warn", "Демо-база сброшена");
    showNote("Демо-база сброшена: купоны снова свободны.", "info");
  }, [bumpDemo, pushLog, resetAll, showNote]);

  const insertNumber = useCallback(
    (n: string) => {
      setStep("number");
      setResetCount((c) => c + 1);
      setNumberInput(n);
      setToken("");
      sound.click();
      pushLog("sys", `Номер ${n} подставлен из панели`);
      showNote(`Номер ${n} подставлен. Нажмите «Проверить купон».`, "info");
    },
    [pushLog, showNote],
  );

  /* ---------- запуск ---------- */
  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;
    pushLog("sys", "RETROBASE OS v1.3 загружена");
    refreshPending();
    if (mode === "offline") {
      pushLog("warn", "API_URL не задан в config.js");
      showNote(
        "Сайт ещё не подключён: вставьте адрес Google Apps Script в файл config.js или включите демо-режим.",
        "warn",
      );
    } else {
      pushLog("ok", mode === "demo" ? "Демо-режим активен" : "Сервер настроен");
      void resumePending(mode);
    }
    const fromUrl = new URLSearchParams(location.search).get("coupon");
    if (fromUrl) {
      setNumberInput(normalizeNumber(fromUrl));
      pushLog("sys", "Номер купона взят из ссылки");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const busyLabel =
    busyKey === "number"
      ? "ПРОВЕРКА КУПОНА…"
      : busyKey === "code"
        ? "АКТИВАЦИЯ…"
        : busyKey === "form"
          ? "ОТПРАВКА АНКЕТЫ…"
          : step === "done"
            ? "СЕССИЯ ЗАВЕРШЕНА"
            : "ГОТОВ К РАБОТЕ";

  const demoCode = mode === "demo" && step === "code" ? demoCodeFor(number) : undefined;

  return (
    <div className="room" style={crtVars(crt)}>
      <div className="mx-auto w-full max-w-[1260px] px-3 py-5 sm:px-6 sm:py-8 lg:py-10">
        <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 lg:grid-cols-[minmax(0,1fr)_324px]">
          {/* ---------- МОНИТОР ---------- */}
          <div className="bezel min-w-0">
            <span className="screw top-2.5 left-2.5" />
            <span className="screw top-2.5 right-2.5" />
            <span className="screw bottom-2.5 left-2.5" />
            <span className="screw bottom-2.5 right-2.5" />

            <div
              className={cn(
                "screen",
                crt.curvature && "curved",
                anim === "power-on" && "power-on",
                anim === "power-off" && "power-off",
                anim === "degauss" && "degauss",
                !powered && "power-off",
              )}
            >
              <div
                className={cn(
                  "screen-inner min-h-[540px] p-3.5 sm:min-h-[600px] sm:p-6",
                  !powered && "pointer-events-none",
                )}
                aria-hidden={!powered}
              >
                <TopBar
                  mode={mode}
                  online={online}
                  soundOn={crt.sound}
                  onToggleSound={() => patchCrt({ sound: !crt.sound })}
                  session={session}
                />

                <div className="mt-4">
                  <Logo />
                </div>

                <div className="mt-4">
                  <Ticker />
                </div>

                <main className="mt-4">
                  <Panel
                    title="Активация купона"
                    icon={<Ticket size={12} />}
                    right={
                      <span className="pixel hidden text-[0.5rem] text-[var(--phos-muted)] sm:inline">
                        MODULE 01
                      </span>
                    }
                    bodyClassName="p-3 sm:p-5"
                  >
                    <Steps step={step} />
                    <div className="mt-4 space-y-4">
                      <NoteView note={note} />
                      {powered && step === "number" && (
                        <NumberStep
                          key={`number-${resetCount}`}
                          value={numberInput}
                          onChange={setNumberInput}
                          onSubmit={() => checkNumber(numberInput)}
                          onScanned={(v) => checkNumber(v)}
                          onNote={setNote}
                          onLog={pushLog}
                          busy={busyKey === "number"}
                          locked={mode === "offline"}
                          onStartDemo={startDemo}
                        />
                      )}
                      {powered && step === "code" && (
                        <CodeStep
                          key={`code-${resetCount}`}
                          number={number}
                          code={codeInput}
                          onCodeChange={setCodeInput}
                          onSubmit={activate}
                          onReset={resetAll}
                          busy={busyKey === "code"}
                          demoCode={demoCode}
                        />
                      )}
                      {powered && step === "form" && (
                        <FormStep
                          key={`form-${resetCount}`}
                          number={number}
                          formRef={formRef}
                          onSubmit={submitForm}
                          onReset={resetAll}
                          busy={busyKey === "form"}
                        />
                      )}
                      {powered && step === "done" && (
                        <DoneStep
                          key={`done-${resetCount}`}
                          number={number}
                          text={doneText}
                          stamp={doneStamp}
                          onReset={resetAll}
                        />
                      )}
                    </div>
                  </Panel>
                </main>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[rgb(var(--phos-rgb)/0.22)] pt-2 text-[0.58rem] font-semibold tracking-[0.16em] text-[var(--phos-muted)] uppercase">
                  <span className="flex items-center gap-2 text-[var(--phos)]">
                    <Cpu size={11} />
                    {busyLabel}
                    {!busyKey && <span className="cursor-block h-2.5 w-1.5" />}
                  </span>
                  <span className="ml-auto hidden sm:inline">
                    {CODE_LENGTH}-SYM CIPHER · ZXING · OCR
                  </span>
                  <span>60 HZ</span>
                </div>
              </div>

              {/* CRT-слои */}
              <div className="crt-layer crt-grille" />
              <div className="crt-layer crt-scanlines" />
              {crt.flicker && <div className="crt-layer crt-flicker" />}
              {crt.flicker && <div className="crt-layer crt-roll" />}
              <div className="crt-layer crt-vignette" />
              <div className="crt-layer crt-glass" />

              {booting && <Boot onDone={onBootDone} />}
            </div>

            {/* нижняя планка корпуса */}
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 px-1 sm:mt-4">
              <div className="flex items-center gap-2.5">
                <span className={cn("led-power", !powered && "off")} />
                <span
                  className="pixel text-[0.55rem] text-[#8d9284]"
                  style={{ textShadow: "0 1px 0 rgba(0,0,0,.8)" }}
                >
                  RETROBASE
                </span>
                <span className="hidden text-[0.55rem] font-bold tracking-[0.22em] text-[#6d7266] uppercase sm:inline">
                  RB-1300 · phosphor terminal
                </span>
              </div>
              <div className="ml-auto flex items-center gap-2">
                <button type="button" className="bezel-key flex items-center gap-1.5" onClick={degauss}>
                  <Waves size={11} /> degauss
                </button>
                <button
                  type="button"
                  className="bezel-key flex items-center gap-1.5"
                  onClick={togglePower}
                  aria-pressed={powered}
                  title={powered ? "Выключить экран" : "Включить экран"}
                >
                  <Power size={11} /> pwr
                </button>
              </div>
            </div>
          </div>

          {/* ---------- БОКОВАЯ ПАНЕЛЬ ---------- */}
          <aside className="min-w-0 space-y-4 lg:sticky lg:top-6">
            <MonitorPanel
              crt={crt}
              onChange={patchCrt}
              onReset={() => {
                setCrt(DEFAULT_CRT);
                sound.click();
                pushLog("sys", "Настройки монитора сброшены");
              }}
              onDegauss={degauss}
            />
            <ConnectionPanel
              mode={mode}
              onStartDemo={startDemo}
              onResetDemo={resetDemoBase}
              onInsert={insertNumber}
              demoVersion={demoVersion}
            />
            <PendingPanel pending={pending} onResume={(n) => checkNumber(n)} />
            <SystemLog log={log} />
            <HintPanel />
            {mode === "offline" && (
              <Btn variant="primary" className="w-full" onClick={startDemo}>
                Запустить демо-режим
              </Btn>
            )}
          </aside>
        </div>

        <footer className="mt-6 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-center text-[0.58rem] font-semibold tracking-[0.2em] text-[rgb(var(--phos-rgb)/0.45)] uppercase">
          <span>RETROBASE © 1987—2026</span>
          <span className="text-[rgb(var(--phos-rgb)/0.3)]">◆</span>
          <span>один купон — одна активация</span>
          <span className="text-[rgb(var(--phos-rgb)/0.3)]">◆</span>
          <span>данные уходят только на ваш сервер</span>
        </footer>
      </div>
    </div>
  );
}

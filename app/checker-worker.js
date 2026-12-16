/**
 * вкат.py — Фоновый Web Worker для безопасного исполнения Python (Pyodide)
 * («Антифриз» — Sandbox Worker)
 *
 * Исполняет код ученика в изолированном потоке Web Worker, исключая зависание
 * пользовательского интерфейса (UI) при бесконечных циклах и тяжелых вычислениях.
 */

'use strict';

let pyodideInstance = null;
let isInitializing = false;
let initPromise = null;

// Загрузка библиотеки Pyodide в контексте Web Worker
try {
  importScripts('../assets/pyodide/pyodide.js');
} catch (e) {
  try {
    importScripts('assets/pyodide/pyodide.js');
  } catch (_) {}
}

// Общее ядро чекера (app/checker-core.js): сравнение вывода и поток проверки.
// Пути — те же два варианта, что у pyodide.
try {
  importScripts('checker-core.js');
} catch (e) {
  importScripts('app/checker-core.js');
}

try {
  importScripts('errors.js');
} catch (e) {
  importScripts('app/errors.js');
}

// Перехват fetch: отдаём пустой pyodide-lock.json, чтобы Pyodide не пытался
// резолвить внешние пакеты. Встроенные base64-бинарники (wasm_binary.js /
// stdlib_binary.js) в воркер не загружаются: они присваивают window.PYODIDE_*,
// которого в воркере нет, а на file:// создание Worker блокируется браузером
// ещё до этого — поэтому воркер всегда грузит бинарники нативным fetch по http.
if (typeof self.fetch === 'function') {
  const nativeFetch = self.fetch;
  /**
   * @param {any} input
   * @param {RequestInit} [init]
   */
  self.fetch = async function (input, init) {
    const url = typeof input === 'string' ? input : (input && input.url ? input.url : String(input));

    if (url.includes('pyodide-lock.json')) {
      const lockJson = JSON.stringify({
        info: { arch: 'wasm32', platform: 'emscripten', version: '0.26.4' },
        packages: {}
      });
      return new Response(lockJson, {
        status: 200,
        statusText: 'OK',
        headers: { 'Content-Type': 'application/json' }
      });
    }

    return nativeFetch(input, init);
  };
}

/**
 * Инициализация Pyodide в Web Worker
 */
async function initPyodide(indexURL, bootstrapSource) {
  if (pyodideInstance) {
    return pyodideInstance;
  }
  if (initPromise) {
    return initPromise;
  }

  initPromise = (async () => {
    try {
      if (typeof loadPyodide !== 'function') {
        throw new Error('Функция loadPyodide не найдена в Web Worker. Проверьте assets/pyodide/pyodide.js');
      }

      const pyodideConfig = {
        indexURL: indexURL || '../assets/pyodide/',
        checkAPIVersion: false
      };

      const loadPromise = loadPyodide(pyodideConfig);
      const timeoutPromise = new Promise((_, reject) => {
        setTimeout(() => {
          reject(new Error('Превышено время ожидания загрузки среды Python в воркере (60 сек).'));
        }, 60000);
      });

      const pyodide = await Promise.race([loadPromise, timeoutPromise]);

      if (!bootstrapSource) {
        throw new Error('Python-бутстрап чекера не получен от главного потока (INIT payload)');
      }
      await pyodide.runPythonAsync(bootstrapSource);

      pyodideInstance = pyodide;
      return pyodide;
    } catch (err) {
      initPromise = null;
      console.error('Ошибка инициализации Pyodide в воркере:', err);
      throw err;
    }
  })();

  return initPromise;
}

/**
 * Публичный запуск кода с перехватом stdout и защитой от бесконечных циклов
 */

async function runCode(code, stdin = null) {
  if (!pyodideInstance) {
    await initPyodide();
  }
  return self.VkatCheckerCore.runCodeCore(pyodideInstance, code, stdin);
}

/**
 * Запуск трёхслойной проверки
 */

async function checkSolution(userCode, task) {
  if (!pyodideInstance) {
    await initPyodide();
  }
  return self.VkatCheckerCore.checkSolutionCore(pyodideInstance, userCode, task, self.FriendlyErrors);
}


// ─── Обработка сообщений от основного потока ───────────────────────────────
let messageQueue = Promise.resolve();

self.onmessage = function ({ data }) {
  if (!data) return;
  // Запуск и проверка используют общие stdout и namespace в Pyodide.
  messageQueue = messageQueue.then(() => handleMessage(data)).catch(error => {
    console.error('Ошибка обработки сообщения в воркере:', error);
  });
};

async function handleMessage(data) {
  const { type, id, payload } = data;

  if (type === 'INIT') {
    try {
      await initPyodide(payload && payload.indexURL, payload && payload.bootstrap);
      self.postMessage({ type: 'INIT_OK', id });
    } catch (err) {
      self.postMessage({ type: 'INIT_ERROR', id, error: String(err && err.message ? err.message : err) });
    }
  } else if (type === 'CHECK') {
    try {
      const result = await checkSolution(payload.code, payload.task);
      self.postMessage({ type: 'CHECK_RESULT', id, result });
    } catch (err) {
      self.postMessage({ type: 'CHECK_ERROR', id, error: String(err && err.message ? err.message : err) });
    }
  } else if (type === 'RUN') {
    try {
      const result = await runCode(payload.code, payload.stdin);
      self.postMessage({ type: 'RUN_RESULT', id, result });
    } catch (err) {
      self.postMessage({ type: 'RUN_ERROR', id, error: String(err && err.message ? err.message : err) });
    }
  } else if (type === 'PING') {
    self.postMessage({ type: 'PONG', id });
  }
}

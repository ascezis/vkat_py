// Доставка последнего сохранённого снимка или готового отчёта.
(function (window) {
  'use strict';

  const jobs = new Map();
  const keyOf = assignment => assignment.assignmentId + ':' + assignment.revision;
  const idOf = (profileId, assignment) => profileId + ':' + keyOf(assignment);
  const maxBytes = window.Vkat.get('makeupContract').maxBytes;
  /** @type {(profileId: string, assignment: any, receipt: any) => void} */
  let onChange = () => {};

  function schedule(job, delay) {
    if (job.running) return;
    clearTimeout(job.timer);
    job.timer = setTimeout(() => send(job), delay);
  }

  function update(job, status, receipt = null) {
    job.status = status;
    onChange(job.profileId, job.assignment, receipt);
  }

  async function send(job) {
    if (window.VkatStorage.getActiveProfileSync()?.id !== job.profileId) return;
    const record = window.VkatStorage.listMakeups().find(entry => keyOf(entry.assignment) === keyOf(job.assignment));
    if (!record || record.receipt) return;

    const report = record.report;
    const progress = record.progress;
    const version = report ? report.reportId : progress.sequence;
    if (version === job.ack || version === job.blocked) return;
    job.running = true;
    let delay = 0;
    try {
      const body = new Blob([JSON.stringify(report || progress)], { type: 'application/json' });
      if (body.size > maxBytes) {
        job.blocked = version;
        update(job, 'Снимок превышает 2 МиБ. Сократи код для синхронизации.');
        return;
      }

      const response = await fetch(report ? '/api/v1/reports' : '/api/v1/progress', {
        method: report ? 'POST' : 'PUT',
        headers: { Authorization: 'Bearer ' + job.credential },
        body,
        signal: AbortSignal.timeout(10000)
      });
      if (response.status < 500 && !response.ok) {
        job.blocked = version;
        const error = await response.json();
        update(job, (error.error || 'Синхронизация отклонена.') + ' Черновик сохранён на устройстве.');
        return;
      }
      if (!response.ok) throw new Error('Временная ошибка сервера');
      const result = await response.json();
      if (report) {
        if (result.reportId !== report.reportId || result.status !== 'submitted') throw new Error('Квитанция не совпадает');
        record.receipt = result;
        window.VkatStorage.saveMakeup(job.profileId, record, progress.sequence);
      } else if (result.sequence !== progress.sequence) {
        throw new Error('Номер принятого снимка не совпадает');
      }
      job.ack = version;
      job.delay = 0;
      if (report || job.desired === version) {
        update(job, report ? 'Отчёт принят' : 'Прогресс синхронизирован', record.receipt);
      }
    } catch {
      delay = Math.min(job.delay ? job.delay * 2 : 1000, 60000);
      job.delay = delay;
      update(job, report ? 'Отчёт в очереди · повторим при восстановлении связи' :
        'Прогресс сохранён на устройстве · ждём связи');
    } finally {
      job.running = false;
      schedule(job, delay);
    }
  }

  function queue(profileId, record, credential, immediate = false) {
    if (!credential || record.receipt) return;
    const id = idOf(profileId, record.assignment);
    let job = jobs.get(id);
    if (!job) {
      job = { profileId, assignment: record.assignment, credential, status: '', delay: 0 };
      jobs.set(id, job);
    }
    if (job.credential !== credential || immediate) {
      job.credential = credential;
      job.blocked = null;
      job.delay = 0;
    }
    job.desired = record.report ? record.report.reportId : record.progress.sequence;
    if (!job.delay && job.desired !== job.ack && job.desired !== job.blocked) {
      update(job, record.report ? 'Отчёт в очереди' : 'Ожидает синхронизации');
    }
    schedule(job, job.delay || (record.report ? 0 : 400));
  }

  function init(callback) {
    onChange = callback;
    window.addEventListener('online', () => {
      for (const job of jobs.values()) {
        job.delay = 0;
        schedule(job, 0);
      }
    });
  }

  window.Vkat.define('makeupSync', {
    init, queue,
    status(profileId, assignment) {
      return jobs.get(idOf(profileId, assignment))?.status;
    }
  });
})(window);

(() => {
  const answerLog = document.getElementById('answer-log');
  const answerSummary = document.getElementById('answer-summary');
  const answerStarts = new Map();
  const seenStatements = new Set();
  let answerCount = 0;
  let correctCount = 0;
  let activeDispatcher = null;
  let activeHandler = null;
  let connectionAttempt = 0;
  let lastAnswerTime = Date.now();

  function parseDuration(duration) {
    if (typeof duration !== 'string') {
      return null;
    }

    const parts = duration.match(
      /^P(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/i
    );
    if (!parts || !parts.slice(1).some((part) => part !== undefined)) {
      return null;
    }

    const [days, hours, minutes, seconds] = parts.slice(1).map(Number);
    return (days || 0) * 86400 +
      (hours || 0) * 3600 +
      (minutes || 0) * 60 +
      (seconds || 0);
  }

  function subscribeToIframe(iframe) {
    const attempt = ++connectionAttempt;
    if (activeDispatcher && activeHandler) {
      activeDispatcher.off(activeHandler);
      activeDispatcher = null;
      activeHandler = null;
    }

    const handleXapi = (event) => {
      const statement = event && event.data && event.data.statement;
      if (!statement || !statement.verb || !statement.object) {
        return;
      }

      const verb = statement.verb.id || '';
      const activityId = statement.object.id || '';
      const statementTime = Date.parse(statement.timestamp || '');

      if (verb.endsWith('/initialized') || verb.endsWith('/interacted')) {
        if (answerStarts.has(activityId)) {
          return;
        }
        answerStarts.set(activityId, {
          timestamp: Number.isFinite(statementTime) ? statementTime : Date.now()
        });
        return;
      }

      if (!verb.endsWith('/answered') || typeof statement.result?.success !== 'boolean') {
        return;
      }

      const signature = statement.id || [
        activityId,
        statement.timestamp || '',
        statement.result.success
      ].join('|');
      if (seenStatements.has(signature)) {
        return;
      }
      seenStatements.add(signature);

      const start = answerStarts.get(activityId);
      const endTimestamp = Number.isFinite(statementTime) ? statementTime : Date.now();
      const duration = parseDuration(statement.result.duration);
      const elapsedSeconds = duration === null
        ? Math.max(
          0,
          (endTimestamp - (start ? start.timestamp : lastAnswerTime)) / 1000
        )
        : duration;
      lastAnswerTime = endTimestamp;
      answerStarts.delete(activityId);

      answerCount += 1;
      const correct = statement.result.success;
      if (correct) {
        correctCount += 1;
      }

      const detail = {
        number: answerCount,
        correct,
        elapsedSeconds
      };
      window.dispatchEvent(new CustomEvent('h5p:answer', { detail }));
      renderAnswer(detail);
    };

    const waitForDispatcher = () => {
      if (attempt !== connectionAttempt) {
        return;
      }

      let dispatcher;
      try {
        dispatcher = iframe.contentWindow.H5P?.externalDispatcher;
      } catch (error) {
        answerSummary.textContent = '無法連接 H5P 題目，請確認播放器與題目由同一個網站載入。';
        return;
      }

      if (dispatcher && typeof dispatcher.on === 'function') {
        activeDispatcher = dispatcher;
        activeHandler = handleXapi;
        dispatcher.on('xAPI', activeHandler);
        answerSummary.textContent = '開始作答後，這裡會顯示每題的結果與時間。';
        return;
      }

      if (Date.now() - startedWaitingAt >= 10000) {
        answerSummary.textContent = 'H5P 題目已載入，但作答事件尚未準備好，請重新整理頁面。';
        return;
      }
      window.setTimeout(waitForDispatcher, 50);
    };

    const startedWaitingAt = Date.now();
    waitForDispatcher();
  }

  function renderAnswer(answer) {
    const row = document.createElement('li');
    row.className = answer.correct ? 'answer-correct' : 'answer-incorrect';
    row.textContent = '第 ' + answer.number + ' 題：' +
      (answer.correct ? '答對' : '答錯') +
      '，作答時間 ' + answer.elapsedSeconds.toFixed(1) + ' 秒';
    answerLog.appendChild(row);

    answerSummary.textContent = '已作答 ' + answerCount + ' 題，答對 ' +
      correctCount + ' 題。';
  }

  window.addEventListener('h5p:loaded', (event) => {
    subscribeToIframe(event.detail.iframe);
  });
})();

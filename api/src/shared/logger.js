const SAFE_FIELDS = ['requestId', 'method', 'path', 'status', 'durasiMs'];

function selectSafeFields(fields) {
  return Object.fromEntries(SAFE_FIELDS.filter((key) => fields[key] !== undefined).map((key) => [key, fields[key]]));
}

export function createLogger({ writeInfo, writeError, isSilent, now }) {
  function writeEntry(write, { level, event, fields, error }) {
    if (isSilent) return;
    const entry = { waktu: now().toISOString(), level, event, ...selectSafeFields(fields) };
    if (error) entry.stack = error.stack;
    write(JSON.stringify(entry));
  }
  return {
    logInfo(event, fields = {}) { writeEntry(writeInfo, { level: 'info', event, fields }); },
    logError(event, error, fields = {}) { writeEntry(writeError, { level: 'error', event, fields, error }); },
  };
}

export function createAppLogger(nodeEnv) {
  return createLogger({
    writeInfo: (entry) => console.log(entry),
    writeError: (entry) => console.error(entry),
    isSilent: nodeEnv === 'test',
    now: () => new Date(),
  });
}

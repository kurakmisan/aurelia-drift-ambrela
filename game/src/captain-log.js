// AURELIA DRIFT — the Captain's Log. Every discovery, trade and warning the run
// produces is one dated entry here. The HUD shows the newest entries that fit
// its panel whole; the mission summary shows as many as its panel holds and
// says how many that is.
export function createLog() {
  return [];
}

export function addLog(log, elapsed, text, kind) {
  log.push({ t: elapsed, text, kind: kind ?? 'info' });
  if (log.length > 40) log.shift();
}

export function formatLogTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

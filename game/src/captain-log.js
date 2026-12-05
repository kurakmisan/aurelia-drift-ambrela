// AURELIA DRIFT — the Captain's Log. Every discovery, trade and warning the run
// produces is one dated entry here. The HUD shows the newest entries that fit
// its panel whole; the mission summary shows as many as its panel holds and
// says how many that is.
// Long enough to hold every find, trade and warning of a full Long Haul.
const LOG_LIMIT = 400;

export function addLog(log, elapsed, text, kind) {
  log.push({ t: elapsed, text, kind: kind ?? 'info' });
  if (log.length > LOG_LIMIT) log.shift();
}

export function formatLogTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${String(minutes).padStart(2, '0')}:${String(rest).padStart(2, '0')}`;
}

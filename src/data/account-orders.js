export function readAccountRecords(login, kind = 'orders') {
  try {
    const records = JSON.parse(localStorage.getItem(`shopproject-${kind}:${login}`));
    if (Array.isArray(records)) return records;
  } catch {
    // Пустая история остаётся доступна при ошибке чтения.
  }
  return [];
}

export function saveAccountRecord(login, kind, record) {
  const records = readAccountRecords(login, kind);
  localStorage.setItem(`shopproject-${kind}:${login}`, JSON.stringify([record, ...records]));
}

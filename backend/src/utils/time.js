const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export function nowInKolkata() {
  return new Date(Date.now() + IST_OFFSET_MS);
}

export function todayKolkataDateString() {
  return nowInKolkata().toISOString().slice(0, 10);
}

export function currentKolkataTimeString() {
  return nowInKolkata().toISOString().slice(11, 19);
}

export function isSlotInPast(slotDate, startTime) {
  const today = todayKolkataDateString();
  if (slotDate < today) return true;
  if (slotDate > today) return false;
  return startTime <= currentKolkataTimeString();
}

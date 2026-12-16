export function getTodayDateInputValue(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isPastDateInputValue(value, minimumDate) {
  return Boolean(value && value < minimumDate);
}

export function formatDateInputValue(value) {
  if (typeof value !== "string" || !value) return "";

  const datePart = value.slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(datePart) ? datePart : "";
}

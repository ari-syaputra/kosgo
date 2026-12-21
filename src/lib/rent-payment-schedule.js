export function createRentPaymentSchedule({ moveInDate, dueDay = 1, amount, count = 12 }) {
  const firstDueDate = new Date(
    Date.UTC(moveInDate.getUTCFullYear(), moveInDate.getUTCMonth(), dueDay, 12)
  );
  if (firstDueDate < moveInDate) firstDueDate.setUTCMonth(firstDueDate.getUTCMonth() + 1);

  return Array.from({ length: count }, (_, index) => {
    const dueDate = new Date(firstDueDate);
    dueDate.setUTCMonth(dueDate.getUTCMonth() + index);
    const period = `${dueDate.getUTCFullYear()}-${String(dueDate.getUTCMonth() + 1).padStart(2, '0')}`;
    return { period, dueDate, amount };
  });
}

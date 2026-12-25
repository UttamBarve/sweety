export const READING_SLOTS = [
  {
    value: "MORNING",
    label: "Morning (fasting)",
  },
  {
    value: "AFTER_BREAKFAST",
    label: "After breakfast",
  },
  {
    value: "AFTER_LUNCH",
    label: "After lunch",
  },
  {
    value: "AFTER_DINNER",
    label: "After dinner",
  },
];

export const getSlotLabel = (slot) => {
  return (
    READING_SLOTS.find((item) => item.value === slot)?.label ||
    slot
  );
};
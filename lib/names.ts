export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 30;
export const MAX_NAME_LENGTH = 40;
export const MAX_ROOM_NAME_LENGTH = 60;

export function normalizeName(name: string) {
  return name.trim().replace(/\s+/g, " ");
}

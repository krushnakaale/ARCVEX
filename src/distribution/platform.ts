export function detectPlatform(agent = navigator.userAgent) {
  if (/Android/i.test(agent)) return 'android';
  if (/Windows/i.test(agent)) return 'windows';
  return 'web';
}

export function detectInputs() {
  const touch = navigator.maxTouchPoints > 0;
  const mouse = matchMedia('(any-pointer: fine)').matches;
  return { touch, mouse, keyboard: mouse || matchMedia('(hover: hover)').matches, controller: typeof navigator.getGamepads === 'function' };
}

export const platformNames = { windows:'Windows', android:'Android', web:'Web' };

export function versionAtLeast(actual, minimum) {
  const parse = (value) => {
    if (typeof value !== "string" || !/^(0|[1-9]\\d*)\\.(0|[1-9]\\d*)\\.(0|[1-9]\\d*)$/.test(value)) {
      return null;
    }
    const parts = value.split(".").map(Number);
    return parts.every(Number.isSafeInteger) ? parts : null;
  };

  const left = parse(actual);
  const right = parse(minimum);
  if (!left || !right) return false;

  for (let index = 0; index < 3; index += 1) {
    if (left[index] > right[index]) return true;
    if (left[index] < right[index]) return false;
  }
  return true;
}

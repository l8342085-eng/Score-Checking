export function checkOptionsForCommand(command) {
  return command === "check-manual" ? { source: "manual" } : {};
}

// Input adapter: keyboard and pointer state, with one-shot actions consumed by the game loop.
const KEYS = new Set(["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " ", "e", "f", "p", "m"]);

export function createInput(canvas, onGesture) {
  const keys = new Set();
  const input = {
    left: false, right: false, thrust: false, brake: false, listen: false,
    surveyPressed: false, startPressed: false, restartPressed: false,
    pausePressed: false, mutePressed: false, pointerDown: false, pointer: { x: 0, y: 0 },
  };
  window.addEventListener("keydown", (event) => {
    if (KEYS.has(event.key) || event.key.toLowerCase() === "w" || event.key.toLowerCase() === "a" ||
      event.key.toLowerCase() === "s" || event.key.toLowerCase() === "d" || event.key.toLowerCase() === "r") {
      event.preventDefault();
    }
    const key = event.key.toLowerCase();
    const fresh = !keys.has(key);
    keys.add(key);
    if (key === "f" && fresh) input.surveyPressed = true;
    if (key === "r" && fresh) input.restartPressed = true;
    if (key === "p" && fresh) input.pausePressed = true;
    if (key === "m" && fresh) input.mutePressed = true;
    if (key === "enter" && fresh) input.startPressed = true;
    // Space is accepted as a title start and as the retry action consumed by the results state.
    if (key === " " && fresh) input.startPressed = true;
    onGesture?.();
  });
  window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
  window.addEventListener("blur", () => { keys.clear(); input.pointerDown = false; });
  canvas.addEventListener("pointermove", (event) => {
    const rect = canvas.getBoundingClientRect();
    input.pointer.x = ((event.clientX - rect.left) / rect.width) * canvas.width;
    input.pointer.y = ((event.clientY - rect.top) / rect.height) * canvas.height;
  });
  canvas.addEventListener("pointerdown", () => {
    input.pointerDown = true;
    input.startPressed = true;
    onGesture?.();
  });
  window.addEventListener("pointerup", () => { input.pointerDown = false; });

  input.read = () => {
    input.left = keys.has("a") || keys.has("arrowleft");
    input.right = keys.has("d") || keys.has("arrowright");
    input.thrust = keys.has("w") || keys.has("arrowup");
    input.brake = keys.has("s") || keys.has("arrowdown");
    input.listen = keys.has("e") || input.pointerDown;
    return input;
  };
  input.consume = (name) => {
    const value = input[name];
    input[name] = false;
    return value;
  };
  return input;
}

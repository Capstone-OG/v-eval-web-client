let pendingRequests = 0;
const listeners = new Set();

export const getPendingRequests = () => pendingRequests;

export function subscribeRequestActivity(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function beginRequest() {
  pendingRequests += 1;
  listeners.forEach((listener) => listener());
  let finished = false;
  return () => {
    if (finished) return;
    finished = true;
    pendingRequests -= 1;
    listeners.forEach((listener) => listener());
  };
}

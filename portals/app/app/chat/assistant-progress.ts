type Visibility = Pick<Document, "hidden" | "addEventListener" | "removeEventListener">;

export function watchAssistantProgress(page: Visibility, recover: () => void): () => void {
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const start = () => {
    if (!page.hidden && timer === undefined) timer = setInterval(recover, 3000);
  };
  const onVisibility = () => {
    if (page.hidden) {
      stop();
    } else if (timer === undefined) {
      recover();
      start();
    }
  };

  page.addEventListener("visibilitychange", onVisibility);
  start();
  return () => {
    stop();
    page.removeEventListener("visibilitychange", onVisibility);
  };
}

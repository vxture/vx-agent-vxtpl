/**
 * DS controls for explicitly labelled local presentation states.
 * @package @vxtpl/app
 * @layer Presentation
 * @category Component
 * @author AI-Generated
 * @date 2026-11-30
 */
import { Button, StatusBadge } from "../ds";
import { localDisplayAllowed } from "./local-display-samples";

export function LocalSampleNotice({ active, pathname }: { active?: boolean; pathname: string }) {
  if (!localDisplayAllowed()) return null;
  const choices = [["full", "\u5b8c\u6574\u6837\u672c"], ["empty", "\u7a7a\u5185\u5bb9"], ["locked", "\u53d7\u9650"], ["unavailable", "\u4e0d\u53ef\u7528"], ["live", "\u771f\u5b9e\u6570\u636e"]] as const;
  return <aside data-local-samples className="flex flex-wrap items-center gap-md py-md" aria-label="Local display samples">
    <StatusBadge tone="neutral">{active ? "\u672c\u5730\u5c55\u793a\u6837\u672c" : "\u672c\u5730\u9884\u89c8"}</StatusBadge>
    <span className="text-body-small text-muted-foreground">{"\u6837\u672c\u4ec5\u7528\u4e8e\u754c\u9762\u5c55\u793a\uff0c\u4e0d\u662f\u771f\u5b9e\u4e1a\u52a1\u7ed3\u679c\u3002"}</span>
    <div className="flex flex-wrap gap-xs">{choices.map(([mode, label]) => <Button key={mode} asChild size="default" variant="ghost"><a href={`${pathname}?sample=${mode}`}>{label}</a></Button>)}</div>
  </aside>;
}

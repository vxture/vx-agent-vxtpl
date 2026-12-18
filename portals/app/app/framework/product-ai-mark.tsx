/** Shared standard AI artwork. Header animates; internal uses stay static. */
export function ProductAiMark({ animated = false }: { animated?: boolean }) {
  return <picture className="product-ai-mark">
    {animated && <source media="(prefers-reduced-motion: reduce)" srcSet="/ai-agent-32.png" />}
    <img src={animated ? "/ai-agent-32.gif" : "/ai-agent-32.png"} alt="" aria-hidden="true" width={32} height={32} />
  </picture>;
}

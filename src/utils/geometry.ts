import type { PercentageRect, PixelRect, StageDimensions } from "@/types/navigation";

export function toStagePercentages(
  rect: PixelRect,
  stage: StageDimensions
): PercentageRect {
  const toPct = (value: number) => `${Number(value.toFixed(4))}%`;

  return {
    left: toPct((rect.x / stage.width) * 100),
    top: toPct(((rect.y - stage.cropTop) / stage.croppedHeight) * 100),
    width: toPct((rect.width / stage.width) * 100),
    height: toPct((rect.height / stage.croppedHeight) * 100),
  };
}

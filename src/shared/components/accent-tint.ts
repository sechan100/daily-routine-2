/**
 * 테마의 강조색을 배경에 옅게 섞은 색. 밝은 테마와 어두운 테마 모두에서 배경 위에 자연스럽게 얹힌다.
 * @param percent 강조색의 비율(0~100)
 */
export const accentTint = (percent: number) => `color-mix(in srgb, var(--interactive-accent) ${percent}%, transparent)`;

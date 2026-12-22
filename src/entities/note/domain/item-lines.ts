const isIndented = (line: string) => /^[ \t]+\S/.test(line);

/**
 * task 줄 바로 뒤의 줄들 중 그 목록 항목에 속한 줄(들여쓴 하위 항목과 그 사이의 빈 줄)만 앞에서부터 고른다.
 * 들여쓰지 않은 줄('### 일기' 같은 heading, 문단)부터는 task가 아니라 그날의 노트에 쓴 글이다.
 */
export const takeItemLines = (lines: string[]): string[] => {
  let end = 0;
  for(let i = 0; i < lines.length; i++){
    if(isIndented(lines[i])) end = i + 1;
    else if(lines[i].trim() !== '') break;
  }
  return lines.slice(0, end);
}

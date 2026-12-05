/** Marks Chinese runs with lang="zh-Hans" so they get the right font and voice. */
export function Text({ children }: { children: string }) {
  return children.split(/([㐀-鿿]+)/).map((part, i) =>
    i % 2 ? (
      <span key={i} lang="zh-Hans">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

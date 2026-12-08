# Step 5 solution (open ONLY after you tried)

```js
export function sortWords(words, mode) {
  const sorted = [...words];
  switch (mode) {
    case "az":
      return sorted.sort((a, b) => a.word.localeCompare(b.word));
    case "hardest":
      return sorted.sort((a, b) => a.level - b.level || a.word.localeCompare(b.word));
    case "newest":
    default:
      return sorted.sort(
        (a, b) => b.dateAdded.localeCompare(a.dateAdded) || Number(b.id) - Number(a.id)
      );
  }
}
```

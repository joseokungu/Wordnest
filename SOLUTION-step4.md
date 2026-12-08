# Step 4 solution (open ONLY after you tried)

```js
export async function fetchSuggestions(prefix) {
  const response = await fetch(`${DATAMUSE_URL}/sug?s=${encodeURIComponent(prefix)}&max=6`);
  if (!response.ok) throw new Error("Server error: " + response.status);
  const data = await response.json();
  return data.map((item) => item.word);
}
```

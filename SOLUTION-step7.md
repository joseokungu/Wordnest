# Step 7 solution (open ONLY after you tried)

```js
export function pickDistractors(pool, correctItem, count = 3) {
  const others = pool.filter((item) => item.id !== correctItem.id);
  return shuffle(others).slice(0, count);
}
```

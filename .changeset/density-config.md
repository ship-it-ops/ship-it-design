---
'@ship-it-ui/tokens': patch
---

`ship-it.config.ts` has a new `density` key that sets density tokens per
density. Each value is written on `:root` as the token's source variable,
`--density-comfortable-<name>` or `--density-touch-<name>`, and `data-density`
on an element still chooses between the two:

```ts
export default defineConfig({
  density: { touch: { controlHMd: '48px' } },
});
```

writes `:root { --density-touch-control-h-md: 48px; }`. Values take the same
forms as `radius`: `0`, a length in `px`, `rem`, `em` or `%`, `calc(...)` or
`var(--name)`. An unknown density or token is ignored with a warning; an unsafe
or malformed value fails the build with an error naming the key.

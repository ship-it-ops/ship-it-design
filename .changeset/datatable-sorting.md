---
'@ship-it-ui/ui': patch
---

`DataTable` sorts in a new order. This is a change in behaviour for every
sortable column:

- **Blanks last.** `null`, `undefined`, the empty string and `NaN` now sort
  after every other value in both directions. Before, an empty string sorted
  first when ascending, and a `null` or `undefined` sorted as the words "null"
  and "undefined".
- **Numeric text by value.** Strings that are plain numbers, such as `"9"`,
  `"2.45"` or `"-10"`, now compare by value, so `"9"` comes before `"10"`.
  Before, they compared character by character. In a column that holds both,
  plain numbers come before other text, so `"1.10"` and `"1.5"` come before
  `"1.7-beta"`.
- **Digit runs in text as whole numbers.** Other text now compares each run of
  digits as a whole number, so `"Unit 9"` comes before `"Unit 10"`. Case and
  accents order as before.

A column's `accessor` may now return `null` or `undefined` as well as a string
or a number, and a column with no `cell` prints nothing for a blank instead of
"null", "undefined" or "NaN". A number written with something attached, such
as `"4.5 MB"` or `"-5%"`, is still text and can sort the wrong way round:
return a number from `accessor` and format it in `cell`.

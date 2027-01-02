# @ship-it-ui/ui

## 0.0.24

### Patch Changes

- 23d91f4: Behaviour change: on a right-to-left page, the Left and Right arrow keys of `Tree`, `Calendar`, `SwatchGroup` and `Rating` follow the reading direction, and an `OTP` code reads left to right. A left-to-right page is unchanged.

  In a `Tree`, Left opens a closed branch or moves to its first child, and Right closes it or moves to the parent. Its rows are indented from the right, and the marker of a closed branch points left.

  In a `Calendar`, and so in `DatePicker` and `DateRangePicker`, Left moves to the day after and Right to the day before, which is where the mirrored week grid draws them.

  In `SwatchGroup` and `Rating`, Left selects the next one and Right the previous one. Up and Down are unchanged.

  These keys follow the direction drawn at the component, so they are also right in a right-to-left region of a left-to-right page, and in a left-to-right region of a right-to-left one.

  The boxes of an `OTP` run left to right in both directions, as digits do in right-to-left text, and its arrow keys are unchanged: Left is the box on the left. Under `<html dir="rtl">` or a right-to-left `DirectionProvider` the group stands at the right of its row, the side reading begins on. A `justify-` class in `className` places it elsewhere.

- 23d91f4: Behaviour change: on a right-to-left page, `Carousel` scrolls to its slides and counts them, and the arrow keys and buttons of `Lightbox` follow the reading direction. A left-to-right page is unchanged.

  A `Carousel` used to stay on its first frame, which in a looping one is a copy of the last slide, and to report negative indexes. It now scrolls to the slide it is asked for, and `onIndexChange` gets indexes from 0 to the last slide. Its previous button is at the start side, the right, and its next button at the end side, and their carets are mirrored: the previous one points right and the next one left.

  In a `Lightbox`, Left shows the next photo and Right the previous one. Its previous button is at the start side and its next and close buttons at the end side, with the carets mirrored in the same way. A lightbox is drawn in `<body>`, outside whatever opened it, so it follows `dir` on `<html>`, not the direction of the region it was opened from.

  `ListingCard` shows its photos in a `Carousel`, and `ListingDetail` in a `Carousel` and a `Lightbox`, so both change with them.

- 23d91f4: `cn()` now treats a left/right class (`ml-4`), its start/end twin (`ms-4`) and the class for both sides (`mx-4`) as the same slot, so the later one wins. This covers margins, padding, insets, border widths and colours, rounded corners, and scroll margins and padding.

  Behaviour change: a both-sides class passed in `className` (`px-2`, `mx-0`, `inset-x-0`, `border-x-0`) now replaces a component's start/end class, and a start/end class passed in (`ms-2`) replaces a component's left/right one; in both cases the two used to stay and the component's won. A left/right class passed in (`pl-4`) replaces a component's start/end class too: on a left-to-right page it already won, and the difference shows on a right-to-left page, where the component's class used to stay on the other side. It shows today where a component's classes are already logical, such as the radio item of a menu and the rows of a sortable list.

- 23d91f4: Behaviour change: on a right-to-left page, `Avatar`, `AvatarGroup`, `SplitButton`, `Chip`, `Dialog`, `Field`, `Switch`, `BackLink` and the back button of `Topbar` are mirrored. A left-to-right page is unchanged.

  The status dot of an `Avatar` sits at its bottom left. The avatars of an `AvatarGroup` overlap evenly: the first two used to stand apart, and the last one stuck out of the group.

  The two segments of a `SplitButton` are square where they meet, with the divider between them, and round at the outer corners. It used to be the other way round.

  A `Chip` has its larger padding at the start and its smaller one at the end, where the remove button is, as on a left-to-right page.

  The close button of a `Dialog` is in the top left corner, and a long title stays clear of it on that side.

  The asterisk of a required `Field` keeps its gap from the label. It used to touch it.

  The thumb of a `Switch` rests at the right and moves left when it is turned on.

  The default arrow of a `BackLink` and the back arrow of a touch `Topbar` point right, towards the side reading begins on. An `icon` you give a `BackLink` is drawn as you made it.

- 23d91f4: `DirectionProvider` and `useDirection` are new: one setting for the reading direction. The library reads `dir` on `<html>`, so an app rendered in the browser sets `<html dir="rtl">` and nothing else, and a later change of the attribute is followed. A server cannot read the attribute and renders left-to-right, so a server-rendered right-to-left app wraps itself in `<DirectionProvider dir="rtl">` as well as setting `dir` on `<html>`. The provider tells the components the direction; it does not turn the page, which is what `dir` does. A region that reads the other way takes a provider of its own, inside an element with that `dir`.

  `useDirection()` returns `'ltr'` or `'rtl'` for your own components: the `dir` of the nearest provider, else `'rtl'` when `<html>` has `dir="rtl"`, else `'ltr'` (`dir="auto"` counts as left-to-right). Given a direction, `useDirection(dir)` returns it.

  The stylesheet declares `--ship-dir`: `1` at the root and under `dir="ltr"`, `-1` under `dir="rtl"`, the nearest attribute winning. It is there for what CSS cannot mirror by itself, such as a glyph or a keyframe. Read it with a fallback: `var(--ship-dir,1)`.

  In development the outermost `DirectionProvider` renders one hidden `<span>` before its children, to check the direction around it, and warns in the console when the page is drawn the other way there. A provider whose only child is `<html>` renders no `<span>` and makes no check. A provider for one region goes inside an element that can hold a `<span>`, so not directly inside a table row or a `<select>`. A production build renders no element.

- 23d91f4: `Drawer` and `FormDrawer` take `side="start"` and `side="end"`, which follow the reading direction, and their default is now `end` where it was `right`. On a left-to-right page the end side is the right, so a drawer with no `side` opens where it did. `side="left"` and `side="right"` always mean that side, in either direction. The stylesheet has two keyframes for the new sides, `ship-slide-in-start` and `ship-slide-in-end`.

  Behaviour change: on a right-to-left page, a drawer with no `side` opens on the left, and the actions in its header stay beside the close button. On such a page toasts sit in the bottom-left corner, slide in from the left and are swiped away to the left, with their coloured edge on the right. The swipe follows the `DirectionProvider` around the `ToastProvider`, else `dir` on `<html>`. On such a page the bar of an indeterminate `Progress` moves from right to left.

  Behaviour change: the `DrawerSide` type has two more members, `'start'` and `'end'`. An app that builds a `Record<DrawerSide, …>` adds those two keys.

- 23d91f4: Behaviour change: on a right-to-left page, `Select`, `DropdownMenu`, `ContextMenu` and `Menubar` follow the page's direction. They take it from the `DirectionProvider` around them, else from `dir` on `<html>`; a `dir` prop still wins. On such a page the trigger and the list of a `Select`, and the open menu of the other three, are now written right-to-left, where they used to be left-to-right whatever the page said, and in a `Menubar` the left arrow now moves to the next menu and the right arrow to the previous one. The tick of a `MenuCheckboxItem` is on the start side of the item, as the tick of a `MenuRadioItem` already was.

  `SelectRoot`, `DropdownMenu`, `DropdownMenuRoot`, `ContextMenu` and `ContextMenuRoot` are now components around the Radix root, with the same props. They used to be the Radix root itself.

  Behaviour change: Radix's own `DirectionProvider` no longer reaches `Select`, `DropdownMenu`, `ContextMenu` and `Menubar`. Use the `DirectionProvider` of this package instead, or set `dir` on `<html>`.

- 23d91f4: Behaviour change: on a right-to-left page, `NavBar`, `Sidebar`, `NavItem`, `NavSection` and the phone drawer of `AppShell` sit on the side reading begins on. A left-to-right page is unchanged.

  The menu of a horizontal `NavBar` follows the page's direction. It takes it from the `DirectionProvider` around it, else from `dir` on `<html>`; a `dir` prop of `ltr` or `rtl` on the `NavBar` still wins. Inside `<html dir="rtl">` the menu used to be written left-to-right, and its arrow keys moved as on a left-to-right page. Now it is written right-to-left: the left arrow moves to the next item and the right arrow to the previous one, and a dropdown opens under the right end of the menu.

  The phone drawer of a `NavBar` and of an `AppShell` opens on the right.

  A vertical `NavBar` and a `Sidebar` have their border on the left edge, towards the page. The nested list of a `NavBar` group, and the body of a `NavSection` with an `indent`, are indented from the right with their rule on that side. The text of a `NavItem` that is a button, of a `NavBar` group or dropdown item, and of a collapsible `NavSection` heading is aligned to the right.

  The marker of a closed `NavBar` group and of a closed `NavSection` points left, and the icon of the collapse button of an `AppShell` is mirrored.

  In a collapsed rail the tooltip of a `NavItem` opens on the left of the item, away from the rail's edge. It follows the `DirectionProvider` around the item, else `dir` on `<html>`.

  Behaviour change: Radix's own `DirectionProvider` no longer reaches the menu of a `NavBar`. Use the `DirectionProvider` of this package instead, or set `dir` on `<html>`.

- 23d91f4: Behaviour change: on a right-to-left page, `Alert`, `Banner`, `CommandPalette`, `FilterPanel`, `OnboardingChecklist`, `PriceBreakdown`, `Progress`, `RecordCard`, `RecordRow` and `TabBar` are mirrored. A left-to-right page is unchanged.

  In an `Alert`, the coloured rule of the tone is on the right edge, where reading begins, and the gap before the `action` is on its right.

  In a `Banner`, the `action` is pushed to the left end of the row.

  In a `CommandPalette`, the text of an option is aligned to the right. The panel stays centred.

  In a `FilterPanel`, the reset button and the count of each option are at the left end of their rows, a facet heading is aligned to the right, and the marker of a closed facet points left.

  In an `OnboardingChecklist`, the progress label is at the left end of the header and the text of an item is aligned to the right.

  In a `PriceBreakdown`, the gap beside the `currency` of the total is on its right. That puts it between the total and a currency written in a right-to-left script, which is drawn to the left of the total. A code in Latin letters, such as `USD`, is drawn to the right of a total in digits, and the gap is then on its far side.

  In a `Progress`, the percent is at the left end of the label row.

  In a `RecordCard` and a `RecordRow`, a title that is a button (`onClick` without `href`) aligns its text to the right.

  In a `TabBar`, the `badge` of an item hangs off the top left corner of its icon.

- 23d91f4: Behaviour change: on a right-to-left page, `Timeline`, `ActivityTimeline`, `DatePicker`, `DateRangePicker`, `ListingCard` and `ListingDetail` are mirrored. A left-to-right page is unchanged.

  In a `Timeline` and an `ActivityTimeline`, the rail and the markers are on the right, and the events are to their left. In an `ActivityTimeline`, the time of an event is at the left end of its row.

  In a `DatePicker` and a `DateRangePicker`, the text of the trigger is aligned to the right, beside its icon. The chosen range of a `DateRangePicker` is drawn as one left-to-right unit on any page, first date to second, with `→` between them.

  In a `ListingCard`, the verified badge and the `flag` are in the top right corner of the photo, and the favorite button and the photo counter are in the top left.

  In a `ListingDetail`, the `flag` is in the top right corner of the photo and the photo counter is in the top left. The button that opens the photo viewer is in the top right corner of the photo, and in the bottom left in the `spec` variant. The close button is in the top left corner of the dialog. The dialog stays centred.

- 23d91f4: Behaviour change: on a right-to-left page, `Tabs`, `RadioGroup`, `SegmentedControl`, `Slider`, `Accordion` and `ScrollArea` now follow the page's direction. Inside `<html dir="rtl">`, `Tabs`, `RadioGroup`, `SegmentedControl`, `Slider` and `ScrollArea` used to be drawn left-to-right, and their arrow keys moved as on a left-to-right page. Now they are drawn right-to-left: in tabs, a radio group and a segmented control the Left arrow key moves to the next item, a slider fills from the right, and a scroll area has its vertical scrollbar on the left. In a horizontal accordion the Left arrow key now moves to the next trigger. The value text beside a slider is aligned to its end and an accordion trigger's text to its start, and the enlarged tap area of a scroll area's thumb stays centred on the thumb. A `dir` prop on any of the six still wins.

  Behaviour change: Radix's own `DirectionProvider` no longer reaches these six. An app that used it sets `dir` on `<html>`, or uses this library's `DirectionProvider`.

- 23d91f4: Behaviour change: on a right-to-left page, a strip of `Tabs` or `SectionNav` that scrolls sideways now brings its current item into view, the active tab or the current link, as it does on a left-to-right page. The strip used to go back to its start instead, which could leave that item out of sight. The item is also brought into view again when the reading direction changes, because a browser puts a strip back to its start when its direction flips.
- 23d91f4: A `DataTable` column takes `align: 'start'` and `align: 'end'`, which follow the reading direction, and a column with no `align` is now `start` where it was `left`. `ComparisonTable` takes `headerAlign="start"`, and its default is now `start` where it was `left`. On a left-to-right page the start is the left, so a table with neither set looks as it did. `'left'` and `'right'` always mean that side, in either direction.

  Behaviour change: on a right-to-left page, a `DataTable` column with no `align` starts at the right: its header, its cells and its placeholder bars while `loading`. A column with `align: 'left'` or `align: 'right'` does not move, so write `align: 'end'` for numbers that should follow the direction. The placeholder bar of an `align: 'left'` column sits on the left, where its text will be.

  The sort mark of a header is drawn before the text when the column ends at the end of the line, so that the header ends where its numbers end: with `align: 'end'`, and on a right-to-left page with `align: 'left'` where it was `align: 'right'`. The table takes the direction from the `DirectionProvider` around it, else from `dir` on `<html>`. In a `flush` table, the tap area of the last sort button follows the direction of the table itself, so it stays inside a left-to-right table on a right-to-left page.

  In a `ComparisonTable` with no `headerAlign`, the option columns start at the right on a right-to-left page, and the feature names and group headings do whatever `headerAlign` is.

  Behaviour change: the type of a column's `align` has two more members, `'start'` and `'end'`, and the type of `headerAlign` has one more, `'start'`. An app that builds a `Record` keyed by either type adds the new members.

## 0.0.23

### Patch Changes

- fe52b16: An app now ships only the components it imports, where it used to ship the whole library. The exception is the icons: `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` and `IconGlyph` look icons up by name, so an app that uses one of them, or `ThemeModeControl`, which is built on `SegmentedControl`, still ships every icon.

  Behaviour change: the files inside `dist` are arranged differently. The import paths are the same: import from `@ship-it-ui/ui` and `@ship-it-ui/ui/theme` as before. Rollup, and Vite without `@vitejs/plugin-react`, print more warnings that `use client` was ignored, one for each file. They are harmless.

- fe52b16: An app that loads its own fonts can now leave out the 20 font files of the package: import `@ship-it-ui/ui/styles/globals.no-fonts.css` in place of `@ship-it-ui/ui/styles/globals.css`. The rest of the stylesheet is the same. Name your fonts with `typography.fontFamily` in `ship-it.config.ts`. `font-mono` and the three display families have no font file either then, so each falls to the next family in its stack unless your app loads one.

  `globals.css` and `globals.base.css` give the same CSS as before.

- fe52b16: `AppShell` takes three new props. `collapseBelow` (`'sm'`, `'md'` or `'lg'`, default `'md'`) sets the width below which the bar and the drawer replace the rail. `mainClassName` adds classes to `<main>`. `currentPath` takes the address of the current page and closes the phone drawer when it changes, for a navigation that did not start from a link in the drawer. If you give the document a `scroll-padding-top` for the bar, use the same width there as in `collapseBelow`.

  Behaviour change: the phone drawer of `AppShell` closes when the window grows past the breakpoint, where it used to stay open over the rail, and focus moves to the rail. With a controlled `navOpen`, `onNavOpenChange(false)` is called once when this happens. A drawer opened on a window that is already that wide stays open.

  The scrolling list of the rail is now positioned, so a visually hidden label inside it cannot widen the page.

- fe52b16: `Badge` takes `truncate`, which cuts a label that does not fit with an ellipsis instead of letting the badge run past its container. The container has to limit the width; in a table cell, give the badge a `max-w-*` class.

  `RecordRow` and `RecordCard` take `wrap`. In a narrow row or card, the status, the meta text of a row and the actions then drop to another line, the last one first, so the title keeps a readable width. The actions stay at the end of their line.

- fe52b16: `Button` takes `wrap`, which lets a long label take several lines instead of making the button wider than its container. The button grows in height, and a label that fits on one line keeps the height of its size. It works with every variant and with `asChild`.

  `TextLink` takes `variant="underlined"`, which has the colour of the text around it and is always underlined. Use it for a link in running text that should not draw the eye, since it does not rely on colour.

- fe52b16: Behaviour change: the header of `Card` wraps. The `actions` drop below the title when they would leave it less than 8rem, or less than half of a narrow card, also when the title is shorter than that. Actions that do not fit on one line wrap onto more, so they stay inside the card.

  Behaviour change: in the title of `Card` and `CardLink`, a word too long for the card breaks onto the next line, where it used to run out of the card.

- fe52b16: The package now includes its `CHANGELOG.md`. Every release before 1.0 is a patch, so the changelog, not the version number, says when behaviour changes. The docs page "Upgrading and stability" says how those entries are marked.
- fe52b16: Behaviour change: a mouse click or a tap on a clickable `Card`, a clickable `RecordCard` or `RecordRow`, or a `DataTable` row that opens something now focuses its button or link, without drawing a ring, so a dialog opened that way returns focus there and Enter or Space afterwards acts on that control. A click on a `DataTable` row with `onRowOpen` no longer draws a ring around its button. A handler that moves focus itself still wins, because it runs after.
- fe52b16: Behaviour change: a Combobox shows a down arrow at its end edge, and its text has more end padding so that it does not run under the arrow.
- fe52b16: Behaviour change: a disabled Combobox with a `name` submits nothing with its form, like any disabled form control. It submitted its value. An app that needs the value sends it in a hidden input of its own.

  A Combobox that becomes `disabled` while its list is open closes the list, removes typed text that was not picked and picks nothing. In a `fieldset` that becomes disabled, a press on an option picks nothing and closes the list.

  Keys pressed while an input method composes text, as for Japanese, Chinese or Korean, no longer reach a Combobox's list, so the Enter that confirms the text does not pick an option.

  Behaviour change: when `options` change while a Combobox's list is open, a highlight the user moved stays on the same option, where it stayed at the same place in the list. Otherwise the selected option is highlighted when it arrives, or the first option while the user types or when nothing is selected.

- fe52b16: Behaviour change: a Combobox shows the label of its selected option. An app that already passes `value` now sees that label in the box, and the box follows `value` when it changes.

  The label stays when `options` no longer hold the selected option. An option whose `label` is not a string can give the text to show as `textValue`.

  Behaviour change: while a Combobox has a selection and the user is not typing, the box ignores a controlled `query`, and the list is not filtered by it.

  Behaviour change: when a Combobox has both `defaultValue` and `defaultQuery`, the box starts with the label of `defaultValue`, where it started with `defaultQuery`.

  Behaviour change: typing in a Combobox no longer clears its selection, and no longer calls `onValueChange('')`. Emptying the box does both.

  Behaviour change: after a pick a Combobox's `query` is `''`, where it was the picked label. `onQueryChange('')` fires when a search ends.

  Behaviour change: when a search ends in a pick, a Combobox calls `onQueryChange` before `onValueChange`, where it called `onValueChange` first.

  Behaviour change: typed text that was not picked no longer stays in a Combobox's box. When the user leaves the box, presses outside it or submits its form, text that is the label of exactly one enabled option, ignoring case and spaces around it, picks that option and calls `onValueChange`. Any other text is removed: the selected option's label comes back, or the box is empty when nothing is selected. An app that kept free text in the box will see it removed. On a touch screen a tap outside does this, and a swipe that scrolls the page only closes the list.

  Behaviour change: Escape in a Combobox removes typed text that was not picked. The selected option's label comes back, or the box is empty when nothing is selected.

  Behaviour change: a selection with no label to show as text shows its raw `value` in the box, where the box was empty or kept the typed text. That is an option with a JSX `label` and no `textValue`, or a `value` whose option was never in `options`.

  Behaviour change: an app that passes a saved id as `value` before its options arrive shows that id in the box until they do. To avoid this, include the saved option, with its label, in `options` from the start.

  Behaviour change: a form submitted while the user types in a named Combobox submits what the box shows once the typed text is settled: the option the text names, else the current selection. It submitted an empty string. This holds for every Combobox in the form. `form.submit()` fires no `submit` event, so it submits the current selection and leaves the typed text; use `form.requestSubmit()`.

  Behaviour change: a form submitted with `form.requestSubmit()` in the handler that changes a Combobox's selection, such as `onValueChange`, submits the new value, where it submitted the old one. Set your own state before the call. A `value` that is applied later, from a timer, a transition or a request, is not waited for: the form submits the value it had.

  Behaviour change: a form that submits itself on every change event settles a Combobox's typed text at each keystroke, so the user cannot type a search. Submit from `onValueChange` instead.

  Behaviour change: calling `form.requestSubmit()` inside a React effect, in a form with a Combobox, makes React log an error about `flushSync` in development. Typed text is then settled just after the form is sent, so the form carries the earlier value. Call it from an event handler.

- fe52b16: A Combobox draws its list in a layer above the page, so a scrolling popover, drawer or dialog no longer cuts it off. The list takes the theme, density and direction of the nearest `data-theme`, `data-density` and `dir` around the box.

  A Combobox now works inside `MoreFilters`.

  Behaviour change: a Combobox's list opens above the box when there is no room below, where it always opened below.

  Behaviour change: a Combobox's list is drawn above dialogs and drawers, where it was drawn below them.

  Behaviour change: a Combobox's list is no longer a descendant of the Combobox's wrapper. It is drawn at the end of `body`, or of the shadow root the Combobox is in, so styles and queries that reached it through an ancestor no longer do.

- fe52b16: Behaviour change: a click on a Combobox's box opens its list when it is closed, for example after a pick or Escape. The click also selects the shown label, so typing replaces it. A click inside a highlighted part of the label selects all of it.

  Behaviour change: with a selection shown, a Combobox's list opens on every option, with the selected one highlighted and scrolled into view. The highlighted option stays in view as the arrow keys move it.

  Behaviour change: Enter with a Combobox's list open and nothing to choose no longer submits an enclosing form.

- fe52b16: The components import the icons they draw one by one, from `@ship-it-ui/icons/glyphs`, where they used to look each one up by name among all the icons. They look the same as before.

  `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail` and `ComparisonTable` can draw an icon that the app names, so they still look that one up, which needs all the icons.

- fe52b16: Behaviour change: `DatePicker` and `DateField` with `name` now submit the chosen day, such as `2026-04-15`, not a UTC time such as `2026-04-14T20:00:00.000Z`, which could be the day before. The value is still empty when no date is chosen, and `onValueChange` still gives a `Date`. If you read the submitted value, read its three parts: `new Date('2026-04-15')` is midnight UTC, which is the day before in the Americas.

  Behaviour change: a disabled `DatePicker` or `DateField` no longer submits its value.

- fe52b16: The new `LabelsProvider` sets the default words of the components under it in one place, for an app with its own voice or in another language. Its `labels` prop takes any of thirteen words: the loading, loaded and empty texts, the title, reference word and retry button of an error, the names of close and dismiss buttons, the note on a link that opens in a new tab, and the four words of a table's sort select. A component's own prop still wins over the provider, and a word you do not set stays as it is.

  Put the provider in the root layout, outside `ToastProvider`, so that toasts take its words too. It works in a server component.

  The names of the direction button of `DataTableSortSelect`, "Sort ascending" and "Sort descending", can now be changed, through the provider.

- fe52b16: Behaviour change: a `Dialog`, `AlertDialog` or `WizardDialog` taller than the window is now capped at the window's height less 40px, and what is between its title and its footer scrolls. In a `WizardDialog` that is the description, the progress list and the step, and each step opens at its top, unless it focuses a field or scrolls as it mounts. The title and footer stay in view.

  Behaviour change: in `Dialog`, `AlertDialog` and `WizardDialog`, something in the content that is positioned to overhang it, such as a badge on a corner, is now cut off at the edge of the scrolling element.

  Behaviour change: in `Dialog`, `AlertDialog`, `WizardDialog`, `Drawer` and `FormDrawer`, an absolutely positioned element in the content that has no positioned parent of its own is now placed from the scrolling element, where it used to be placed from the panel. It scrolls with the content, so focus on a visually hidden control brings it into view.

  Behaviour change: in `Dialog`, `AlertDialog` and `WizardDialog`, the outer margins of the first and last element of the content no longer collapse with the space around them, so content with such margins takes more height.

  Behaviour change: in `Dialog` and `AlertDialog`, a child that renders nothing (a component that returns `null`) counts as content, and now adds the space a body would have.

  The hidden native input that a `SegmentedControl`, `Switch`, `Checkbox` or `Radio` has in a form now stays within the control. It used to stick out to its left, which in a right-to-left page could make the element around it scroll sideways into empty space.

  Otherwise a dialog that fits the window looks as before.

- fe52b16: `Dropzone` binds to the `Field` around it: its file input is named by the field's label followed by the drop area's title, and takes the field's hint, error and required mark. The drop area has a red border when the field has an error, or when you set `aria-invalid`.

  Behaviour change: a dropped file that `accept` refuses, and every file after the first when `multiple` is false, no longer reach `onFiles`, which is not called when none is left. The new `onReject` gets them, so that an app can say why. `accept` goes by a file's name and by the type the browser reports, which can be empty, so list extensions beside MIME types.

  Behaviour change: `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid` and `aria-required` on a `Dropzone` now go to its file input, not to the drop area. `id` still goes to the drop area.

- fe52b16: `ErrorState` and `EmptyState` can stand for a whole page. `titleRef` gives you the heading, so that you can move focus to it when the state appears; pass `live="off"` when you do, or the title is read twice. `plain` leaves out the border, the background, the radius and the padding.

  The retry button of `ErrorState` takes its look from `retryVariant` and its size from `retrySize`. Without them it stays small and secondary.

  `DataState` takes `errorTitle`, `errorDescription`, `errorReference` and `errorTitleAs` for its default error state, so changing its words no longer needs a custom `errorState`. A custom `errorState` ignores them.

  Behaviour change: `EmptyState` and `ErrorState` draw no heading when `title` is `null`. They used to draw an empty one, which a screen reader announced and which took up a gap above the description.

- fe52b16: `FormDrawer` takes `actions`, controls in its header between the title and the close button; `bodyClassName`, the classes of the element around its fields; and `submitVariant`, the variant of its submit button, such as `destructive` for a form that deletes.

  Behaviour change: the direct children of a `FormDrawer` are now 16px apart, where they used to touch. A form already wrapped in one element is unchanged, and `bodyClassName="space-y-0"` removes the space.

- fe52b16: The `icon` of a `SegmentedControl` option and the `leadingIcon` of an `AccordionTrigger` also take an element, for an icon that `@ship-it-ui/icons` has no name for. The element is hidden from screen readers, so it adds nothing to the name of the control, and it keeps its own size: 12px matches the named icons in a `sm` segmented control, 14px in a `md` one, and 16px in an accordion. A string is still looked up as an icon name.
- fe52b16: `Input`, `PasswordInput`, `TextField` and `PasswordField` take `inputClassName`, classes for the input itself, such as `font-mono`. `className` still goes where it did.
- fe52b16: The flag of `ListingCard` and `ListingDetail`, and the "Verified host" badge of `ListingCard`, now lie on an opaque surface instead of letting the photo behind them show through, so their words read the same on every photo.
- fe52b16: Behaviour change: in `Dialog`, `AlertDialog`, `WizardDialog`, `Drawer` and `FormDrawer`, Tab now stops on the scrolling part while it overflows and holds nothing else that takes focus, so that text longer than the window can be scrolled by keyboard. It is then a `group` named by the overlay's title, or "Content" in a `Dialog` without a title, and shows a focus ring. When the content fits, or holds a control that takes focus, nothing is added.

  Behaviour change: an overlay with such text opens with focus on the text when the text comes before its first button: a `Dialog` or a `WizardDialog`, and a `Drawer` or `FormDrawer` with no button in its header (`side="bottom"`, no title, or `dismissible={false}` without `actions`). It used to open on the first button. An `AlertDialog` still opens on its `AlertDialogCancel`, and a `Drawer` with a close button in its header still opens on that. `onOpenAutoFocus`, where the overlay has it, still chooses another element.

- fe52b16: Behaviour change: a horizontal `NavBar` draws the `badge` of an item that has `children`, between its label and its arrow. The badge used to be left out there, while a vertical `NavBar` and the phone drawer showed it.
- fe52b16: Behaviour change: `NavItem` and `NavBar` draw no badge for `false` and `''`, where they used to draw an empty pill, and `NavItem` no longer reads out its `badgeLabel` for them. So `badge={count > 0 && count}` shows no badge for a count of zero. A badge of `0` still shows "0".

  Behaviour change: the icon slot of a `NavItem`, and of a group in a vertical `NavBar`, is at least 14px wide and grows with its icon, where it used to be 14px wide whatever the icon. A larger icon no longer runs into the label, and moves the label along by its extra width. Use one icon size in a list so that the labels line up.

  The scrolling list of a vertical `NavBar` is now positioned, so a visually hidden label inside it cannot widen the page.

- fe52b16: Behaviour change: at touch density, these controls are at least 44px high, so a finger reaches them: the tabs of `Tabs`, the links of `SectionNav`, `NavItem`, the toggle of a collapsible `NavSection`, the links, dropdown buttons, dropdown links and groups of `NavBar`, the segments of `SegmentedControl`, the items of `DropdownMenu`, `ContextMenu` and `Menubar`, the triggers of `Menubar`, the options of `Select`, and `BackLink`. Segments and `BackLink` are at least 44px wide too. A tab or section link narrower than that keeps its width, and a tap just beside it still reaches it. At comfortable density their sizes stay as they were.

  Behaviour change: the tabs of `Tabs` and the links of `SectionNav` are positioned now, at every density: give your own sticky header a `z-index`, so that they scroll under it. They also hold one more element, empty and last, for that tap area; a selector such as `[&>*]` or `:last-child` in your own classes finds it. A `Tab` with `asChild` has the height at touch density, but not the tap area beside it.

  Behaviour change: at touch density, the box of a `SegmentedControl` and the bar of a `Menubar` grow to hold their taller contents. If you gave a `SegmentedControl` a height for touch density, you can drop it.

- fe52b16: `AlertDialog` takes `dismissible`: when it is `false`, Escape does not close the dialog. `Dialog`, `DialogContent`, `Drawer` and `FormDrawer` take `closeLabel`, the accessible name of their close button, which stays "Close" by default.

  Behaviour change: the footers of `Dialog`, `AlertDialog`, `Drawer` and `WizardDialog` wrap onto a second line when their buttons do not fit, where they used to overflow.

- fe52b16: Closing something that was opened from a sticky header no longer scrolls the page. Focus returned to the button in the header, and the browser scrolled towards the place the header has without `position: sticky`. This covers the phone drawer of `AppShell`, every dialog, drawer and sheet, `Popover`, `MoreFilters`, `DatePicker`, `DateRangePicker`, `DropdownMenu` and `Menubar`. A menu item, link or button that scrolls the page itself as it closes one of these now gets there; the return of focus used to send the page elsewhere. For a button that is not in a sticky box nothing changes: the page still scrolls to it when it is out of view.

  Toasts can be reached with F8 from an open `Sheet`, as from the other modal overlays.

- fe52b16: `Dialog`, `AlertDialog`, `Drawer` and `FormDrawer` take `onOpenAutoFocus`, to choose which element has focus when they open: call `event.preventDefault()` in it and focus the element.

  Behaviour change: a `FormDrawer` opens with focus in the first field of its body, where it used to open on the Close button. When that field is a group of radios, focus is on the checked one, or on the first when none is checked. On a phone this opens the keyboard.

  Behaviour change: an `AlertDialog` that holds no `AlertDialogCancel` opens with focus on its panel, where focus used to stay on the page behind it.

- fe52b16: `Dialog` and `AlertDialog` take `onCloseAutoFocus`, as `Drawer` and `FormDrawer` do, to send focus somewhere of your choice when they close.

  Behaviour change: `Dialog`, `AlertDialog`, `Drawer`, `FormDrawer`, `Sheet`, `WizardDialog`, `CommandPalette`, `Lightbox` and `ListingDetail` opened through `open` now return focus, when they close, to the element that had focus when they opened (for a menu item, the menu's button), where focus used to fall to the page. The drawers of `NavBar` do too. A tooltip on that element shows when focus returns. An `onCloseAutoFocus` that prevents the default still decides where focus goes, and focus is left alone when something else already has it. A `Dialog` or `Drawer` with `modal={false}` that is closed by a press outside it also leaves focus alone, so the page does not scroll back.

  When a button in a dialog or drawer closes it and opens another one, focus returns in the end to what opened the first.

- fe52b16: Behaviour change: at touch density the box of `Combobox` and the triggers of `DatePicker` and `DateRangePicker` are now at least 52px high, with 15px text, and the options of a `Combobox` are at least 44px high. At comfortable density they look as before.

  `Combobox`, `DatePicker`, `DateRangePicker` and `SearchInput` take `size`: `'sm'`, `'md'` or `'lg'`. It gives them the height, side padding, text size and corners of a `Select` or an `Input` of the same `size`, so that they line up in a row. Without it `SearchInput` is unchanged.

  `Combobox` takes `className`, which goes on its outermost element, beside `width`.

  Behaviour change: `SearchInput` no longer passes the native `size` attribute, a number of characters, to its input. Use `width` to set how wide it is.

- fe52b16: In a `RecordRow` with `wrap`, a `meta` text wider than the row wraps inside it, and a word too long for the row breaks, where the text would run out of the row.
- fe52b16: Behaviour change: a visually hidden label inside a scroll box no longer makes the page around the box scroll sideways. This covers the thumbnail strip of `Carousel`, the code area of `CodeBlock`, the panel of `MoreFilters`, a table in `Markdown`, and `Board`.

  These boxes are now positioned (`relative`). An absolutely positioned element of yours inside one, with no positioned parent of its own, is now placed from the box and scrolls with it.

  In a scroll box of your own, make a hidden label a `VisuallyHidden`, and give the box the class `relative`.

- fe52b16: Behaviour change: a `Select`'s arrow is now an icon from the icon set, larger than the text character it replaces, and `SelectTrigger` draws the same one. A value too long for a `Select` is cut with an ellipsis and no longer wraps onto a second line. A `Select` in a row that cannot wrap can now shrink where it used to overflow the row.
- fe52b16: An option in a `Select`'s `options` can be `disabled`, which shows it dimmed and stops it being chosen, and `options` takes `{ label, options }` groups, each shown under its heading. The group type is exported as `SelectOptionGroup`. `SelectSeparator`, a line between items in a composed list, is now exported.

  Behaviour change: an entry of the `SelectProps['options']` type can now be a group, which has no `value`. TypeScript code that reads `.value` from each entry of that type must first check that the entry is not a group, for example with `'options' in entry`.

  Behaviour change: `SelectLabel` now has default text and padding classes, where it had none. A `className` you pass is merged over them.

- fe52b16: Behaviour change: a `Select` list taller than the space available now stays inside the window and scrolls, with an arrow at an end that has more options. A list that fits looks as it did before.
- fe52b16: Behaviour change: at touch density, a tap up to 22px from the middle of a small button now reaches it, although the button is drawn at the same size as before. This covers the Close button of `Dialog`, `Drawer` and `ListingDetail`, the dismiss button of `Alert`, `Banner` and toasts, the button of `PasswordInput` that shows the value, the remove button of `FileChip`, the menu and collapse buttons of `AppShell`, and the phone menu button of `NavBar`. At comfortable density their size and look do not change. At every density, the buttons of `Alert`, `Banner`, `FileChip` and `PasswordInput` are positioned now: give your own sticky header a `z-index`, so that they scroll under it.

  At touch density, the area around one of these buttons can reach past the component it is in. If you put a `FileChip` or an `Alert` at the very edge of a box that scrolls, give the box some padding so that the area does not make it scroll; 16px is enough.

- fe52b16: The CSS variable `--strip-space` sets the space under the list of a horizontal `Tabs` and under a row of `SectionNav`. Set it once on `:root`, or on a wrapper, to space every strip alike. Without it the space is as before: 12px for underline `Tabs`, and none for pill `Tabs` and `SectionNav`. A `gap-*` class on a `Tabs`, or a `pb-*` class on a `SectionNav`, still wins.

  `PageContainer` takes `align`. `align="start"` puts a capped page at the start edge, so it lines up with a full-width one. The default, `"center"`, is unchanged.

  Behaviour change: a vertical `SectionNav` now fills the width of its parent, with its line at the end of that width, where it used to be as wide as its longest link. Give the parent a width if the line should stay beside the links. As an item of a flex row it stays as wide as its longest link.

- fe52b16: `DataTable` takes `onRowOpen`, for rows that open a drawer or a dialog. It is called with the row for a click anywhere in it, or for the button that the row's main cell becomes, which keyboard and screen reader users reach with Tab. `rowLinkColumn` chooses that cell, as it does for `rowHref`. A click on the selection cell or on a control in a cell does not open the row. An overlay opened this way returns focus to the row's button when it closes.

  Use `rowHref` when the record has an address. With both, `rowHref` wins and the table warns in development. A table without `onRowOpen` is unchanged.

- fe52b16: Behaviour change: every sortable `DataTable` header that is not sorted shows a quiet sort mark, which makes it a little wider. A sorted header shows its arrow in the same place, so sorting no longer moves the header's text or its neighbours. In a right-aligned column the mark goes before the text, so the header still ends where its numbers end. The mark is hidden from assistive technology.

  `DataTable` takes three new props:

  - `size="lg"` gives the table larger text and more padding. The default, `"md"`, is the look it has today. It does not change touch sizes, which come from `data-density`.
  - `flush` takes the outer padding off the first and last cell of each row, so the table's text lines up with a heading above it. It follows `hideBelow`: when the first or last column is hidden, the next one that shows is flush instead.
  - `sortSensitivity="base"` ignores case and accents when sorting text. The default, `"variant"`, keeps today's order.

- fe52b16: Behaviour change: at touch density, a `DataTable`'s sort buttons and checkboxes take a tap in 44px. The header row is at least 44px high, and so is each row of a `selectable` table, whose checkboxes are drawn at 22px. At the comfortable density they are drawn as before.

  Behaviour change: with `overflow="scroll"` and a `stickyHeader`, a focused row link scrolls to 52px below the top of the box, where it was 40px, so that the taller header does not cover it. This is so at both densities.

- fe52b16: `DataTable` takes `sortSelect`, which shows a sort control above the table while a sortable column is hidden by its `hideBelow`, so the table can still be sorted by it on a small screen. It uses the table's own sort state, controlled or not, and is not rendered when no sortable column has `hideBelow`.

  A column takes two new fields for that control and for a `DataTableSortSelect` you place yourself. `label` names a column whose `header` is not a string. `sortLabels`, such as `{ asc: 'Oldest first', desc: 'Newest first' }`, lists the column as two options, one per direction.

  Without the new prop and fields, a table and a `DataTableSortSelect` look and work as before.

- fe52b16: `DataTable` takes `overflow="scroll"`, which puts the table in a box that scrolls sideways, so a table wider than its place no longer widens the page. `scrollerClassName` gives the box classes, such as a `max-h-*` for a table with a `stickyHeader`. `ref` and `className` stay on the `<table>`; give it a `min-w-*` class so that its cells keep their width.

  While the box overflows and holds nothing that takes focus, Tab stops on it, so that the table can be scrolled by keyboard. It is then a `group` named by the table's `caption`, or "Table" without one.

  Without `overflow="scroll"` a table is unchanged.

- fe52b16: `Tabs` takes `overflow="scroll"`: a horizontal list with more tabs than fit scrolls sideways in its own box, and the active tab is brought into view when the list first renders, when another tab is selected, when tabs are added or removed and when the list's width changes. It works with both variants and beside `actions`. Inside a flex or grid parent, let the item that holds the `Tabs` shrink with `min-w-0`. Without the option nothing changes.

  Behaviour change: the folded strip of a vertical `Tabs` with `collapseBelow` brings its active tab into view at the same moments, where it used to stay at its start. A row of `SectionNav`, and a column folded to one, now also brings its current link into view when the row's width changes, for example when a phone is rotated.

  The folded strip of a vertical `Tabs`, and of a `SectionNav`, keeps its height in a box of limited height, where it could shrink until its tabs were gone.

- fe52b16: Behaviour change: Tailwind CSS 4.1 or later is now a declared peer dependency. The package's stylesheet has always imported it; a package manager now reports it when it is missing or too old.
- fe52b16: Tests of an app that uses these components no longer need their own stubs for jsdom. Add `@ship-it-ui/ui/test-setup` to `setupFiles` in vitest or jest. It adds `ResizeObserver`, `IntersectionObserver`, `matchMedia`, and the scroll and pointer capture methods of elements, each only where it is missing, and none in a test without a `window`. It also stops the false `blur` of the window that jsdom 30.1.0 sends, which closes menus and lists. List it after a setup file of your own that adds one of these only when it is missing. It has no dependencies, does not clean up after a test, and adds no matchers.
- fe52b16: A press anywhere in the box of `Input`, `SearchInput` or `PasswordInput` puts focus in the input, so under touch density the whole box is the tap target.

  Behaviour change: a press on the box's padding or icon now moves focus to the input, and a clickable card or row around a field no longer also acts on that press.

- fe52b16: Behaviour change: while a dialog, an alert dialog or a drawer is open, F8 now moves focus out of it to the toasts, so their buttons can be used from the keyboard. The dialog used to pull focus back at once.

  Behaviour change: Escape pressed in the toasts then moves focus back into the dialog and leaves it open, where it would otherwise close it.

- fe52b16: Behaviour change: a toast that was showing when a dialog or drawer opened now takes clicks, and a click on it leaves the dialog open. Its action and dismiss buttons did nothing until the dialog closed.

  `ToastProvider` takes `durations`, how long a toast of each variant stays when it gives no `duration` of its own, and `label`, `viewportLabel` and `dismissLabel`, which replace the text it gives to screen readers.

  Behaviour change: a toast with `duration: 0` now stays until it is dismissed. It used to close after 5 seconds.

- fe52b16: `Checkbox` and `Switch` bind to the `Field` around them. One without a name of its own takes the field's label, and pressing the label toggles it. One with its own words, from `label`, `aria-label` or `aria-labelledby`, keeps its own id, so a field can hold several; for a set, use `<Field group>`. `useFieldControl` takes the kind `'choice'` for a control of your own that works this way.

  Behaviour change: a `Checkbox` or `Switch` in a `Field` is now announced with the field's label, hint, error and required mark, and has a red border when the field has an error, also when it shares the field with another control. An `id` of its own that is not the field's keeps it out.

  Behaviour change: a `Checkbox` or `Switch` in a `Field` whose words are in a `<label>` wrapped around it takes the field's id, which an `Input` beside it had before. Give it the `label` prop or an `id` of its own.

  Behaviour change: `aria-invalid` on a `Checkbox` or `Switch` draws the red border, inside a `Field` or not.

- fe52b16: Behaviour change: `Switch`, `Checkbox` and `Radio` take a press just outside what is drawn. At every density, a press up to 12px from the middle of the control now toggles it; at touch density, up to 22px. What is drawn is the same size as before. A control at the very edge of a box that scrolls and has no padding can make that box scroll by 4px. Padding on the box prevents it, and so does `--density-comfortable-toggle-tap-area: 0px`. `Checkbox` and `Radio` are positioned now, as `Switch` was: give your own sticky header a `z-index`, so that they scroll under it.

  Behaviour change: at touch density a `Switch` with its label is 44px high, as `Checkbox` and `Radio` already are, so a tap just below one switch no longer toggles the next.

  The tokens package has five new density tokens: `tapMin`, `tapArea`, `toggleTapArea`, `pickerMinH` and `tableCheckSize`.

- fe52b16: `Tree` moves the focus with the arrow keys in a test DOM that lacks `CSS.escape`, such as jsdom 29 and the one jest brings, where it threw before.
- fe52b16: `useEscapeWithin(ref, handler, enabled)` is exported. It calls `handler` on an Escape pressed inside the element `ref` points to. Use it instead of `useEscape` inside a dialog, a drawer or a popover, for something that should close before the overlay does, such as a list or an inline editor: the first Escape closes that and the overlay stays open, and the next one closes the overlay. When such things lie inside each other, each Escape closes the innermost one. An Escape that only cancels text being composed with an input method is left alone.

  Pass as `enabled` whether the thing Escape closes is shown. The element is looked up when `enabled` turns true.

- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
  - @ship-it-ui/icons@0.0.17
  - @ship-it-ui/tokens@0.0.12

## 0.0.22

### Patch Changes

- a9b2787: Accent-coloured text is one step stronger in both themes. Text and glyphs
  that were set in the accent colour (the `link` Button, active navigation rows
  in Sidebar, NavBar, Tree, Combobox, CommandPalette and Select, the `accent`
  Badge, Alert, EmptyState and listing tones, the current Stepper step and
  Pagination page, eyebrows, check marks and sort arrows) now use
  `text-accent-text`. That moves their contrast from about 6.3:1 to 8.4:1 in
  light and from 11.9:1 to 15.2:1 in dark. A brand's accent is often too light
  to read as text, and `accent-text` is the token a theme sets for exactly that,
  so branded text stays readable. Accent fills, borders, rings and strokes are
  unchanged.
- a9b2787: A `Combobox` with `name` now submits only the chosen option's value under that name, and an empty
  string when nothing is chosen. Its typed text is no longer submitted, so a form that read the label
  under that name now gets the value.

  `EmptyState` takes `announceKey`: a new value announces the state again without remounting its
  actions.

  The focused item of `DropdownMenu`, `ContextMenu`, `Menubar`, `Select`, `Combobox` and
  `CommandPalette` now shows a ring in the focus-ring colour, besides its background.

- a9b2787: Filled actions and the "on" state of controls now read the `primary` and
  `on-primary` colour roles instead of the accent, so a brand can set its action
  colour apart from its accent. By default `primary` aliases the accent, so most
  surfaces look the same. Primary, destructive and success `Button`s and
  `IconButton`s, `SplitButton`, `FAB`, the checked `Checkbox`, `Switch` and
  `Radio`, the `Slider` range and thumb, the selected `SwatchGroup` swatch and
  `Carousel` thumbnail, the `TabBar` centre action, the selected `Calendar` day
  and the `DataTable` row checkboxes all move. Dots, underlines, progress bars
  and carets stay on the accent.

  Two changes you will see:

  - **Primary hover**: a primary `Button` or `IconButton` and the `TabBar` centre
    action now shift 10% toward their text colour on hover instead of
    brightening, so the hover stays visible on a near-black fill.
  - **Success button, light theme**: its text is black instead of white;
    destructive and success fills now use their own `err-fg` and `ok-fg` text
    colours.

- a9b2787: Adds `AppShell`, an application's frame, and its `AppShellLabels` type. Pass the navigation
  (`NavSection`s and `NavItem`s) as `nav` and the page as `children`. The shell renders a skip link to
  its `<main>`, a navigation rail from `md` up, and below `md` a bar with a menu button that opens the
  navigation in a drawer. `brand` shows at the top of the rail, in the bar and in the drawer, and
  `account` at the foot of the rail and in the drawer. `railTheme="dark"` draws the rail, the bar and
  the drawer dark.

  The rail collapses to icons with the button at its foot (`collapsible={false}` hides it), and its
  items then name themselves in a tooltip. `collapsed`, `defaultCollapsed` and `onCollapsedChange`
  let the app store the state where it likes; an app rendered on a server reads it on the server, for
  example from a cookie, and passes `collapsed`. `navOpen`, `defaultNavOpen` and `onNavOpenChange`
  control the drawer, which closes when a link in it is followed in the same tab, including a
  `MenuLinkItem` in an account menu opened from it, and returns focus to the menu button. `navLabel`
  names the navigation landmark (default "Primary"), `mainId` sets the id of `<main>` (default
  `main-content`), and `labels` replaces any of the shell's words. `useNavRail()` lets the brand and
  the account slot adapt to a collapsed rail.

- a9b2787: `Banner` and `Alert` take `onDismiss`. When it is set, a dismiss button with
  the close icon is rendered after `action` and calls it; `dismissLabel` names the
  button (default `'Dismiss'`). The component does not hide itself: remove it from
  the tree in `onDismiss`. To offer two actions, pass both to `action` together,
  in a fragment or a wrapping element.

  Change in behaviour: `live="off"` on an `Alert` now sets `aria-live="off"` and
  silences it, as it already did on a `Banner`. It used to leave `aria-live`
  unset, so the polite announcements of `role="status"` stayed on.

- a9b2787: New documentation for brand theming and routing: the `primary`, `onPrimary`,
  `info`, `infoFg` and `infoText` roles, the `radius`, `shadow` and heading-font
  config keys, `shipit build-tokens --check`, theme scopes and their portal
  limit, and `LinkProvider`. Every visible default change in this release, in
  one place:

  - Accent-coloured text is one step stronger in both themes.
  - A primary `Button` or `IconButton` shifts toward its text colour on hover
    instead of brightening.
  - In the light theme, the success button's text is black.
  - Small and large buttons and icon buttons are 1px rounder.
  - Dim text (`textDim`) is slightly lighter in the dark theme.
  - Touch-density variants render the text colour, font size and corner radius
    their source declares.
  - Pagination items, segmented-control items and the inline-edit field are 1px
    rounder.
  - GraphEditor's default "Add node" button gains a visible focus ring.
  - For consumers who regenerate their override file with `shipit build-tokens`:
    dark colours no longer apply to the light theme, the accent tints follow an
    overridden accent, and a shadow of `none` is written as `0 0 #0000`.

- a9b2787: A clickable `Card` (one with `onClick`, or `interactive`) is now operated
  through a real, empty `<button>` stretched over the card, with the focus ring
  other controls use. The mouse still lands on the card's content, so text stays
  selectable and a click anywhere on the card reaches `onClick` as before.

  Changes in behaviour:

  - A clickable card with `actions` stays a clickable card and stays reachable
    by keyboard. It used to drop its role and tab stop and log a warning; the
    warning is gone, and the actions are separately operable controls beside the
    card's button.
  - A screen reader announces the card by its title and description, not by all
    of its text. A caller's `aria-label` or `aria-labelledby` names the button
    instead, and moves off the root along with `aria-describedby`. A card with
    no title and no label is still named by its text, including the text of its
    `actions`, so give such a card a `title` or an `aria-label`.
  - A caller's other `aria-*` attributes (such as `aria-pressed` or
    `aria-expanded`) and `tabIndex` now go to the card's button, so a card
    given `aria-pressed` is announced as a toggle button. Five that describe the
    whole card stay on its root: `aria-hidden`, `aria-live`, `aria-atomic`,
    `aria-relevant` and `aria-busy`. A widget `role` (`button`, `checkbox`,
    `link`, `menuitem`, `menuitemcheckbox`, `menuitemradio`, `option`, `radio`,
    `switch`, `tab` or `treeitem`) goes to the button with its state, so
    `role="radio"` with `aria-checked` is still one radio; any other `role`
    stays on the root, as do `id`, `className`, `data-*` attributes and event
    handlers. A card that is not clickable keeps them all on its root, as before.
  - The focus ring is drawn on the card itself, around the whole card, so an
    `overflow-hidden` on the card no longer clips it. The card's own shadows
    still show beside it.
  - Keyboard focus lands on the inner button, so the card's root no longer takes
    `focus()` or matches `focus-visible:` classes. Put a focus style of your own
    in `has-[:focus-visible]:` or `focus-within:` classes, which restyle or
    replace the default focus ring, and focus the card's button to move focus to
    the card.
  - Inside a `<label>`, a click on the card's text reaches `onClick` once, with
    `defaultPrevented` true, and does not reach another control in the same
    label, so name that control with `htmlFor`.
  - A click on a control inside the card (an action, a link or input in the
    body, a slider, an item in a menu opened from the card) no longer also fires
    the card's `onClick`. A custom control that is not a native control or a
    standard ARIA widget can carry `data-interactive` to get the same treatment:
    a click on it does not activate the card, or follow the link of a table row
    around it. `Slider` carries it, so a click anywhere on a slider, its track
    included, stays with the slider.
  - A clickable card's root is `position: relative`, so an absolutely
    positioned child is positioned against the card.
  - `onActivate` is called for an activation that did not come from a pointer:
    the keyboard, assistive technology or a programmatic click. A mouse click
    calls `onClick`.

- a9b2787: `Card` and `CardLink` take `titleAs`, a heading level from `h1` to `h6`. With it, the card's title
  renders as that heading, looking the same, so a page built from cards has headings a screen-reader
  user can move between; a clickable card's button is still named by the title. Without it the title
  stays a plain `div`, as before, so existing pages keep their document outline.
- a9b2787: Three density sizes are corrected:

  - The touch `Chip` is 32px tall, as its documentation says. It rendered 40px.
    The `chipH` touch value (`--chip-h` under `data-density="touch"`) is now
    `32px`.
  - The medium `Switch` track is 20px tall at comfortable density, leaving the
    16px thumb a 1px margin on every side. It rendered 22px. The `switchTrackHMd`
    comfortable value (`--switch-track-h-md`) is now `20px`.
  - The touch medium `Switch` thumb travels 20px when checked, so it no longer
    overlaps the right edge of the track by 1px. The `switchTravelMd` touch value
    (`--switch-travel-md` under `data-density="touch"`) is now `20px`.

- a9b2787: A TypeScript project that `require`s one of these packages now gets the CommonJS type
  declarations. Each entry that has a `require` condition names its types inside `import` and
  `require`: the `.d.ts` file for `import`, the `.d.cts` file that the build already wrote for
  `require`. Before, both read the `.d.ts` file, which TypeScript on `node16` or `nodenext` takes
  as an ES module in these `"type": "module"` packages, so a CommonJS consumer got the wrong
  module kind (error TS1471 or TS1479). The files each condition loads at run time are unchanged.
- a9b2787: `cn()` now knows the design system's token-named utilities, so touch-density
  variants render what their source declares.

  Before, `cn()` read `text-m-body` and the other token font sizes as text
  colours and dropped any real text colour beside them, and it did not see
  `rounded-base`, `rounded-m-tab`, `h-touch` and the other token radii and
  spacing as conflicting with Tailwind's own, so the compiled CSS order decided
  which one applied. Now the later class wins, as it does for Tailwind's own
  utilities. With `density="touch"`:

  - **Button, medium size**: keeps its own text colour, which it lost before, and
    has 10px corners instead of 8px.
  - **Input, every size**: 12px corners instead of 8px.
  - **Chip**: its label is 12px (the mobile mono size) instead of inheriting the
    surrounding font size.
  - **SearchInput**: the typed text uses the text colour instead of inheriting it.

  In `@ship-it-ui/shipit`, which uses `cn()`:

  - **CopilotMessage** (chat layout): the user bubble's text is 15px instead of
    inheriting the surrounding font size.
  - **AskBar** (touch): the field's text uses the text colour instead of inheriting
    it, and the field keeps its 1.5 line height.

  A class you pass in `className` still overrides the component's own, and now
  does so for token-named sizes, radii and spacing too, and for the named z-index
  layers: `className="z-[2000]"` on a `Dialog` replaces its `z-modal`.

- a9b2787: Adds `CodeBlock`, a block of code, or of any text to be read exactly as written (a URL, a command,
  a log), with a copy button. Pass the text in `code`; it is what the block shows and always what the
  button copies. To show highlighted code, pass the markup from your own highlighter as `children`:
  the block does no highlighting and adds no dependency. A header above the code holds an optional
  `title`, such as a file name, a `language` label and the copy button, which `copyable={false}`
  removes; `copyLabel`, `copiedLabel` and `failedLabel` are passed to it. The code area is a
  focusable group, so it can be scrolled from the keyboard, named by the `title` or by `codeLabel`
  ("Code"). `wrap` wraps long lines instead of scrolling sideways, and `maxHeight` bounds the height
  of the code area. It forwards a ref to its root `div`. The code area is laid out left to right in a right-to-left page too, so its lines start at
  the left edge and keep their indentation, while the header follows the page's direction.
- a9b2787: Escape in an open `Combobox` list inside a Radix layer that closes on Escape
  (a `Dialog`, a `Drawer`, a `FormDrawer` or a `Popover`) now closes the list
  and leaves the layer open; a second Escape closes the layer. Before, the first
  Escape closed the whole overlay and the form in it. An Escape typed while an
  input method is composing text leaves the list open. Escape with the list
  closed behaves as before. Outside an overlay, Escape still closes an open
  list, with one difference: that Escape is now default-prevented, so a handler
  further out that skips handled keys (`event.defaultPrevented`) ignores it.
- a9b2787: `Combobox` takes `aria-describedby`, `aria-invalid` and `aria-labelledby` and
  puts them on its input, so it works inside `Field`: the label names it and the
  hint or error describes it. When `aria-labelledby` is given it also names the
  listbox, in place of the "Suggestions" fallback.

  `Combobox` also takes `loading` and `loadingText` (default `'Loading…'`) for
  options that arrive from a request. While `loading` is true the open list
  shows a row with the loading text in place of the "No matches" row, and
  options already given still show. A visually hidden status region, mounted for
  as long as the Combobox is, announces the loading text while the list is open
  ("Loading" when `loadingText` is not a string); options that load while the
  list is closed, such as when the page mounts, are not announced.

  Change in behaviour: keys reach the list only while it is open. On a closed
  list, Home and End move the caret in the input, and Enter is left to the
  browser (it no longer picks the hidden highlighted option, and it submits an
  enclosing form). ArrowDown opens the list with its first option highlighted
  (it used to open on the second) and ArrowUp opens it with its last option
  highlighted, as the WAI-ARIA combobox pattern has it, wherever the highlight
  was when the list closed.

- a9b2787: Adds `CopyButton`, a button that copies a piece of text to the clipboard and says so, with no toast
  provider. Pass the text in `value`, or a function that returns it when the button is pressed. Once
  the text is copied the glyph turns into a check for `resetAfter` milliseconds (2,000 by default), a
  screen reader hears `copiedLabel` ("Copied") through the button's own status region, and `onCopy`
  is called. When copying fails, because the page has no clipboard or the browser refuses, a screen
  reader hears `failedLabel` ("Copy failed") and `onError` is called. Without children it is an icon
  button named by `copyLabel` ("Copy"); with children it shows them beside the glyph. It takes
  `size` and `variant` (`ghost`, `secondary` or `outline`), forwards a ref to the button, and shows
  a focus outline in forced-colours mode.
- a9b2787: Adds `DataState`, which shows a region's error state, loading state, empty state
  or content, in that order of precedence, so a page no longer writes that chain of
  conditions around every fetch. It takes `error` (any value other than `null`,
  `undefined` and `false`), `loading` and `empty`, and shows `ErrorState`,
  `LoadingState` (label `loadingLabel`, default `'Reading your world.'`) or
  `EmptyState` (title `emptyLabel`, default `'Nothing to show'`) by default;
  `errorState`, `loadingState` and `emptyState` replace them, a slot given `null`
  shows nothing for that state, and a function `errorState` is called with the
  error. A `null` `loadingState` or `emptyState` is still announced, but a `null`
  `errorState` is not, since the default error state is what announces a failure,
  so use it only when the failure is reported some other way. `onRetry` and
  `retrying` reach the default error state's retry button. Children written as a
  function are called only when the content shows.

  It keeps one visually hidden status region mounted in every state, and announces
  `loadingLabel` while loading and `emptyLabel` while empty, also when a custom or
  `null` slot replaces the default. The region is in the page, empty, when the
  component mounts, so a screen reader reads its text as a change; it takes its
  text a tenth of a second later, and after that follows the state at once. It
  renders no element of its own, so it takes no ref and no `className`.
  After a retry succeeds from the focused error state, it moves focus into the
  content: to the element of the `focusAfterRetry` ref, or else to the content's
  first control that takes focus (of a radio group or a set of tabs, the checked
  radio or the selected tab). When no control takes focus, it announces
  `loadedLabel` (default "Loaded."). A retry that fails again is announced again
  when `error` takes a new value, so keep the same `error` value for as long as a
  failure stands: a caller that builds a new error object on every render has the
  error announced on every render, and a custom `errorState` remounted each time.
  The status text clears a moment after it is read.

- a9b2787: `DataTable` takes `loading` for rows that are still on their way. While it is
  true the table keeps its header and shows placeholder rows under it, in place of
  its rows and its empty state, even when `data` still holds rows; its select-all
  checkbox is disabled, unchecked and does nothing; and the table has
  `aria-busy="true"`. `loadingRows` sets how many placeholder rows show (default
  5), and `loadingLabel` (default `'Reading your world.'`) is read by assistive
  technology in the first placeholder row: in the selection cell when the table
  is selectable, otherwise in the first column that is not hidden below a
  breakpoint (the first column when every column is). The table does not
  announce loading itself; put it inside a `DataState` for that. A table without
  `loading` is unchanged.

  `EntityTable` passes every `DataTable` prop on, so it takes `loading`,
  `loadingRows` and `loadingLabel` too.

- a9b2787: `DataTable` columns take `hideBelow` (`'sm'`, `'md'`, `'lg'` or `'xl'`): the
  column's header cell and every body cell are hidden below that breakpoint, with
  CSS only, so a table with many columns can fit a small screen.

  A hidden header cannot be clicked to sort, so the new `DataTableSortSelect`
  sorts the table from outside it: a select of the sortable columns, with a
  "Default order" choice that clears the sort, and a button that flips the
  direction. Pass it the table's `columns`, and the same controlled `sort` and
  `onSortChange` as the table, and show it where the headers are hidden, for
  example with `className="md:hidden"`. Its `label` and `unsortedLabel` change
  the select's accessible name and the default-order label. Existing tables are
  unchanged.

- a9b2787: `DataTable` rows can lead to their records. Pass `rowHref`, which returns a
  row's address or `undefined`, and for each row with an address one cell's
  content becomes a real link, rendered with `Anchor` so an app's `LinkProvider`
  routes it, and a mouse click anywhere else in the row follows that link. A click
  on the selection cell, on a control in a cell, on something a cell renders in a
  portal, with a modifier key, or that ends a text selection does not. Keyboard
  users reach the link with Tab; the row keeps its native table semantics.

  `rowLinkColumn` names the column that holds the links, by `key`. By default it is
  the first column without `hideBelow`, or the first column when every column has
  one. The column must show text, which names the link, and must not render a link
  of its own; a row whose link cell is blank gets no link and is not clickable. In
  development the table warns when every column has `hideBelow`, when
  `rowLinkColumn` names no column or a column with `hideBelow`, when a row's link
  contains another link, and when one shows no text. A table without `rowHref` is
  unchanged.

- a9b2787: `DataTable` sorts in a new order. This is a change in behaviour for every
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

- a9b2787: Density is now a scope. `data-density="touch"` on any element sizes the
  controls inside it for touch; `data-density="auto"` follows the main pointer,
  giving touch sizes on a device whose main pointer is coarse.

  - The `density` prop now sets that scope on the component's element, so it also
    applies to the density-aware controls inside the component.
    `density="comfortable"` opts one component out of a touch scope around it.
  - Select triggers, `NumberInput`, `Radio` and `Pagination`'s page buttons now
    follow the scope.
  - The exported `buttonStyles`, `iconButtonStyles` and `cardStyles` still accept
    `density`, but no longer change their classes for it. A caller that uses them
    directly sets `data-density` on its element instead.
  - The keyboard hints in `SearchInput` and `AskBar` are hidden when the main
    pointer is coarse.
  - `PhoneInput` stays at comfortable size inside a touch scope.
  - `Topbar` no longer defaults `density` to `'comfortable'`: with no prop it
    follows the scope around it. Its touch layout, the 56px page header, still
    applies only with `density="touch"`.
  - A radius or type token overridden in CSS on a region reaches these controls
    only when that region also carries `data-density`.

- a9b2787: Dependency and security refresh: runtime bumps from the dependabot patches
  group (@radix-ui/\*, @xyflow/react 12.11.3, @iconify-json/\*), maplibre-gl
  5.24.1 (map), and tooling moves to vitest 5.1.2 / @vitest/coverage-v8 5.1.2,
  next 16.5 (docs site), vite 6.4.4 and typescript-eslint 8.75. Clears every
  open dependabot advisory. Peer ranges and public APIs are unchanged.

  The icon-set bumps change the drawing of 46 existing icons, most of them by
  small corrections from the upstream sets; compare any you rely on: `bolt`,
  `brainCircuit`, `calendar`, `calendarCheck`, `calendarClock`, `circleCheck`,
  `cloudDownload`, `cloudUpload`, `contactless`, `creditCard`, `dollarSign`,
  `driversLicense`, `ghost`, `help`, `idCard`, `key`, `link`, `live`,
  `navigation`, `route`, `send`, `ship`, `shoppingCart`, `smartphone`,
  `sunrise`, `sunset`, `suspension`, `verified`, `volumeX`, the twelve
  `rocket…` and `rocket2…` icons, and the `docker`, `netlify`, `python`,
  `shortcut` and `threads` logos.

- a9b2787: `DescriptionList` and `DescriptionItem` show label and value pairs, such as the facts about a
  record ("Status: Active", "Owner: Ada"), as a `<dl>` whose items are each a `<div>` holding a
  `<dt>` and a `<dd>`. `columns` (1 to 4) is the most columns the list may use: it follows its own
  width, not the window's, and drops to fewer columns when a column would be narrower than
  `minItemWidth`, so it keeps a usable width in a page, a card or a popover. `layout="inline"` puts
  each term beside its value instead of above it, `span="full"` makes an item take the whole row,
  and a value that is `null`, `undefined`, `false` or `''` shows `empty`, a dash by default.
- a9b2787: `Dialog` and `DialogContent` take two new props:

  - `closeButton` shows a close button, named "Close", in the top right corner
    of the dialog. In `Dialog`, a title gets room on its right so long text
    does not run under it. Defaults to `false`.
  - `dismissible={false}` stops Escape and a click or focus outside from
    closing the dialog, and hides the close button. Close it through `open` and
    `onOpenChange`, usually from a button in the footer. Defaults to `true`.

  An `onEscapeKeyDown`, `onPointerDownOutside` or `onInteractOutside` passed to
  `DialogContent` is still called, whether or not the dialog is dismissible.
  Existing dialogs behave as before.

- a9b2787: `Drawer` can now hold a form in a side panel. Five new props:

  - `description` is shown under the title and becomes the drawer's
    accessible description.
  - `footer` is a row pinned below the scrolling body, so its buttons stay in
    view while the body scrolls.
  - `actions` puts controls in the header, between the title and the close
    button (left and right drawers with a `title`).
  - `size` (`sm` 320px, `md` 420px, `lg` 560px, `xl` 720px; default `md`) sets
    the width of a left or right drawer. `width` still wins when given, and a
    drawer with neither is 420px wide, as before.
  - `dismissible={false}` removes the close button and stops Escape and a click
    or focus outside from closing the drawer; close it through `open` and
    `onOpenChange`, usually from a button in the footer. In development, a
    non-dismissible drawer with no footer and no actions logs a warning.

  Change in behaviour: a left or right drawer is never wider than the screen.
  A `width` or `size` wider than the viewport is capped at the viewport width.

- a9b2787: `Drawer` takes two new props:

  - `theme` (`'light'` or `'dark'`) sets the theme of the drawer's content, so a
    drawer opened from a region with its own theme, such as a dark navigation
    rail, matches it. Without it, the drawer takes the document's theme, as
    before. The overlay always takes the document's theme.
  - `onCloseAutoFocus` is called when the drawer has closed and focus is about
    to move. A drawer opened through `open` from a button of your own can call
    `event.preventDefault()` and focus that button, so focus returns to it after
    Escape instead of falling to the page body.

- a9b2787: `EmptyState` takes `live`, so a screen reader can announce it when it appears.
  `live="polite"` wraps the title and the description in a `role="status"`
  region; `live="assertive"` wraps them in a `role="alert"`, which interrupts what
  is being read, so keep it for a failure. The icon, the chips and the action stay
  outside the region, and the layout does not change. The default, `'off'`, renders
  exactly as before. A polite region that appears with its text already in it is
  not announced by every screen reader, so a component that must announce an
  empty result reliably keeps its own status region mounted.
- a9b2787: Adds `ErrorState`, what a region shows when its data could not be loaded. It is
  built on `EmptyState` in the error tone: a title (default `'We lost the
thread.'`), a `description` in the caller's words, and an optional `reference`,
  an error or request id a user can quote to support, shown under the description
  with a `referenceLabel` (default `'Reference'`). The title, the description and
  the reference are one `role="alert"` region by default, announced as soon as the
  state appears without moving focus; `live="polite"` makes it a `role="status"`
  and `live="off"` renders no region.

  `onRetry` adds a retry button (label `retryLabel`, default `'Retry'`) outside the
  region, and `action` one more control after it. While `retrying` the button
  shows a spinner and is `aria-disabled` and `aria-busy` rather than natively
  disabled, so it keeps the keyboard user's focus and ignores a click. `announceKey` announces the state again when it
  takes a new value, without remounting its actions.

- a9b2787: New field bundles, each a `Field` around one control written as one element:
  `TextField` (`Input`), `PasswordField` (`PasswordInput`), `TextareaField`
  (`Textarea`), `NumberField` (`NumberInput`), `SelectField` (`Select`),
  `ComboboxField` (`Combobox`) and `DateField` (`DatePicker`).
  `<TextField label="Email" hint="Work address" error={message} required type="email" />`
  renders the same as
  `<Field label="Email" hint="Work address" error={message} required><Input type="email" /></Field>`.

  Each takes the field's `label`, `hint`, `error` (the message, which marks the
  control invalid), `required` and `className` (for the field's wrapper), and
  every other prop of its control, which it passes to the control. An `id` goes
  to the control and to the field as its `controlId`, so the control keeps it
  and stays bound to the field. `required` marks the label with an asterisk and
  announces the control as required, except `DateField`'s button, which cannot
  carry that attribute; it never sets the control's own `required`, so the
  browser's own validation does not block the form. Each bundle forwards its ref
  to its control's element (the input, the textarea, or the date picker's
  button), except `SelectField`: `Select` takes no ref.

- a9b2787: A control can now be a plain child of `Field`, as well as a render prop. The
  field publishes its control id, label, hint and error ids, and its invalid and
  required state on a context, and a control that binds picks them up by itself:
  its id, `aria-describedby`, `aria-invalid` and `aria-required`, and, for a
  trigger or a group, `aria-labelledby` pointing at the label. The control's own
  props always win. A render prop works as before and still receives `id`,
  `aria-describedby` and `aria-invalid`; under a render prop only the control
  those props were spread onto binds.

  - `useFieldControl(props, kind)` lets a custom control bind: pass the control's
    own `id` and ARIA props, and spread the returned `controlProps` onto the
    element. `kind` is `'input'` (named by the field's `<label for>`, the
    default), `'button'` or `'group'` (named through `aria-labelledby`). Outside
    a `Field`, or with an `id` of its own that is not the field's, the control is
    left alone.
  - `controlId` sets the id the control takes, for a caller who needs a
    particular one. An `id` on `Field` still goes to its wrapper `div`.
  - `group` is for a control that is itself a group, such as a radio group: the
    label is rendered as a `<span>`, which the control names itself by.
  - In development, a field logs a warning when two controls bind to it, when it
    has a label and holds a form control but none is bound (a plain child such as
    a native `<input>` does not bind; a placeholder shown before the control
    mounts is not warned about), and when a group control is bound to a field
    without `group` or an input control to a field with it. A `'button'` control
    is named by the label in either kind of field, so it does not warn.

  Change in behaviour: a `Field` given both a `hint` and an `error` now shows
  both, the hint first, and the control is described by both. The error used to
  replace the hint.

- a9b2787: New `useFieldLabelId()` hook. It returns the id of the label of the `Field` around the caller, or
  `undefined` when there is no field or the field has no label. A part of a composite control that is
  named after the field without being its control, such as a tab list beside an editor, can now point
  its `aria-labelledby` at the field's label, with the id of its own words after it. The hook
  registers nothing with the field, so the field does not warn that two controls claim it, as it
  would if the part called `useFieldControl`; the control itself still binds with `useFieldControl`.
- a9b2787: `FileChip` takes `onRename` and `error`.

  - `onRename` makes the name editable in place with `InlineEdit`: double-click
    it, or focus it and press Enter. It is called with a changed, non-empty name
    when the edit is committed; Escape, an unchanged name or an empty one does
    not call it. The chip does not keep the new name: pass it back as `name`.
    The editable name still cuts off with an ellipsis, and its accessible name
    is "Rename" followed by the file name.
  - `error` holds the reason an upload failed. It is shown under the size line
    in a `role="status"` element that is always mounted, so screen readers
    announce a message that arrives later, and it applies the failed styling
    whether or not `failed` is set. `failed` alone behaves as before.

  Change in behaviour: the upload bar is now announced as a progress bar. Its
  track has `role="progressbar"`, a value from 0 to 100 (the rounded progress),
  and the name "Uploading" followed by the file name, or "Upload failed:"
  followed by the file name once `failed` or `error` is set. Every chip also
  renders an empty status element under the size line; it takes no space until
  it holds an error.

- a9b2787: Adds `FilterBar`, the row of filters above a list or a table. It lays out the
  controls you pass as children in a row that wraps on a narrow screen and caps
  each control at its own width, puts `actions` (a view switch, a columns menu) at
  the far end, and is a `search` landmark named by `label` (default `'Filters'`).
  The page keeps the filter values; the bar holds none.

  `onReset` adds a Reset button (label `resetLabel`, default `'Reset'`) that stays
  in the page while `onReset` is given. With `activeCount={0}` it is
  `aria-disabled` and ignores a click but keeps its focus, so pressing it, which
  brings the count to zero, does not drop the keyboard user's focus. `resetRef`
  is a ref to the Reset button, for a page that moves focus to it, for example
  after the last active-filter tag is removed.

  `status` shows a short line under the row, such as "24 results", that is also a
  polite status region: a screen reader reads it when it changes. Pass it from the
  first render, an empty string before there is a count, and debounce the search
  so the count is not read on every keystroke.

- a9b2787: Text-entry controls (Input, SearchInput, Textarea, OTP, NumberInput,
  InlineEdit, Select, PhoneInput, DatePicker, DateRangePicker and Combobox) now
  show focus with the `focus-ring` border colour instead of the accent, so a
  brand that overrides `focusRing` reaches their focus border. `focusRing`
  aliases the accent by default, so nothing changes unless you override it.

  GraphEditor's default "Add node" button now shows a visible `focus-ring` ring on
  keyboard focus; before, its only focus indicator was the faint accent halo.

- a9b2787: Keyboard focus now stays visible in forced colours, such as a high-contrast theme: the base
  stylesheet gives every control that takes keyboard focus, an app's own included, a focus outline
  there, and a control opts out with `forced-colors:!outline-none`. Framed fields show that outline on
  their frame, focus rings that a container used to clip now show in full, and graph-editor nodes and
  the map canvas show keyboard focus. `cn()` now keeps `outline-hidden` when an outline colour follows
  it.
- a9b2787: `Drawer` takes a `form` prop: given the attributes of a `<form>`, it wraps
  the body and the footer (not the header) in one form, so a submit button in
  the footer submits the fields in the body and Enter in a field submits too.
  The body still scrolls and the footer stays pinned. Without `form`, a drawer
  renders exactly as before. A `Drawer`'s form keeps its submit inside the
  drawer: no bubble-phase `submit` handler outside the drawer receives the
  event, whether it is on a form the drawer is rendered inside or not (an
  ancestor's `onSubmit`, a listener on `document` or `window`); a handler that
  must see it listens in the capture phase. The form's `onSubmit` is called for
  a submit of that form only: the submit of another form inside the drawer,
  such as one in a `Dialog` opened from its body, does not call it, and stops
  at the drawer in the same way.

  New `FormDrawer`: a `Drawer` that holds a form, with Cancel and a submit
  button (`cancelLabel`, default `'Cancel'`; `submitLabel`, default `'Save'`) and
  an optional `footerStart` slot. The submit button and Enter in a field call
  `onSubmit`; the drawer always prevents the native submit and keeps the event
  inside the drawer as above, so it takes no form `action`.
  While `submitting`, the submit button shows a spinner and the drawer cannot be
  submitted again or closed: no close button, Escape and a click outside do
  nothing, and Cancel is disabled. The submit button keeps focus meanwhile: it is
  busy and `aria-disabled`, not natively disabled, and a screen reader hears
  `submittingLabel` (default "Saving your changes."). `submitDisabled` disables the submit button.
  It works controlled (`open`, `onOpenChange`) or uncontrolled (`defaultOpen`).
  It passes `theme` and `onCloseAutoFocus` to the `Drawer`: the drawer has no
  trigger of its own, so return focus to the button that opened it from
  `onCloseAutoFocus`.

- a9b2787: `RadioGroup` and `SegmentedControl` take the label, hint and error of a `Field`
  given `group`. Put the group inside the field as a plain child:

  ```tsx
  <Field group label="Plan" hint="You can change it later" error={error} required>
    <RadioGroup value={plan} onValueChange={setPlan}>
      <Radio value="monthly" label="Monthly" />
      <Radio value="yearly" label="Yearly" />
    </RadioGroup>
  </Field>
  ```

  The group is named by the field's label, described by its hint and error,
  marked `aria-invalid` when the field has an error and `aria-required` when the
  field is required. The group's own `aria-label`, `aria-labelledby`,
  `aria-invalid` and `aria-required` win over the field's, its own
  `aria-describedby` is kept ahead of the field's hint and error, and its own
  `required` still marks it `aria-required` in a field that is not required. The
  group takes no id from the field. In development, a group inside a `Field`
  without `group` logs a warning.

  Change in behaviour: a `RadioGroup` or `SegmentedControl` handed a field's
  props (the render prop's `id`, `aria-describedby` and `aria-invalid`) is now
  also named by the field's label, through `aria-labelledby`, unless it has an
  `aria-label` or `aria-labelledby` of its own.

- a9b2787: Titles now use the heading font. `Heading` (behind `titleAs`), Dialog, AlertDialog, Drawer, Sheet, WizardDialog, ListingDetail and Card titles carry `font-heading`. By default the heading font is the sans family, so a title that was in the sans family looks the same. A title that took another font from the text around it, such as one inside a `font-mono` region or in an app that sets its font in its own CSS, now takes the sans family: set `typography.fontFamily.heading` in the config, or pass a font class to the title. When a brand sets `typography.fontFamily.heading`, these titles follow it.
- a9b2787: `IconGlyph` and `DynamicIconGlyph` no longer set an inline `color`, so a
  colour class on the icon itself (`<IconGlyph className="text-rating" />`)
  takes effect.

  Change in behaviour: an icon given a colour class now shows that colour, where
  before it kept the colour of the surrounding text. An icon with no colour class
  looks the same, since it still inherits the text colour, and a `style={{ color }}`
  passed to the icon still applies.

  These icons now show the colour their class names:

  - `@ship-it-ui/ui`
    - The stars of a read-only `Rating`: empty stars are the dim rating colour,
      where before they were the text colour, with or without a custom `color`.
      Filled stars are the rating colour, where before they were the text
      colour; with a custom `color` they show that colour, as before.
    - The rating star in `ListingCard` and in `ListingDetail`.
    - The chevron and the leading icon of an `AccordionTrigger`: both dim, and
      they no longer follow the trigger's hover colour.
    - The calendar icon in the `DateRangePicker` trigger: dim with no range
      chosen, accent once one is.
  - `@ship-it-ui/shipit`
    - The chevron in `EntityList`.
    - The entity type glyph in the `entityColumn()` column of `EntityTable` and
      in `EntityListRow`, which now shows the entity type's colour.

- a9b2787: An `info` tone on Toast, Badge, Banner and Alert, drawn from the `info` colour
  roles. By default those roles alias the accent colours, so nothing looks
  different until a theme sets them.

  - **Toast**: the existing `variant: 'info'` now uses `text-info` for its glyph
    and `border-l-info` for its left rule, instead of the accent colour.
  - **Badge**: new `variant="info"`; its label reads `text-info-text` and its dot
    `bg-info`.
  - **Banner**: new `tone="info"`, with a tinted `info` background,
    `text-info-text` and an `ℹ` glyph.
  - **Alert**: new `tone="info"`, with an `info` left rule and a `text-info` `ℹ`
    glyph.

  Default tones are unchanged, and the `accent` tones remain.
  In TypeScript, `AlertTone`, `BannerTone` and the Badge `variant` type gain
  `'info'`, so a `Record` keyed by one of them needs the new key.

- a9b2787: Escape while editing an `InlineEdit` inside a Radix layer that closes on Escape
  (a `Dialog`, a `Drawer`, a `FormDrawer` or a `Popover`) now cancels the edit
  and leaves the layer open; a second Escape closes the layer. Before, the first
  Escape closed the whole overlay. The same holds for a `FileChip` whose name is
  being edited (`onRename`). An Escape typed while an input method is composing
  text no longer cancels the edit. Outside an overlay, Escape still cancels the
  edit and is default-prevented, with one difference: the key is now marked
  handled in the capture phase on `window`, so a capture-phase `keydown` handler
  on `document` or on an element around the editor, which used to see that
  Escape before it was handled, now sees it default-prevented.
- a9b2787: New `LinkProvider`, `useLinkComponent` and `Anchor` let an app with a
  client-side router navigate without a full page reload. Wrap the app in
  `<LinkProvider component={YourLink}>`, where `YourLink` forwards its ref to the
  `<a>` it renders and spreads the props it does not use. `Anchor` then renders
  your link component for internal links opened in the same tab, and a plain
  `<a>` for external URLs, `mailto:` and `tel:` links, hash links, `//host` links,
  `target="_blank"`, `download`, or when no provider is present. Values a browser
  would read as external (such as `/\host`) are never routed. `isInternalHref` is
  exported for the same check, and `normaliseHref` for the step it starts with:
  the address as a browser's URL parser reads it (tabs and newlines removed,
  leading and trailing control characters and spaces trimmed, backslashes read
  as forward slashes). No existing component changes yet.
- a9b2787: Adds `LoadingState`, what a region shows while its data is on the way: a spinner
  and a label (default `'Reading your world.'`) announced as one `role="status"`
  region. `layout="block"` (the default) centres them in the area it is given;
  `layout="inline"` puts them in a row beside text or in a table cell. `size` sets
  the spinner and the label together, `hideLabel` keeps the label for assistive
  technology only, and `delayed` keeps the state invisible for its first 400ms so a
  fetch that returns at once does not flash a spinner. A component that keeps its
  own status region mounted passes `announce={false}` so the loading state is not a
  second region.

  `Spinner` takes `decorative`. When it is true the spinner has no role and no
  label and is hidden from assistive technology, for a spinner inside something
  that already says it is loading. A spinner without it is unchanged.

- a9b2787: A menu item is now named by its label alone, so a screen reader announces
  "Copy" rather than "Copy ⌘C", and a typed letter reaches the item by the first
  letter of its label even when it has a character icon. A label that is text,
  or text with values in it (`Copy {name}`), is given to Radix as the item's
  type-ahead text; an item's own `textValue` still wins.

  Changes in behaviour:

  - In `MenuItem`, `ContextMenuItem` and `MenubarItem`, an item's icon and
    shortcut hint are no longer part of its accessible name or its type-ahead
    text. An item named "Copy ⌘C" is now named "Copy", with "⌘C" as its
    description; an `aria-describedby` the caller passes is kept, before the
    shortcut.
  - A checked `MenuCheckboxItem` draws its tick as an icon instead of the
    character "✓", and is named by its label alone.

- a9b2787: Adds `MenuLinkItem`, a menu item that is a link, for menus that hold pages as well as actions, such
  as "Profile" and "Settings" in an account menu. It takes an `href` and renders through the app's
  `LinkProvider`, so the app's router follows it; Enter or a click follows it and closes the menu. It
  shows an `icon` and a `trailing` hint as `MenuItem` does, and is named by its label alone. A
  `disabled` one keeps its `href`, is marked `aria-disabled` and cancels its own click, so the app's
  link component must not navigate when a click's default is prevented. An enabled one leaves a click
  with a modifier key held to the browser, so that a click with Control held, for example, opens the
  page in a new tab.
- a9b2787: Adds `MoreFilters`, for the filters a page uses less often, behind one button in
  a `FilterBar`. The button shows `label` (default `'More filters'`) and, when
  `count` is above zero, the number in a badge that a screen reader skips; the
  button's name ends with the count in words instead, "More filters, 2 active",
  and `countLabel` changes those words. The button opens a popover, a dialog named
  by `label`, that fits the space on screen and scrolls inside itself. `open`,
  `defaultOpen` and `onOpenChange` control it, and `align` lines it up with the
  button.

  The popover's content is removed while it is closed, so keep the value of each
  filter inside it in the page. Put a `Combobox` in the bar itself, since its list
  would be cut off inside the popover; a `Select` or a `DatePicker` works there.

- a9b2787: A disabled `NavItem` link stays put whether it is clicked or opened with Enter,
  and a focused `NavItem` shows focus in forced-colours mode.

  Changes in behaviour:

  - A `NavItem` with `href` and `disabled` no longer navigates or calls its
    `onClick`, from a click or from Enter. It keeps its `href` and
    `aria-disabled="true"` and cancels its own click. Before, only the mouse was
    stopped, and Enter followed the link and called `onClick`.
  - A focused `NavItem`, including the items of `NavBar`'s vertical rail and
    drawer, shows an outline in forced-colours mode (such as Windows High
    Contrast), drawn inside the item in a system colour. Before, its focus ring
    disappeared there.

- a9b2787: `NavItem` can say what its count means, and `NavItem` and `NavSection` draw
  themselves for a navigation rail collapsed to icons inside an application
  shell.

  - `NavItem` takes `badgeLabel`, the words a screen reader hears for the badge,
    such as "3 unread". The visible badge is then hidden from assistive
    technology and the item is named "Inbox, 3 unread". Without it, the badge is
    read as it is shown, as before.
  - Inside an application shell whose rail is collapsed, a `NavItem` shows only
    its icon, or the first letter of a text label when it has none, keeps its
    label as its name, shows the label and its count in a tooltip on hover or
    focus, such as "Inbox, 3 unread", and draws its badge as a dot (none for `0`)
    while a screen reader still hears the count.
    A `NavSection` there draws a thin divider in place of its eyebrow, keeps its
    label for screen readers, renders no icon, `action` or toggle, drops its
    indent, and always shows its items, leaving its open state as it was for when
    the rail expands. In the phone drawer nothing collapses.
  - `useNavRail()` returns `{ collapsed, inDrawer }`, so the brand, the account
    slot or an application's own rail rows can adapt to a collapsed rail, for
    example by showing a logo mark instead of the full logo. Outside an
    application shell both are `false`.

  Outside an application shell, `NavItem` renders as before, and so does `NavSection`, apart from the
  place of a collapsible section's `action`, which has a changeset of its own.

- a9b2787: A collapsible `NavSection` can carry an `action`, such as a "+" button, that
  works on its own: the action is no longer a button inside the section's toggle
  button, which is invalid HTML.

  Changes in behaviour:

  - In a collapsible `NavSection`, `action` is rendered beside the toggle button,
    not inside it. React no longer warns about a `<button>` inside a `<button>`,
    a server-rendered page no longer fails to hydrate because of it, and the
    toggle is named by the section's label alone, without the action's text.
  - A click on the action, or Enter on it, no longer opens or closes the section;
    only the action's own handler runs.
  - The chevron now comes before the action: the eyebrow reads icon, label,
    chevron, action.

- a9b2787: `PageContainer` and `PageHeader` are the two pieces an application page starts
  with. `PageContainer` centres a page's content in a column capped at 720px
  (`width="narrow"`), 1080px (the default), 1440px (`wide`) or not at all
  (`full`), padded from the screen's edges unless `padded={false}`; it renders no
  landmark, so it goes inside the application's own `<main>`. `PageHeader` renders
  the page's title as an `h1` (or the level given with `titleAs`) at one of three
  sizes, with an optional back link, breadcrumbs, eyebrow, description, meta row,
  actions and content below such as tabs. The actions sit beside the title when
  there is room and wrap under it when there is not. Its root is a `div`, so it
  adds no second `banner` landmark to a page that has a top bar.
- a9b2787: New `PasswordInput`: an `Input` for passwords with a button at its end that
  shows and hides the value. The value starts hidden. The button is a toggle
  named by `toggleLabel` (default `'Show password'`), a name that does not
  change; its `aria-pressed` says whether the value is shown. Showing or hiding
  keeps the value, and a pointer press on the button leaves focus in the input.
  The button does not submit a form around it, and `disabled` disables it with
  the input. It takes every prop `Input` takes except `type` and `trailing`,
  forwards its ref to the `<input>`, and binds to a `Field` as a plain child:
  `<Field label="Password" error="Too short"><PasswordInput /></Field>`.
- a9b2787: `DatePicker`, `DateRangePicker` and `PhoneInput` can now be plain children of
  `Field`, as well as a render prop. Each picks up the field's id, its hint and
  error as its description, and its invalid state; a date picker takes no
  `aria-required`, which a button does not allow. `PhoneInput` binds its
  national-number input; the country select is left as it was.

  `DatePicker` and `DateRangePicker` take `aria-describedby` and `aria-invalid`.

  Changes in behaviour:

  - Inside a `Field` with a `label`, each is named by the label where it used its
    built-in name (the placeholder for the date pickers, "Phone number" for
    `PhoneInput`). A date picker is announced as the label and then the date,
    range or placeholder it shows. Outside a `Field`, in a `Field` without a
    label, or given an `aria-label` of its own, the name is as before.
  - Each shows the error colour when it is `aria-invalid`, whether from a
    field's error or its own prop: the date pickers on the trigger's border and
    focus ring, `PhoneInput` on the border around the country select and the
    input.
  - The calendar popover of a date picker, which is a dialog, is now named: by
    the field's label, or else by the trigger's own name.

- a9b2787: Components that set their corner radius with a literal now use the radius
  tokens, so a radius override reaches them: Button, IconButton, Pagination,
  SegmentedControl, InlineEdit, ReviewCard, TabBar, GraphNode and the graph
  editor's node shell.

  Visible changes at the default tokens: small and large buttons and icon
  buttons, pagination items and segmented-control items are 1px rounder; the
  inline-edit field is 1px rounder. Everything else keeps its radius.

- a9b2787: A `Select` or a `ContextMenu` inside an open `Dialog` or `Drawer` now works.
  Before, clicking the `Select`'s trigger or right-clicking the context menu's
  target there started an endless loop of focus moves that overflowed the
  stack. `Select` and `ContextMenu` now use the Radix release
  (`@radix-ui/react-select` and `@radix-ui/react-context-menu` 2.4.4) that
  shares its focus and layer handling with `Dialog`, `Drawer` and `Popover`, so
  the open list or menu takes focus and Escape first, and a second Escape closes
  the overlay.

  The ranges of the Radix overlay packages (`react-dialog`,
  `react-alert-dialog`, `react-popover`, `react-hover-card`, `react-tooltip`,
  `react-toast`, `react-dropdown-menu`, `react-menubar` and
  `react-navigation-menu`) now start at the versions this release was tested
  with. An application that also installs Radix packages of its own should end
  up with a single version of `@radix-ui/react-focus-scope` and of
  `@radix-ui/react-dismissable-layer`; `npm ls @radix-ui/react-focus-scope
@radix-ui/react-dismissable-layer` shows them. If it has more than one, a
  `Select` inside a `Dialog` can loop again; the package manager's `overrides`
  for those two packages fixes it.

  Changes in behaviour:

  - A form reset now puts a `Select` back to the value it mounted with, and
    calls `onValueChange` with that value (`''` when nothing was chosen; a
    `Select` with an option whose value is `''` then shows that option).
  - Radix's hidden native select no longer fires a bubbling `change` event when
    the caller changes the value, only when the user chooses.

- a9b2787: Adds `RecordCard`, which shows one record, such as a service, an order or a person, as a card: a
  `title` with an optional `subtitle`, a leading `media`, a `status` and `actions` in the header row,
  then a `description`, a body and a `footer`. The title is a level-3 heading by default (`titleAs`
  gives another level) and is the record's one control: a link with `href`, rendered through the
  app's `LinkProvider`, or a button with `onClick`, never both. A click anywhere else on the card is
  passed to the title, except a click on an action or another control, on a record with a link or a
  button of its own nested in the body, a modified click and one that ends a text selection. A card
  with a link or a button carries `data-interactive`, so a clickable `Card`, a linked `DataTable` row
  or another record around it leaves a click on the card to the card. `href` or `onClick` may be
  `undefined`, which leaves a plain card. `current` marks the record the user is looking at, with
  `aria-current` on the title, or on the card when it has no control, and an accent border.

  `titleLines` (`1` by default, `2`, `3` or `'all'`) sets how many lines the title may take before it
  is cut off with an ellipsis.

- a9b2787: Adds `RecordRow`, which shows one record, such as a service, an invoice or a person, as a row in a
  list: a leading `media`, a `title` with an optional `subtitle`, a `status`, trailing `meta` (a date
  or an amount) and `actions`. The title is the record's one control: a link with `href`, rendered
  through the app's `LinkProvider`, or a button with `onClick`, never both; either may be `undefined`,
  which leaves a plain row. A click anywhere else on the row is passed to the title, except a click on
  an action or another control, a modified click and one that ends a text selection. A row with a link
  or a button handles its own click inside a `RecordCard`, a clickable `Card` or a linked `DataTable`
  row. The title is a heading only when `titleAs` gives it a level.
  `current` marks the record the user is looking at, with `aria-current` on the title, or on the row
  when it has no control, the selected-row background and an accent bar at the row's start.

  `titleLines` (`1` by default, `2`, `3` or `'all'`) sets how many lines the title may take before it
  is cut off with an ellipsis.

- a9b2787: Add role tokens a branded consumer can override without moving the accent.

  **New colour roles**, in both themes: `primary` (the fill of filled actions and
  of a control's "on" state), `onPrimary` (text on it), and `info` with `infoFg`
  and `infoText` (an informational status colour beside `ok`, `warn` and `err`).
  They generate `bg-primary`, `text-on-primary`, `border-primary`, `ring-primary`,
  `bg-info`, `text-info`, `text-info-fg` and `text-info-text`. By default each
  aliases the accent family (`accent`, `onAccent`, `accentText`), so nothing
  changes until you override one.

  **New font family** `heading` (`--font-family-heading`, `font-heading`) for
  titles. It defaults to the sans family.

  **Contrast fixes** for three default pairs that missed 4.5:1:

  - Dark theme `textDim` is slightly lighter (`#80808a`, was `#7c7c86`): 4.62:1 on
    `panel-2`, up from 4.37:1. Dim text looks a touch brighter.
  - Light theme `okFg` is pure black (`#000000`): 4.75:1 on `ok`, up from 4.47:1.
  - Light theme `warnFg` is white (`#ffffff`): 4.96:1 on `warn`, up from 3.99:1.
    Text on a solid warning fill in the light theme turns from near-black to white.

- a9b2787: Adds `SectionNav`, a row or a column of links to the sections of an area such as settings, drawn
  exactly like underline `Tabs`. Use it when each section is its own page with its own address; use
  `Tabs` when the panels are on the same page. Pass the sections as `items` (`id`, `label`, `href`,
  and an optional `badge` or `disabled`), a `label` that names the navigation landmark, and the `id` of
  the current section as `value`, which the page decides from its own route. The current link is
  marked with `aria-current="page"`, or `aria-current="true"` with `ariaCurrent="true"` for a row whose
  links lead to groups of pages. The links render through the app's `LinkProvider`. A `disabled` link
  keeps its `href`, is marked `aria-disabled` and cancels its own click, so the app's link component
  must not navigate when a click's default is prevented. `orientation="vertical"` draws a column, and
  `collapseBelow` folds it to a row below a breakpoint. A row that does not fit scrolls sideways and
  brings the current link into view.
- a9b2787: `Select` and `Combobox` now bind to a `Field` as plain children, with no render
  prop: `<Field label="Status" error="Choose one"><Select options={…} /></Field>`.
  Each takes the field's id, so its label names it, is described by its hint and
  error, and is marked invalid and required from the field. The control's own
  props still win. For `Select` it is the trigger that binds, so a hand-composed
  `SelectRoot` with a `SelectTrigger` inside a `Field` binds too. A
  `PhoneInput`'s country select stays out of the field around it, which binds
  the number input.

  Changes in behaviour:

  - `Select` (and `SelectTrigger`) and `Combobox` show the error colour whenever
    they are `aria-invalid`: inside a `Field` with an error, or when the caller
    sets `aria-invalid`. Before, neither had an error colour. An invalid select
    keeps the error colour while it is open.
  - In a `Field` with `required`, the control is announced as required
    (`aria-required`). A `Select` given `required` of its own is still announced
    as required inside a `Field` that is not.

- a9b2787: `Select` accepts an option whose value is the empty string, such as an "All"
  choice that clears a filter. It used to throw. The option is a normal choice:
  its label shows in the trigger when `value` or `defaultValue` is `''`,
  `onValueChange` receives `''` when it is chosen, and a form submits `''` under
  the Select's `name` (and nothing while the Select is `disabled`). A named
  Select with such an option submits through a hidden input beside it instead of
  Radix's native select. `required` blocks the form until something is chosen,
  and choosing the empty-valued option counts, with one exception: after a form
  reset, such a Select that mounted with nothing chosen shows its empty-valued
  option, and that counts as a choice, so the form passes. A Select without an
  empty-valued option is driven exactly as before. A low-level `SelectItem` with
  `value=""` shows the placeholder when chosen, because an empty value at the
  Radix root means nothing is chosen: use `Select` for such an option.

  `Select` also takes `id`, `aria-describedby` and `aria-invalid` and puts them
  on its trigger, so it works inside `Field`: the label names it and the hint or
  error describes it.

- a9b2787: Adds `SkipLink`, a link that lets a keyboard user jump past the navigation to
  the page's main content. Put it first in the page. It is hidden until it has
  focus, and then shows fixed at the top start of the window, above a sticky
  header. A click or Enter moves focus to the element whose id is in `href`
  (`#main-content` by default) without changing the address, so the browser's
  history and a router that reads the hash are left alone. A target with no
  `tabIndex` gets `tabindex="-1"` until it loses focus. `children` replaces the
  "Skip to content" label. A click with a modifier key held is left to the
  browser.
- a9b2787: The status glyphs in `Toast`, `Alert` and `Banner` are now drawn icons instead
  of text characters: `info` for info (and Alert's `accent` tone), a check in a
  circle for `ok`, a warning triangle for `warn`, a cross in a circle for `err`,
  and a bell for Toast's `default` variant. Each icon takes its tone's colour
  from the element around it. Banner's `accent` tone keeps its `✦` brand mark, and
  a caller's `icon` still replaces the glyph in Alert and Banner. The close
  buttons in `Toast` and `Drawer` now show the close icon instead of `×`; their
  accessible names are unchanged. A toast's status glyph is now hidden from
  screen readers, so it is no longer read out before the toast's title.
- a9b2787: Adds `StatusRegion`, a visually hidden `role="status"` element that tells a screen reader about a
  change without moving focus. Pass the words in `message`; an empty string announces nothing. The
  region is empty when it mounts, in the server's HTML too, takes its message 100ms later, and then
  shows each new message in the render that changes it, because a status region filled in the same
  moment it is added to the page is often not announced. Keep it in the page and change `message`,
  rather than mounting it when there is something to say. The same text twice in a row is announced
  once; set an empty message between the two to say it again. It forwards a ref to its `span` and
  passes other attributes, such as `className`, through. `clearAfter`, in milliseconds, removes a message that long
  after it appears. `DataState` uses it.
- a9b2787: Status-coloured words now read the status text roles (`text-ok-text`, `text-warn-text`, `text-err-text`) instead of the base roles. This covers field and inline-edit error messages, the required-field asterisk, `Badge`'s `ok`, `warn` and `err` variants, `StatCard` and `HealthScore` trend figures, a failed `FileChip`'s caption, destructive menu items in `DropdownMenu`, `ContextMenu` and `Menubar`, the `ok` and `warn` flags of `ListingCard` and `ListingDetail`, `ConfidenceIndicator`'s tier label and `EntityCard`'s stat values. With the default colours, success and warning text is slightly darker in the light theme.

  The text roles have their own default values and do not follow the base roles: a config that overrides `ok`, `warn` or `err` for a theme should set `okText`, `warnText` or `errText` too, or those words keep the default colour. `shipit build-tokens` now warns when it does not.

  Icons and dots are unchanged: the status icons in `Alert` and `Toast`, `StatusDot`'s dot and pulse ring, `EmptyState`'s icon plate, `ComparisonTable`'s yes and no icons and `ListingCard`'s favourite heart keep the base roles.

  The built-in entity types' `toneClass` values changed accordingly: `deployment` is now `text-ok-text`, `incident` `text-err-text` and `ticket` `text-warn-text`.

- a9b2787: A `Tab` takes `badge`: a small count or label shown after the tab's text, such
  as the number of items behind it. It is part of the tab's accessible name, so a
  tab reads "Open 12"; to announce more than the number, pass a node with its own
  hidden text. `false` and `''` show no badge, so `badge={count > 0 && count}`
  works, while `0` shows "0". It has no effect on a `Tab` with `asChild`.

  `TabsList` takes `actions`: controls shown beside the tabs, such as a button.
  They render outside the element with role `tablist`, which keeps `ref` and
  `className`. In the `underline` variant the baseline runs under the actions
  too; in a vertical layout they sit below the tabs. A `Tabs` that uses neither
  prop renders as it did.

- a9b2787: The stylesheet defines a `tabs-vertical:` variant for the Tabs vertical layout.
  A class such as `tabs-vertical:flex-row` applies when the element's own
  `data-tabs-layout` is `vertical`, at any width, or `vertical-sm`, `vertical-md`
  or `vertical-lg`, from Tailwind's `sm`, `md` or `lg` width up. It matches the
  element that carries the attribute, never a descendant, so a horizontal Tabs
  nested in a vertical one keeps its own layout. It is what the Tabs vertical
  layout is built on, and no existing styles change.
- a9b2787: `Tabs` has a vertical layout: with `orientation="vertical"` the tabs sit in a
  column beside the panels, in both the `underline` and `pill` variants, and
  ArrowUp and ArrowDown move between them. The new `collapseBelow` prop (`'sm'`,
  `'md'` or `'lg'`) folds that column to a horizontal strip below the breakpoint,
  which scrolls sideways when the tabs do not fit; ArrowLeft and ArrowRight then
  move between them. It watches the window's width, not the container's, and it
  is ignored unless the Tabs is vertical. The layout is drawn with CSS, so the
  first paint is right; with `collapseBelow`, server-rendered markup announces
  the tabs as horizontal until the page runs.

  Change in behaviour: a `Tabs` already given `orientation="vertical"` now draws
  its tabs in a column beside the panels, where before it kept them in a row
  above them. A horizontal `Tabs` renders as it did.

- a9b2787: `Tag` and `Chip` take `removeLabel`, the whole accessible name of the remove
  button that `onRemove` renders. Give it for a tag whose content is not plain
  text, or to put the words in another order or language.

  Changes in behaviour:

  - The remove button of a tag or chip whose content is text, or text with values
    in it, is now named "Remove" followed by that text (`Remove Status: Active`),
    so each button in a row of filter tags says which filter it removes. A tag
    whose content is an element keeps the name "Remove". Code that finds the
    button by the exact name "Remove" must use the new name.
  - The remove button shows a focus ring when it has keyboard focus. The ring
    also shows in forced-colours mode (such as Windows High Contrast), drawn
    there as an outline in a system colour.

- a9b2787: Build against stable Tailwind. The `tailwindcss` dev dependency moves from the
  `4.0.0-beta.3` pin to `^4.3.3`, so the stylesheet behind `@import 'tailwindcss'`
  now comes from the same release as the compiler (4.3.3) instead of a stale beta.

  An app compiles these classes with its own Tailwind, which must be 4.1 or
  later: the stylesheet uses `@utility` and `@custom-variant`, and two classes
  use the `pointer-coarse:` variant, which 4.1 added.

  Utility classes compile to the same CSS as before. The base layer (preflight)
  changes slightly, as Tailwind's own 4.3 preflight does:

  - The default `html` font is read straight from `--font-family-sans` (and `code`
    etc. from `--font-family-mono`) instead of through `--font-sans`/`--font-mono`
    aliases; the resolved font is unchanged, and the non-Geist fallback stack is
    the 4.3 system stack.
  - `body { line-height: inherit }` is gone from preflight.
  - The Firefox `:-moz-focusring` reset no longer applies to iframes.
  - The placeholder colour (`currentcolor` at 50%) applies only in browsers that
    support it correctly, inside an `@supports` guard.
  - `::-webkit-calendar-picker-indicator` gets `line-height: 1`.

- a9b2787: `Input`, `Textarea`, `SearchInput` and `NumberInput` now bind to a `Field` as
  plain children, with no render prop:
  `<Field label="Email" error="Required"><Input /></Field>`. Each takes the
  field's id, so its label names it, is described by its hint and error, and is
  marked invalid and required from the field. The control's own props still
  win. A `NumberInput`'s stepper buttons point their `aria-controls` at the id
  the input takes.

  Changes in behaviour:

  - Each of the four shows its error colour whenever it is `aria-invalid`: inside
    a `Field` with an error, or when the caller sets `aria-invalid`. Before,
    `aria-invalid` alone drew nothing, and `SearchInput` and `NumberInput` had no
    error colour at all.
  - In a `Field` with `required`, the control is announced as required
    (`aria-required`).
  - A `SearchInput` in a `Field` with a label is named by the label; before, the
    name it gave itself from its placeholder overrode the label. Outside a
    `Field`, or in one without a label, it is still named by its placeholder (or
    "Search") unless it has an `aria-label` or `aria-labelledby` of its own.
  - An `Input` or `Textarea` with its own `error` inside a `Field` is now
    announced as invalid, even when the field has no error. Before, a render prop
    that spread the field's `aria-invalid` onto it erased the one `error` set.

- a9b2787: New `TextLink` and `BackLink` for links in running text. `TextLink` renders through `Anchor`, so an
  internal path goes through the app's `LinkProvider`, and comes in three looks: `default` (accent
  text, underlined), `muted` (quiet until hovered) and `plain` (the colour of the text around it,
  underlined on hover). With `external` it opens in a new tab with `rel="noopener noreferrer"`, shows
  an external-link mark and adds "(opens in a new tab)" to the link's name, which `externalLabel`
  changes; a `target` or `rel` you pass is kept. Its classes are exported as `textLinkStyles`.
  `BackLink` is a muted `TextLink` with a leading arrow, such as "Back to projects", named by its
  children alone; `icon` replaces the arrow. In forced-colours mode a focused `TextLink` shows an outline, and in right-to-left text the gap
  before the external-link mark stays on the side of the link's words.
- a9b2787: Component text sizes now read the type scale (`text-caption`, `text-body-sm`,
  `text-body` and the other steps) instead of a pixel size written into the
  class, so a `typography.fontSize` override in `ship-it.config.ts` reaches them.
  A pixel size is left only on an icon or glyph, or where the scale has no step
  of that size.

  Rendering is unchanged, except that six small uppercase section labels are now
  10px instead of 9px, matching the other labels of that kind: the group label in
  `Sidebar`, the group heading in `CommandPalette`, the breakdown caption in
  `HealthScore`, the heading in `GraphLegend` and the two section headings in
  `GraphInspector`.

- a9b2787: `data-theme="dark"` or `data-theme="light"` on any element now themes that
  subtree, not only on `<html>`. A dark panel inside a light page, or a light
  card inside a dark one, gets the matching colours, shadows, text colour and
  `color-scheme`. Content rendered in a portal (dialogs, popovers, toasts) is
  outside the scope and takes the root theme.

  A config's dark colours no longer leak into the light theme. Before, a colour
  set under `color.dark` also applied to `<html data-theme="light">`. An app that
  is light-only and set a colour under `color.dark` must now set it under
  `color.light`.

  The generated override file now writes dark values under
  `:root:not([data-theme='light'])` and `[data-theme='dark']`, so it outranks a
  hand-written `:root` rule that sets the same token.

  Because the override file is committed, after upgrading run
  `shipit build-tokens` and commit the regenerated file: theme scopes and the
  light-theme fix depend on its new selectors.

- a9b2787: `toast()` and `toast.dismiss()` raise and remove toasts from client code outside
  React, such as an API client. `toast(input)` takes the same input as
  `useToast().toast` and returns the toast's id; `toast.dismiss(id)` removes it.
  A `ToastProvider` still shows the toast, with its `max` and its replace-by-id
  behaviour: with several mounted, the most recently mounted one shows it, and a
  toast raised before any provider mounts is shown when one does (the newest 20
  are kept until then).

  `toast()` is for client code. While a client component renders on the server
  it does nothing. It cannot be called from server code: the package is one
  client bundle, so in a Server Component, a route handler or a server action
  `toast()` is a client reference, and calling it throws.

  `useToast()` works as before.

- a9b2787: `ToastProvider` takes `max`, the most toasts shown at once, default 5. A toast
  that would pass it first removes the oldest toast that closes on its own, or the
  oldest of all when every toast has `duration: 0`; replacing a toast by its `id`
  removes none. The new `ToastProviderProps` type describes its props.

  Changes in behaviour:

  - **Only error toasts interrupt.** An `err` toast is still announced
    assertively; every other variant is now announced politely, so a screen
    reader finishes what it is saying first. Before, every toast was announced
    assertively.
  - **The stack has a limit.** At most five toasts show by default, where before
    there was no limit. Pass a larger `max` to keep more.

- a9b2787: The type scale gains four steps, so a 12, 14 or 16px label no longer needs a
  pixel size written into its class:

  | Step    | Size | Variable               | Utility         | Config key                    |
  | ------- | ---- | ---------------------- | --------------- | ----------------------------- |
  | caption | 11px | `--font-size-caption`  | `text-caption`  | `typography.fontSize.caption` |
  | bodySm  | 12px | `--font-size-body-sm`  | `text-body-sm`  | `typography.fontSize.bodySm`  |
  | titleSm | 14px | `--font-size-title-sm` | `text-title-sm` | `typography.fontSize.titleSm` |
  | title   | 16px | `--font-size-title`    | `text-title`    | `typography.fontSize.title`   |

  `caption` is the same size as `mono` but is meant for small text in the UI
  font, so the two can be tuned apart. Each utility sets only the font size, not
  a line height, and `cn()` treats it as a font size, so a later one replaces an
  earlier one and a text colour beside it is kept. Each can be overridden in
  `ship-it.config.ts`.

- a9b2787: In forced-colours mode, such as a high-contrast theme, menus and lists show which item is current.
  They used to mark it with a background colour only, which that mode removes, so the current item
  looked like every other. The highlighted item in `ContextMenu`, `Menubar` and `Select`, and the
  active option in `Combobox` and `CommandPalette`, now draw an outline just inside their edge there.
  The selected `Tree` item underlines its label there, so it looks unlike a focus outline. Nothing
  changes outside forced colours.
- a9b2787: Links rendered by `NavItem` (Sidebar), `NavBar` items and dropdown items,
  `Crumb`, `CardLink`, `ListingCard` and `ListingDetail` now go through
  `Anchor`. Inside a `LinkProvider`, their internal links render the app's
  router link and navigate without a page reload; external links, hash links
  and links that open elsewhere stay plain `<a>` elements. Without a provider
  nothing changes: they render the same `<a>` as before.
- a9b2787: Adds a theme controller. People can choose a light theme, a dark theme or the theme their system
  uses: the modes `light`, `dark` and `system`. The choice is stored in `localStorage` or in a
  cookie. A small inline script sets it on `<html>` before the first paint, so the wrong theme never
  flashes. See
  [Theme modes](https://ship-it-ops.github.io/ship-it-design/get-started/theme-modes/).

  - `createThemeController`, `getThemeController` and `themeScript` come from the new entry
    `@ship-it-ui/ui/theme`, not from the root. It has no React, so server code, build scripts and
    plain pages can import it.
  - The same entry exports the rules for code that reads or writes the theme cookie itself:
    `DEFAULT_THEME_STORAGE_KEY` (`'ship-it-theme'`), `THEME_COOKIE_MAX_AGE` (one year, in seconds),
    `THEME_COOKIE_ATTRIBUTES` (the text the cookie is written with), `parseThemeMode` (a stored
    value as `'light'`, `'dark'`, `'system'` or `undefined`) and `readCookieValue` (one cookie's
    value from a `document.cookie` string). `@ship-it-ui/next` builds its cookie helpers from them.
  - `ThemeScript` renders the script in the `<head>` of server-rendered HTML. It takes a `nonce`.
  - `useThemeMode` returns the chosen mode, the theme on `<html>` and a `setMode`.
  - `ThemeModeControl` is a segmented control with Light, Dark and System. Its `onModeChange` runs
    once the controller has stored the choice, and not at all on a page with no controller.
  - `MenuRadioItem` is a radio item for dropdown menus, such as a menu of themes.
  - These come from `@ship-it-ui/ui`, with the types `ThemeMode`, `ThemeStorage`,
    `ThemeControllerOptions`, `ThemeSnapshot` and `ThemeController`.
  - `destroy()` removes the controller, so the next test makes a new one. It is for test suites.
  - `syncThemeColor({ light, dark })`, from `@ship-it-ui/ui/theme`, keeps
    `<meta name="theme-color">` in step with the theme on `<html>`, and returns a function that
    stops it. See
    [Theme modes](https://ship-it-ops.github.io/ship-it-design/get-started/theme-modes/#keep-theme-color-in-step).

  Other open tabs follow a change: at once with `storage: 'cookie'`, where the browser has
  `BroadcastChannel`, and through the `storage` event with `localStorage`. The controller tells
  every subscriber of a change, even when one of them throws; the first error is then thrown to the
  code that made the change, such as `start()` or `setMode`.

  While the page has a controller, started or not, `useTheme` goes through it. `setTheme` and
  `toggle` store the choice, and dark is written as `data-theme="dark"` instead of no attribute. The
  styles are the same. Code that reads the attribute now sees `dark`: the move menu of
  `@ship-it-ui/boards`, for example, gets `data-theme="dark"`. Apps without a controller see no
  change.

  `useTheme` no longer misses an outside change of `data-theme` after `setTheme('dark')`.

  The script's text is new. If your Content-Security-Policy allows it by its hash, compute the hash
  from `themeScript(options)`. A release that changes the text will say so in its changelog.

  In forced colours, `SegmentedControl` now shows its checked item, and keyboard focus on any item,
  the checked one included; a highlighted dropdown menu item shows an outline.

- a9b2787: `VisuallyHidden` (and so `StatusRegion`, `DataState`'s announcements and every hidden label built on
  it) is pinned to the top inline-start corner of its containing block. Before, an absolute box with
  no offsets was laid out where it would have been: with no positioned ancestor, that was a spot on
  the page itself. In a layout that scrolls an inner area, a hidden live region far down that area
  made the whole page scrollable, so scrolling past the end of the content, or dragging a card near
  the window's edge, slid the page into blank space. It now adds no height or width to anything.
- a9b2787: Fix two styling bugs that affected every overlay and every focusable control.

  **Named z-index layers now generate CSS.** `z-modal`, `z-popover`, `z-toast`,
  `z-tooltip`, `z-overlay`, `z-dropdown`, `z-sticky`, `z-raised` and `z-base` were
  declared as `@theme` keys, which Tailwind v4 ignores for z-index, so the 25
  places that use them compiled to nothing and overlays stacked by document order.
  They are now real utilities reading the `--z-*` tokens. Toasts and tooltips sit
  above modals, and popovers above the dialog that opens them, regardless of where
  they mount. A modal's scrim now shares the `modal` layer with its panel (the `ListingDetail`
  overlay moved from `overlay` to `modal` for this), and
  `Lightbox` moved from `z-50` onto that layer, so a second modal still covers the
  first.

  **Focus rings meet 3:1 contrast.** The ring used `accent-dim` (the accent at
  about 12% opacity), which measured 1.1–1.3:1 against the page. A new
  `focusRing` colour token (`--color-focus-ring`, `ring-focus-ring`) defaults to
  the accent and measures at least 5.9:1 on `bg`, `panel` and `panel-2` in both
  themes at any accent hue. 47 controls and the base `:focus-visible` outline use
  it. Text-entry controls whose border turns accent on focus keep the soft halo.
  `focusRing` can be overridden in `ship-it.config.ts`.

  Focused controls look more prominent than before. If you relied on the faint
  ring, override `focusRing`.

- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
  - @ship-it-ui/tokens@0.0.11
  - @ship-it-ui/icons@0.0.16

## 0.0.21

### Patch Changes

- 035d1c5: Dependency refresh from the June/July dependabot batches: runtime bumps
  (@radix-ui/\* incl. slider 1.4.1, @xyflow/react 12.11.0) plus security
  overrides (undici, vite, esbuild, @babel/core, js-yaml) and tooling
  updates (vitest 3.2.6, shiki 4.2.0). No API changes.
- Updated dependencies [035d1c5]
- Updated dependencies [035d1c5]
  - @ship-it-ui/tokens@0.0.10
  - @ship-it-ui/icons@0.0.15

## 0.0.20

### Patch Changes

- 2f70665: Make `--color-on-accent` theme-aware (near-black in dark, white in light) so
  `text-on-accent` is legible on the light theme's dark accent.

  `on-accent` is the foreground for components on an accent surface (primary /
  destructive / success Buttons, solid Badges, Switch, Checkbox, active
  Sidebar / NavBar / Calendar / Stepper / TabBar states, MapMarker,
  CopilotMessage). It was previously a hardcoded near-black literal in
  `globals.css`, which is correct on the dark theme's bright accent but failed
  contrast on the light theme's dark accent (near-black text on a dark teal
  surface). It is now a theme-aware semantic token — `#0a0a0b` in dark,
  `#ffffff` in light — emitted into `tokens.css` like every other semantic
  color and bridged through `@theme inline`. No component changes are needed;
  all consumers pick up the theme-aware value through the `text-on-accent` /
  `bg-on-accent` utilities.

- 2f70665: Rename the `screen` spacing key to `gutter` (`p-screen` → `p-gutter`) so it no
  longer shadows Tailwind's reserved `h-screen` / `w-screen` viewport utilities.

  In Tailwind v4 a `--spacing-<key>` entry mints the full sizing family for that
  key, so the `--spacing-screen` bridge also generated `h-screen` /
  `min-h-screen` / `max-h-screen` / `w-screen` and silently redefined Tailwind's
  built-in `100vh` / `100vw` utilities to the 16px screen-pad value — collapsing
  any consumer's full-height app shell to 16px. Renaming the bridge key to
  `gutter` restores native `h-screen` / `w-screen` and keeps the screen-edge
  padding utility as `p-gutter` / `px-gutter` (and the `-lg` variants). The
  underlying `--screen-pad` token is unchanged.

  Note: this is a pre-1.0 utility rename — `p-screen` → `p-gutter`. The only DS
  consumer (`LargeTitle`) is updated; external consumers using `p-screen` /
  `px-screen` must rename to `p-gutter` / `px-gutter`.

- Updated dependencies [2f70665]
  - @ship-it-ui/tokens@0.0.9

## 0.0.19

### Patch Changes

- 52af924: Add three additive, non-breaking token sets:
  - **Soft-accent surface pair** — new `accentSoft` (a soft tinted plate
    surface) and `accentSoftText` (the readable accent foreground to use on
    that plate, aliasing `accentText`) semantic colors in both themes,
    wired through `@theme inline` so `bg-accent-soft` and
    `text-accent-soft-text` utilities resolve.
  - **1px hairline spacing token** — new `px: '1px'` step at the bottom of
    the spacing scale for decorative rules/borders, exposed as the
    `--spacing-px` Tailwind spacing utility.
  - **Sanctioned display font families** — new `displayTech`
    (Space Grotesk), `displayBold` (Archivo), and `displaySerif`
    (Fraunces) families, self-hosted in `@ship-it-ui/ui` via
    `@fontsource-variable/*` runtime dependencies and wired through
    `@theme inline` so `font-display-tech`, `font-display-bold`, and
    `font-display-serif` utilities resolve.

  All three are purely additive — no existing token names, values, or
  utilities change.

- 52af924: Four additive, non-breaking accessibility and ergonomics fixes.
  - **Banner contrast** — the `tone` variants now use the contrast-safe `*-text`
    color tokens (`text-accent-text`, `text-ok-text`, `text-warn-text`,
    `text-err-text`) instead of the raw ramp tokens, which were barely legible on
    the tinted light-mode backgrounds. Backgrounds are unchanged.
  - **Dialog title/description + VisuallyHidden** — re-export Radix's `Title` and
    `Description` as `DialogTitle` / `DialogDescription`, and add a new local
    `VisuallyHidden` primitive (a `<span>` using the standard sr-only clip
    pattern, no new dependency). Together these let consumers give a titleless
    dialog an accessible name without showing it on screen.
  - **PhoneInput `id` forwarding** — `PhoneInput` now accepts `id` (plus
    `aria-describedby` / `aria-invalid`) and forwards them to the inner
    `<input type="tel">`, so an external `<label htmlFor>` — or a `Field`
    render-prop's generated id/aria wiring — correctly targets the input.
  - **Button `asChild` icon/trailing/loading** — `asChild` previously dropped the
    `icon`, `trailing`, and loading spinner. They are now composed into the single
    Slot child via `cloneElement`, mirroring the spans the normal `<button>`
    branch renders. When there is nothing to inject, the original
    `<Slot>{children}</Slot>` behavior is preserved unchanged.

- 52af924: Fix DS components rendering unstyled for npm consumers.

  The published `globals.css` carried `@source` directives with monorepo-relative
  paths (`../../../shipit/src/**`, `../../../../apps/docs-site/**`) that don't
  exist in an installed package, so Tailwind v4 never scanned the compiled
  component class names — every DS component rendered unstyled (a silent failure).

  The stylesheet is now split into three: a shared `globals.base.css` (fonts,
  tokens, Tailwind, `@theme`); the consumer entry `globals.css`, which adds a
  `@source` at this package's own `dist` so `@ship-it-ui/ui`'s classes compile out
  of the box; and `globals.workspace.css` for apps inside this repo (scans the live
  workspace `src`). The README documents the extra `@source` lines consumers add
  for `@ship-it-ui/shipit` and their own code. No API change; existing
  `@ship-it-ui/ui/styles/globals.css` imports keep working.

- 52af924: Add `SwatchGroup` — an accessible, curated color-picker component. Renders a
  selectable grid of color tiles as a WAI-ARIA `radiogroup`: each tile is a
  `role="radio"` with `aria-checked`, roving tabIndex, and arrow-key navigation
  (Left/Up previous, Right/Down next with wrap; Home/End jump to ends). Supports
  controlled / uncontrolled `value` via `useControllableState`, `sm`/`md`/`lg`
  size variants, a token-based selection ring, and a contrast-aware check mark
  (luminance-derived from the swatch color) so the mark stays visible on both
  light and dark tiles.
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
  - @ship-it-ui/icons@0.0.14
  - @ship-it-ui/tokens@0.0.8

## 0.0.18

### Patch Changes

- bae6568: `Carousel`: stop the looping variant from scrolling the whole window
  vertically on mount.

  A looping `Carousel` (and `ListingCard` / `ListingDetail` with a truthy
  `loop`) rendered below the fold auto-scrolled the page down to itself on
  initial load. The looping reposition paths used
  `element.scrollIntoView({ block: 'nearest', inline: 'start' })` — the
  intent was horizontal-only (`inline: 'start'`), but `scrollIntoView` acts
  on both axes, and `block: 'nearest'` scrolls the document vertically
  whenever the off-screen carousel is outside the viewport.

  All instant repositions (mount seed, controlled-index sync, clone→real
  edge snaps, consecutive-wrap rebase) and the smooth arrow/dot navigation
  now use `viewport.scrollTo({ left, behavior })`, which only moves the
  viewport's own horizontal scroll box and never touches the window.
  Arrow/dot nav, native swipe, and circular wrap-around are unchanged and
  remain visually instant where they were instant before.

## 0.0.17

### Patch Changes

- Updated dependencies [d4e29e1]
  - @ship-it-ui/icons@0.0.13

## 0.0.16

### Patch Changes

- 9c8a7e8: `ComparisonTable`: decouple the auto "recommended" pill from `featured: true`.

  The pill, the accent column tint, the accent left/right border, and the
  `data-featured="true"` attribute were all gated on the same flag, so consumers
  who wanted the column to read as visually distinct **without** the explicit
  "recommended" pill had to override DS CSS — and in Tailwind v4 layered setups
  that override didn't always win.

  New table-level prop `showFeaturedBadge?: boolean` (default `true`) suppresses
  the auto pill globally while keeping the tint and border. Per-column
  `ComparisonOption.badge` still wins over the table-level toggle:
  1. `badge: <node>` on an option → render that node (overrides the toggle).
  2. `badge: null` on an option → no pill, even when `featured: true`.
  3. `featured: true` + table `showFeaturedBadge !== false` → auto
     "recommended" pill.
  4. otherwise → no pill.

  JSDoc on `featured` and `badge` now spells out that precedence and warns
  that the default "recommended" label can read self-promotional on own-brand
  comparisons. No behavior change for existing consumers — `featured: true`
  without `badge` and without `showFeaturedBadge` still renders the pill.

## 0.0.15

### Patch Changes

- 61b814b: Add `ComparisonTable` pattern — row-headed option-vs-option matrix for
  product, plan, and spec comparisons. Booleans render as check / cross with
  sr-only "Yes" / "No"; strings, numbers, and `{ value, note }` objects are
  also supported. One column can be marked `featured` for an accent-tinted
  column with an auto "recommended" badge; options with an `action` collapse
  into a `<tfoot>` CTA row; rows can be clustered with `group`.

  The component is built for AI/SEO consumption. It emits a
  `<script type="application/ld+json">` next to the table by default — one
  schema.org entity per option (`@type` defaults to `Product`; also supports
  `Service`, `SoftwareApplication`, or any custom type), with each row
  contributing a `PropertyValue` under `additionalProperty`. The escape recipe
  prevents `</script>` injection from user-supplied feature names. Pass
  `noStructuredData` to suppress the script. The rendered HTML mirrors the
  same goal: `<caption>`, `<th scope="col">` on options, `<th scope="row">`
  on features, plus `data-featured` / `data-cell-type` / `data-cell-value`
  attributes for crawlers that don't execute JS.

- 61b814b: Add shared structured-data + Next.js metadata infrastructure to unblock
  SEO/AI-readability work across the design system.
  - `@ship-it-ui/ui` now exports a `<JsonLd>` component that wraps the
    `JSON.stringify(...).replace(/</g, '\\u003c')` + `dangerouslySetInnerHTML`
    recipe used by `ComparisonTable`. Refactored `ComparisonTable` to use it
    (output is byte-identical). Future components emitting schema.org JSON-LD
    should use `<JsonLd data={…} />` instead of re-implementing the escape.
  - `@ship-it-ui/next` now exports a `buildMetadata({ title, description, url,
ogImage, twitterHandle, siteName, locale, noIndex })` helper that returns
    a Next.js `Metadata` object with title/description/openGraph/twitter/
    alternates.canonical/robots populated. Drop-in for `page.tsx` / `layout.tsx`.

- 61b814b: Emit schema.org JSON-LD from 7 high-value components — consumers get
  crawlable / AI-readable structured data for free, with a consistent opt-out
  and security posture across the system.

  Each component grows a `noStructuredData?` prop (suppress emission entirely)
  plus type-specific fields. JSON-LD is skipped automatically when a required
  string field is JSX without a string fallback (rather than rendering JSX into
  JSON). All emitters route through `<JsonLd>` so `</script>` escape is
  load-bearing and unified.
  - **Breadcrumbs** → `BreadcrumbList` (auto-derived from `Crumb` `href` + label).
  - **ReviewCard** → `Review` with author `Person`, rating, body, and optional
    `dateTime` / `itemReviewedName` / `url`. Also renders `<time dateTime>` when
    `dateTime` is supplied.
  - **Testimonial** → `Review` with author `Person`, jobTitle, optional `rating`
    - `itemReviewedName` + `url`.
  - **PricingCard** → `Offer`. Requires `priceCurrency`; parses `priceAmount`
    from the visible `price` string or accepts an explicit number. Cards where
    the price isn't machine-readable (e.g. `"Talk to us"`) skip emission
    unless `priceAmount` is supplied.
  - **ListingCard** / **ListingDetail** → `Accommodation` (default variant) or
    `Product` (spec variant), with `image[]`, `aggregateRating`, optional
    `offers`, and `additionalProperty` from `specs`. Override via `schema?`.
  - **ConnectorCard** → `SoftwareApplication` with `name`, optional
    `applicationCategory` / `url` / `softwareVersion`, and `dateModified` from
    `lastSyncedAt`.

- 61b814b: Semantic-HTML hygiene pass to recover SEO value from components whose
  heading levels, dates, and list structures were hard-coded.
  - New `<Heading as>` helper in `@ship-it-ui/ui` renders the configured
    `h1`–`h6`. Applied as `titleAs?` to **Hero** (default `h1`), **LargeTitle**
    (`h1`), **CTAStrip** (`h2`), **EmptyState** (`h3`), **FeatureGrid**
    (`featureTitleAs`, `h3`), **PricingCard** (`tierAs`, `h3`), and **Topbar**
    (`h1` touch / `h2` desktop). Defaults match the prior visual shape so no
    consumer breaks.
  - New `<DateTime iso>` helper in `@ship-it-ui/ui` wraps a label in
    `<time dateTime="…">`. Applied as `dateTime?: string | Date` to **Timeline**
    events, **TimelineItem**, and **NotifRow**. **ActivityTimeline** auto-emits
    `<time dateTime>` from its existing `at` prop. **ReviewCard** already
    threads `dateTime` from the JSON-LD work in this release.
  - **Footer** column links now render as `<ul role="list"><li>` (was sibling
    divs). New optional `address?` slot renders inside `<address>` for org
    contact info.
  - **Pagination** page buttons now render inside `<ol role="list"><li>` (was
    button siblings). Outer `<nav aria-label="Pagination">` and per-button
    `aria-current="page"` unchanged.

- 61b814b: Set `color-scheme: dark` on `<html>` (with a `[data-theme='light']` override) in
  the package globals so the browser's native scrollbar, form-control chrome, and
  other UA surfaces follow the active theme. Previously the UA defaulted to the
  light scrollbar even when the app was rendering in dark mode.

## 0.0.14

### Patch Changes

- 19b6dbd: Fix `Carousel` `loop="circular"` desync after spam-clicking past the
  end (10+ rapid Next clicks). Symptom: the carousel got stuck oscillating
  between slide N and slide 1 — every subsequent Next either wrapped from
  N→1 or got misread as a wrap-toward landing and snapped to N again, even
  on normal-paced clicks long after the spam stopped.

  Cause: the wrap-consolidation rebase shipped in 0.0.13 jumps scrollLeft
  to the opposite clone via `scrollIntoView({behavior:'instant'})` so the
  new smooth scroll runs forward from a real-strip-adjacent source. That
  instant jump fires a synthetic scroll event whose scrollLeft sits at the
  clone edge — and onScroll's edge branch treated it as the tail of a
  wrap-toward animation, snapping activeIdx to the wrong twin. The
  `scrollLeft > 1` tolerance check couldn't distinguish "smooth scroll
  just settled here" from "we deliberately rebased here to start a forward
  scroll", so any scroll event with scrollLeft ≤ 1 at the rebase domIdx
  flipped activeIdx by N - 1.

  Fix: track the rebase target in a new `rebaseConsumeRef`. While set,
  onScroll's looping branch suppresses any work at that domIdx — both the
  synthetic instant-scroll event and the smooth scroll's early frames that
  still round to the rebase slot. Cleared automatically when scrollLeft
  progresses into a different domIdx, and on viewport pointerdown (user
  takes over). Symmetric across next-wrap (rebase to clone-start = DOM 0)
  and prev-wrap (rebase to clone-end = DOM N + 1). Natural wrap-end snaps
  on a single arrow click are unchanged — the guard is null in that path.

- 19b6dbd: Widen `ListingCard.loop` and `ListingDetail.loop` from `boolean` to
  `boolean | 'circular' | 'sweep'` so consumers can pick the underlying
  `Carousel` loop variant explicitly without a cast.

  Both wrappers already forward the prop straight through to the gallery
  `Carousel` (and `ListingDetail` additionally to its `Lightbox`), and
  `Carousel.loop` has accepted the string forms since the loop-variant
  work — the wrapper type was just narrower than the runtime. The
  `Lightbox` forwarding call coerces with `Boolean(loop)` because
  `Lightbox` is a standalone implementation that only treats `loop` as a
  boolean toggle; the `'circular'` / `'sweep'` distinctions are
  gallery-only and don't apply there.

  No runtime behavior change. Removes the need for a
  `loop={'circular' as unknown as boolean}` cast on `ListingDetail` /
  `ListingCard`.

- Updated dependencies [19b6dbd]
  - @ship-it-ui/icons@0.0.12

## 0.0.13

### Patch Changes

- a8ebcce: Fix `Carousel` `loop="circular"` direction on consecutive wrap clicks.
  Double-clicking the next arrow at the last slide previously circled to
  slide 1 (correct), then immediately swept backward across the entire
  strip to land on slide 2 (wrong direction). Same symmetric bug on the
  prev arrow at slide 0.

  Cause: the first click's smooth scroll lands on a clone (`scrollLeft`
  sits beyond the real-slide range, between `N*width` and `(N+1)*width`).
  A second `goTo` arriving before that scroll settled would start its
  smooth scroll from clone territory toward a real mid-strip target,
  forcing the browser to traverse every intermediate slide backward.

  Fix: when a `goTo` starts a wrap, capture the wrap direction in a ref.
  The next `goTo` reads this ref at entry and, if non-null, jumps the
  viewport to the _opposite_ clone via `scrollIntoView({behavior:
'instant'})` (clone-start for an in-flight next-wrap, clone-end for an
  in-flight prev-wrap). The jump is invisible because clones render
  the same content as their twins, and the new smooth scroll then runs
  forward from a real-strip-adjacent source. `scrollIntoView({instant})`
  is used rather than `node.scrollLeft = X` so the viewport's CSS
  `scroll-behavior: smooth` doesn't silently turn the rebase into yet
  another animated scroll. Direction-based detection (rather than a
  `scrollLeft` threshold) fires even on an ultra-fast double-click that
  beats the first animation frame. Single-click behavior and native
  swipe paths are unchanged.

  The viewport's `pointerdown` listener also clears the wrap-direction
  ref alongside the goTo-in-progress guard, so a swipe that interrupts
  a wrap and settles on a real (non-clone) slide doesn't leave the ref
  pointing at a stale clone — without this clear the next arrow click
  would instant-jump to the opposite clone before its smooth scroll,
  visible as a flash.

- a8ebcce: Fix active-index flicker during `Carousel` arrow / dot clicks. Each
  `goTo` call commits the destination as `activeIdx` optimistically, then
  starts a smooth scroll — but intermediate scroll events would briefly
  overwrite the optimistic value as `scrollLeft` crossed the round
  threshold of the next slide (e.g. `setActive(0)` momentarily during a
  `goTo(1)` smooth scroll). Dot indicators absorbed this via CSS
  transition; consumer-rendered counters (notably the X/Y pill on
  `ListingCard`'s spec variant) showed the flicker as
  "2/5 → 1/5 → 2/5" within ~150ms.

  The wrap-in-progress guard already shipped for circular loop wraps is
  now generalized to suppress non-edge `setActive` during any in-flight
  `goTo` smooth scroll, regardless of variant or wrap status. The guard
  releases automatically once the scroll lands on the optimistic target
  (realIdx catches up to activeIdx), and a `pointerdown` listener on the
  viewport releases it on any direct user interaction so a swipe
  interrupting the animation tracks the user's chosen position
  immediately. Native swipe paths are unchanged — the guard is only set
  by `goTo`.

- a8ebcce: Fix `Carousel` thumbnail-strip active-state ring so it traces the
  shape of the rendered thumbnail rather than a fixed `rounded` box on
  the wrapper. The previous implementation hard-coded a 4px-radius ring
  on the click target, which mismatched any thumbnail with a different
  radius (e.g. `DemoTile`'s `rounded-lg`) and made the first / last
  selected thumb's ring appear clipped against the strip's overflow
  edge.

  The ring is now applied to the wrapper's direct child via a
  `[&[data-active]>*]:ring-*` variant on a `data-active` attribute.
  Because `ring-*` compiles to `box-shadow`, the highlight inherits the
  child's own `border-radius` automatically — works for square, pill,
  and circular thumbnails with no Carousel-side configuration. The
  scroll container also picks up `p-0.5 -mx-0.5` so the ring has room
  to render against the edge without shifting the strip's outer width.

## 0.0.12

### Patch Changes

- 206fa53: Add named loop variants to `Carousel`. `loop` now accepts
  `boolean | "circular" | "sweep"`:
  - `loop="circular"` (or `loop={true}`, the default alias) — boundary
    arrow clicks smooth-scroll one slide width through a hidden clone of
    the opposite end, then invisibly snap to the real twin. The motion is
    always one slide regardless of strip length — an endless-reel feel.
    This is the behavior shipped in the previous patch and remains the
    default for `loop={true}`.
  - `loop="sweep"` — boundary arrow clicks smooth-scroll the full
    distance across the strip back to the real first / last slide. The
    transition reads as a wide arc across every item between, useful when
    you want users to re-perceive intermediate slides on each wrap.

  Native swipe past the edge uses the clone-snap in both variants. No
  breaking change: existing `loop={true}` / `loop={false}` call sites keep
  their current behavior.

- 206fa53: Fix `Carousel` `loop` mode so prev/next arrow clicks at the boundaries
  smooth-scroll a single slide through the adjacent clone instead of
  rewinding across the whole strip. Previously, clicking "next" on the
  last real slide would `scrollIntoView` the real first slide and animate
  backwards through every slide between them (and the symmetric
  "fast-forward" on prev from the first slide). Now the wrap step targets
  the clone-twin one slide width away and the existing onScroll edge
  branch performs the invisible clone→real snap once the animation
  settles — matching the native-swipe path's "one-slide-and-snap"
  behavior.

  Also fix a related dot-indicator flicker: while the wrap smooth-scroll
  traverses intermediate DOM indices, `onScroll`'s non-edge branch no
  longer overwrites the optimistic active index back to the previous
  slide.

  Mid-strip jumps (dot clicks across the strip, multi-step `goTo` calls)
  keep their current behavior — they target the real twin directly so
  direction-of-travel matches user intent. No API change.

## 0.0.11

### Patch Changes

- a793daa: Add `loop` prop to `Carousel` and `Lightbox` (default `false` on both
  primitives). When `true`, prev/next wraps — clicking "next" on the last
  slide goes to the first, and vice versa. `Carousel` also wraps native
  swipe via an invisible clone-twin jump on either edge. `onIndexChange`
  always emits real indices in `0..items.length - 1`.

  `ListingCard` and `ListingDetail` opt in by default (new
  `loop?: boolean` prop, default `true`). Marketplace photo browsing now
  loops; pass `loop={false}` to restore stop-at-end behavior. On
  `ListingDetail`, one prop drives both the inline gallery and the
  fullscreen lightbox.

  Also fix: when `Carousel`'s controlled `index` prop changes from
  outside (e.g. `Lightbox` close in `ListingDetail` pushes back the
  index it left on), the viewport now scrolls to the new slide instead
  of leaving stale content on screen.

- Updated dependencies [a793daa]
  - @ship-it-ui/icons@0.0.11

## 0.0.10

### Patch Changes

- 1ba01f1: `ListingCard` — two new props:
  - `onClick` makes the whole card surface clickable via an invisible
    stretched `<button>` underneath the inner actions. Favorite, CTA, and
    links keep their own click semantics (no nested-interactive). Pair with
    a Dialog/Drawer trigger to wire "click card → open detail" without
    navigating away.
  - `hoverEffect` picks the visual treatment: `'lift'` (translate + shadow),
    `'glow'` (accent ring), or `'none'`. Defaults to `'lift'` when the card
    is interactive (has `onClick` or `href`), otherwise `'none'`.

  In the spec variant, the footer CTA bar is now elevated to `relative z-10`
  so the inline CTA stays above the stretched click target.

  The card's outer surface gets `isolation: isolate` so child `z-10` elements
  (flag pill, photo counter, footer CTA, consumer-supplied editable cells)
  stay scoped to the card and can't bleed over a portaled modal opened from
  the same page.

  Every section slot still accepts arbitrary `ReactNode`, so consumers can
  drop `<InlineEdit>` directly into `title`, `meta`, `specs[].value`,
  `price`, etc. for editable listings.

- 1ba01f1: `ListingCard` and `ListingDetail` now accept a `classNames` slot map for
  per-section className overrides. Every internal element (root, photos,
  flag, photoCounter, body, header, title, category, meta, specs grid,
  each spec cell + label + value, footer, price, priceUnit, cta, favorite,
  host, features, description, close, overlay, content) is independently
  styleable without forking. Values are merged with the component's own
  utilities via `cn()`, so consumers can override, extend, or replace any
  styling and still inherit the rest.

  Content overrides remain via ReactNode props on every text slot; the
  slot map is purely for styling.

- 1ba01f1: Add `ListingDetail` pattern — the full marketplace listing popup. Photos
  on the left (`Carousel`, click to enter fullscreen `Lightbox`), info on
  the right (title, rating, host, feature chips, description, primary /
  secondary CTAs). Stacks on narrow viewports.

  Pairs with `ListingCard`: card → detail popup. Replaces the manual
  Dialog + Carousel + Lightbox + info-layout assembly with a single typed
  component.

- 1ba01f1: Add `renderPhoto` to `ListingCard` and `ListingDetail`. Lets consumers
  override the default decorative `<img src>` wrapper with arbitrary
  ReactNodes — inline SVG that follows `currentColor`, custom video
  players, masked photos, etc.

  On `ListingDetail`, the override receives a `mode` flag (`'gallery'` |
  `'lightbox'`) so the same callback can render `object-cover` inline and
  `object-contain` fullscreen.

  Default behavior unchanged when `renderPhoto` is omitted.

- 1ba01f1: Add `variant="spec"` to `ListingCard` and `ListingDetail` — a
  product-spec layout for premium / spec-driven inventory. Photo counter,
  top-left flag pill, three-up stats grid (e.g. `0-60` / `power` / `drive`),
  and an inline CTA button on a dark footer strip on the card. The detail
  modal mirrors the same vocabulary at modal scale with a wider spec grid
  and a single primary action in the bottom CTA bar.

  New shared types: `ListingCardFlag`, `ListingCardSpec`, `ListingCardCta`,
  `ListingCardVariant`, `ListingDetailVariant`. Default-variant behavior
  and prop set unchanged.

- 1ba01f1: React 19 baseline. Peer range tightened to `react ^19.0.0` /
  `react-dom ^19.0.0` (was `^18.0.0 || ^19.0.0`) and dev installs bumped to
  React 19.2. Drops React 18 from the supported matrix — consumers must be on
  React 19 to install.

  `@ship-it-ui/ui` also refreshes every `@radix-ui/react-*` dependency to the
  latest 1.x. Each one now declares explicit React 19 peer support and ships
  the strict-mode / `forwardRef` compat fixes from the Radix 1.x line. No
  Radix v2 migration in this release; only patch-level moves within 1.x.

- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
  - @ship-it-ui/icons@0.0.10

## 0.0.9

### Patch Changes

- 66be20b: Fix DataTable's screen-reader caption escaping its containing block. The
  `sr-only` Tailwind utility uses `position: absolute` without `top/left`,
  so without a positioned ancestor the caption resolved against `<html>`
  and inflated the document scroll height — visible on docs pages as a
  second, ghostly scrollbar that scrolled into empty space. Marking the
  table `position: relative` makes it the caption's containing block.
- 66be20b: Fix several long-standing act() warnings and Radix a11y dev-mode warnings
  surfaced by tests:
  - `Dialog` / `AlertDialog` / `WizardDialog` now explicitly pass
    `aria-describedby={undefined}` when no `description` is supplied, so
    Radix's dev-mode check sees the intentional opt-out instead of warning.
    `WizardDialog` additionally renders a visually-hidden fallback `<Title>`
    when no `title` prop is given, so the Dialog contract is always met.
  - `useTheme` now flags self-initiated `data-theme` mutations so the
    internal `MutationObserver` skips the change instead of firing a
    redundant `setState` outside `act()` after the click handler returns.
  - `Tree`'s active-item move now uses `flushSync` to commit the state
    update before focusing the new tab stop, replacing a `queueMicrotask`
    that resolved outside `act()` in tests.
  - Test setup: `@ship-it-ui/next` now polyfills `ResizeObserver` for
    jsdom (Radix `useSize` needs it), and `@ship-it-ui/ui` filters the
    upstream `ToastAnnounce` act warning that fires from Radix's own
    1-second setTimeout.

- 66be20b: Add a `color` prop to Badge, Tag, Chip, StatusDot, Rating, and Avatar for one-off color overrides outside the semantic-token surface. The prop is optional and passes through cleanly when used alongside `variant` / `state` — when both are set, `color` takes precedence at runtime. Invalid colors fall back to the default variant; in dev, a console.warn names the offending value. Existing usage is unaffected — `variant` and `state` continue to work exactly as before.
- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
  - @ship-it-ui/icons@0.0.9
  - @ship-it-ui/tokens@0.0.7

## 0.0.8

### Patch Changes

- e2b569e: Close the consumer-marketplace component gaps. The design system can now
  shape a Turo-style car-rental app (and any travel/hospitality consumer
  product) without leaning on per-app primitives.

  **New primitives**:
  - `Rating` — stars 0–5 with `precision='half'` for read-only averages and
    whole-step interactive mode. Uses the new `rating` / `ratingDim` tokens.
  - `Accordion` — Radix-Accordion wrapper, `type='single' | 'multiple'`,
    optional `leadingIcon` per trigger.
  - `SegmentedControl` — pill-styled `role='radiogroup'` for filtering the
    current view (Daily/Weekly/Monthly, List/Map). Distinct from `Tabs`.
  - `NumberInput` — text input with `−` / `+` stepper, long-press-to-repeat,
    arrow-key support, `role='spinbutton'`.

  **New patterns**:
  - `DateRangePicker` — popover wrapper around the existing `Calendar`,
    which now accepts `mode='range'`. Single- and two-month variants.
    Critical for booking flows.
  - `Carousel` — CSS scroll-snap container with prev/next, dot indicators,
    and an optional thumbnail strip. No library.
  - `Lightbox` — fullscreen photo viewer built on `Dialog`. Keyboard ←/→
    navigation, counter overlay.
  - `PhoneInput` — country-code `Select` + national-number `Input`. Emits
    E.164. Ships a 37-country curated subset; pass `countries` to extend.
  - `ListingCard` — marketplace card composing `Card` + `Carousel` +
    `Rating` + `Badge`. Includes verified badge, favorite toggle, sale
    strike-through. Distinct from `EntityCard`.
  - `PriceBreakdown` — line-item list + totals row, with `discount` /
    `originalAmount` support via the `sale` token.
  - `ReviewCard` — review-feed item composing `Avatar` + `Rating` + verified
    badge + photo strip. Distinct from `Testimonial` (marketing).

  **Extended**:
  - `Calendar` gains `mode`, `range`, `defaultRange`, `onRangeChange`. Single
    mode is unchanged.

  **Sheet/Drawer**: already shipped under `Dialog` — documented elsewhere.

- Updated dependencies [e2b569e]
- Updated dependencies [e2b569e]
  - @ship-it-ui/icons@0.0.8
  - @ship-it-ui/tokens@0.0.6

## 0.0.7

### Patch Changes

- 9da43f1: Add `<InlineEdit>` — a display-to-input rename primitive. Double-click (or Enter on the focused display) opens the editor; Enter commits, Escape cancels, blur commits when `commitOnBlur` (default `true`). Supports `validate(next) => string | null` for rejecting commits, controlled `editing` state, and an imperative `edit()` / `cancel()` handle. Renders headings via `as="h1" | "h2" | "h3"` with proper heading semantics + `aria-roledescription="editable"`. Useful for table cells, sidebar names, schema editors, and any other in-place rename surface.

## 0.0.6

### Patch Changes

- 0318497: **Tooltip rename** — `Tooltip` is now the Radix composition root and the
  one-liner convenience helper renames to `SimpleTooltip`. The previous
  `Tooltip` (with required `content` prop) and `TooltipRoot` (Radix Root
  re-export) had names that were trivial to mix up — typecheck errors using
  `<Tooltip>` for composition were a recurring papercut.

  This matches the rest of the library: `Dialog`, `Popover`, etc. all use the
  unqualified component name for the compositional root.

  **Breaking renames:**
  - `Tooltip` (the convenience wrapper that bundles its own `TooltipProvider`
    and takes a `content` prop) → `SimpleTooltip`.
  - `TooltipRoot` (the Radix Root re-export) → `Tooltip`.
  - `TooltipProps` → `SimpleTooltipProps`.

  The other exports (`TooltipProvider`, `TooltipTrigger`, `TooltipContent`,
  `TooltipPortal`, `TooltipArrow`) are unchanged. Per the v0 patch-only
  convention this ships as a patch; migration is a single import rename per
  call site.

## 0.0.5

### Patch Changes

- 40c58e6: Mobile support — first cut. Brings the Claude Design "Mobile Library" into the
  published packages so apps can build touch-targeted surfaces without forking.

  **Tokens** (`@ship-it-ui/tokens`): adds touch sizing (`--touch-min`, `--row-h`,
  `--tabbar-h`, `--navbar-h`, `--screen-pad`, …), mobile-bumped type scale
  (`--font-size-m-body: 15px`, h1 30px, etc.), and mobile radii
  (`--radius-m-card`, `--radius-m-sheet`, `--radius-m-tab`). All additive — no
  desktop variables changed. Bridged into Tailwind as `h-touch`, `text-m-body`,
  `rounded-m-card`, etc.

  **Primitives** (`@ship-it-ui/ui`): new `density="touch"` prop on Button,
  IconButton, Input, SearchInput, Switch, Checkbox, Card, Chip. Swaps the
  component to 44pt-min dimensions consuming mobile tokens; default remains
  `'comfortable'` so no caller breaks.

  **Patterns** (`@ship-it-ui/ui`): new mobile-only patterns — `TabBar` (5-slot
  bottom nav with optional elevated center action), `LargeTitle` (iOS large
  headline + eyebrow), `PullToRefresh` (controlled visual indicator).
  `Topbar` extended with `back`, `eyebrow`, and `density="touch"` for the
  mobile page-header use case. `Drawer` extended with `side="bottom"` + `handle`
  prop to cover bottom-sheet visuals.

  **Domain** (`@ship-it-ui/shipit`): `density="touch"` on AskBar and
  CopilotMessage. New `NotifRow` composite under
  `packages/shipit/src/notifications/` for the mobile Inbox list (no desktop
  sibling).

  Density on the remaining primitives (FAB, SplitButton, Textarea, Select,
  Radio, OTP, Slider, Toast, Tag, StatusDot, Avatar) and the remaining shipit
  composites (GraphNode, EntityListRow, HealthScore) is deferred to a follow-up.

- Updated dependencies [40c58e6]
  - @ship-it-ui/tokens@0.0.5

## 0.0.4

### Patch Changes

- 01246b3: **`ActivityTimeline` variant alongside `Timeline`.** Typed-event timeline
  with `icon`, `actor` (name + avatar slot), `title`, `at` timestamp, and an
  optional collapsed `payload` preview. Renders relative timestamps via the new
  exported `formatRelative(date, now?)` helper. Pass `relativeNow` for
  deterministic SSR / test output. Reuses the shared marker tones from
  `Timeline`.

  **`ConnectorCard` composite for integration hubs (shipit).** Logo (sourced
  from `@ship-it-ui/icons` connector glyphs) + name + status dot + relative
  last-synced timestamp + summary + actions slot. Status drives the dot tone
  (`connected` → ok, `syncing` → sync + pulse, `error` → err,
  `disconnected` → off). When `onClick` is provided the entire card becomes
  keyboard-focusable (`role="button"`, Enter/Space activate); the card's
  own click and key handlers ignore events that originate inside the
  actions slot (matched via a `data-connector-actions` marker), so nested
  action buttons fire on their own without double-triggering the card.

  The package now lists `@ship-it-ui/icons` as a peer dependency.

- 01246b3: **Five new primitives + patterns** surfaced by ShipIt-AI's first consumer pass:
  - **`ScrollArea` component** — Radix-backed scroll viewport with token-styled
    scrollbars. Defaults to `type="hover"` (scrollbars fade in on hover) and
    `orientation="vertical"`; pass `"horizontal"` or `"both"` to enable axis
    scrollbars. Includes a `viewportClassName` escape hatch for the inner
    viewport.
  - **`FilterPanel` pattern** — Multi-facet checkbox filter panel. Pass
    `facets: FilterFacet[]` and the panel renders a header with a reset action
    plus a labelled checkbox group per facet. Each facet is collapsible by
    default. Selections are a `Record<facetId, string[]>` supported in both
    controlled (`value` + `onValueChange`) and uncontrolled (`defaultValue`)
    modes. Per-option `counts` render as trailing tabular numbers.
  - **`WizardDialog` pattern** — Dialog + Stepper + Next/Back footer driven by
    a `steps` array. Each step's `content` may be a node or a render function
    receiving the wizard context (`goNext`, `goBack`, `goTo`, `isFirst`,
    `isLast`). A `canAdvance` predicate gates the Next button per step. The
    last step's Next becomes `Done` and fires `onComplete`.
  - **`HealthScore` pattern** — RadialProgress + delta indicator + optional
    breakdown tooltip. Signed `delta` drives the arrow direction and tone;
    positive flows to `ok`, negative to `err`. When a `breakdown` array is
    supplied the score wraps in a HoverCard revealing per-bucket
    contributions.
  - **`OnboardingChecklist` pattern** — Getting-started task list keyed to
    remote progress. Each item carries a `status` (`pending` /
    `in-progress` / `done`) plus an optional `action` slot. The header shows
    aggregate progress as a token-styled bar; `progressLabel` overrides the
    default "N of M complete" text.

- Updated dependencies [01246b3]
  - @ship-it-ui/tokens@0.0.4

## 0.0.3

### Patch Changes

- 597a705: **`NavBar` pattern (new).** Renders primary app navigation as either a
  horizontal top bar (`orientation="horizontal"`) or a vertical side rail
  (`orientation="vertical"`), driven by a flat `items: NavBarItem[]` tree.
  Items can carry nested `children` to produce dropdowns on horizontal and
  expand-collapse groups on vertical. Below `md` the bar collapses to a
  hamburger that opens a Drawer with the items rendered vertically (set
  `responsive={false}` to opt out). Active state can be controlled
  (`value` + `onValueChange`) or uncontrolled (`defaultValue`); items with
  `href` render as anchors, others as buttons. New exports: `NavBar`,
  `NavBarItem`, `NavBarOrientation`, `NavBarProps`.

  **`Sidebar.NavSection` is now collapsible.** Six new optional props on
  `NavSection`, all backwards-compatible (existing consumers keep the static
  eyebrow):
  - `collapsible` — turns the eyebrow into a button that toggles the body.
  - `open` / `defaultOpen` / `onOpenChange` — controlled and uncontrolled open
    state, mirroring our other disclosure components.
  - `icon` — leading glyph next to the eyebrow.
  - `indent` — pixel indent for nested sections, with a subtle left rail.

  **`Slider` `showValue` follows the thumb when uncontrolled.** Previously the
  displayed number was computed once from `defaultValue` and never updated, so
  only fully-controlled sliders (`value` + `onValueChange`) showed live values.
  The fix tracks the live value internally when uncontrolled and forwards every
  change through `onValueChange`, preserving scalar-vs-array shape.

- Updated dependencies [597a705]
  - @ship-it-ui/tokens@0.0.3

## 0.0.2

### Patch Changes

- 3b7a79a: A repo-wide audit identified ~17 P0 blockers, ~50 P1 high-priority issues, and additional P2/P3 cleanup. This branch resolves all of them.
- Updated dependencies [3b7a79a]
  - @ship-it-ui/tokens@0.0.2

## 0.0.1

### Patch Changes

- 1035968: v0 launch

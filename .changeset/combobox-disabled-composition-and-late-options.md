---
'@ship-it-ui/ui': patch
---

Behaviour change: a disabled Combobox with a `name` submits nothing with its form, like any disabled form control. It submitted its value. An app that needs the value sends it in a hidden input of its own.

A Combobox that becomes `disabled` while its list is open closes the list, removes typed text that was not picked and picks nothing. In a `fieldset` that becomes disabled, a press on an option picks nothing and closes the list.

Keys pressed while an input method composes text, as for Japanese, Chinese or Korean, no longer reach a Combobox's list, so the Enter that confirms the text does not pick an option.

Behaviour change: when `options` change while a Combobox's list is open, a highlight the user moved stays on the same option, where it stayed at the same place in the list. Otherwise the selected option is highlighted when it arrives, or the first option while the user types or when nothing is selected.

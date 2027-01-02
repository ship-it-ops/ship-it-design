---
'@ship-it-ui/shipit': patch
---

Behaviour change: on a right-to-left page, `AskBar`, `Citation`, `CopilotMessage`, `ReasoningBlock`, `ToolCallCard`, `ConnectorCard`, `EntityList`, `EntityListRow`, `GraphInspector`, `Footer`, `Testimonial` and `NotifRow` are mirrored. A left-to-right page is unchanged.

In an `AskBar`, the `⌘↵` hint and the submit button are at the left end of the row below the field.

The number of an inline `Citation` has its gap on the right, between it and the text it follows.

In a `CopilotMessage` and a `ToolCallCard`, the gap beside the streaming caret is on its right, between it and the text it follows. The status of a `ToolCallCard` is at the left end of its header.

In a `ReasoningBlock`, the `duration` is at the left end of the header, the marker of a closed block points left, the steps are indented from the right, under the heading, and the gap after a step number is on its left.

In a `ConnectorCard` and an `EntityListRow`, the text is aligned to the right, and the padding beside the `actions` is on their left, towards the edge.

The caret of a closed collapsible `EntityList` points left.

In a `GraphInspector`, the `entityId` is at the left end of the header.

In a `Footer` with `align="split"`, which is the default, the link columns and the `closing` line are pushed to the left end of their rows.

In a `Testimonial`, the author and the `role` are aligned to the right, beside the avatar.

In a `NotifRow` with `onClick`, the text is aligned to the right.

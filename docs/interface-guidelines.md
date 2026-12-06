# Interface guidelines

## Layout

A file is the focal object. The empty workspace has one intake surface with a native file action and a paste action. Once there is input, replace the generic introduction with its name, type and applicable actions. On a phone, the picker must work with one thumb. Drag-and-drop and keyboard shortcuts are additional entry points.

Use the same sidebar, page heading and action order across workspaces. Separate the output from the controls that produced it. On a wide screen, put the live preview next to the inspector where it helps compare a change. On a phone, keep the preview near the active setting, expose advanced controls progressively, and allow a full-width preview. A landscape image on a narrow screen should remain recognizable. A long file name should wrap without pushing the Save or Remove action off-screen.

## Space and emphasis

- Keep related fields together. Use the space between groups to distinguish source, parameters and result. Dense tabular data and an empty drop target need different spacing.
- Align the edges of labels, inputs and results. Give an error message the same left edge as the control it describes. Align numbers by place value using tabular figures. Keep units beside the numeric field.
- Put one solid action in a task region. Secondary actions use a quieter treatment. Keep destructive controls distant from Export and label the object that the destructive action affects.
- Give drag handles, thumbnails, checkboxes and small visual icons an adequate surrounding hit area. Keep the visible control proportionate. Do not hide the only way to reorder or remove an item behind hover.
- At 320 CSS pixels conserve horizontal space by stacking controls, wrapping action rows and limiting horizontal scroll to genuinely two-dimensional data such as a spreadsheet. Preserve the browser's zoom behavior.

## Type and color

Use local Allo for application text. Apply the font's optical sizing and reserve heavier weights for titles, active choices and totals. Verify a long translated label and adjacent letters at real rendered size. Keep text selectable. Use a monospace stack for source code, hashes and byte offsets. Leave mixed-language text in the script's appropriate system fallback if the bundled face lacks the glyphs. [Allo](https://allo.joshpuckett.me/)

The light workspace uses canvas #F5F4EF, surface #FDFCF8, primary ink #251E24, secondary ink #655B63 and plum #6F3659. Its dark counterpart uses canvas #1C1A1B, surface #232021, ink #F4EEEF and accent #EDBED9. Bind the roles to CSS variables so evidence of a contrast failure can change one shared value. Test actual foreground/background pairs for default, hovered, focused, disabled and selected states. Show selection by shape or label as well as color. [WCAG contrast guidance](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)

## Interaction and wording

Use a concrete verb and its object. “Export PNG”, “Extract pages” and “Move invoice.pdf earlier” tell the user what will happen. Keep operation names, shape, identity and native link destinations consistent when layout changes. Put keyboard focus on a sensible result or heading after a user-driven transition. Background metadata updates must preserve the current field and selection.

Use progress when there is work to wait for. Tie a motion to the gesture or state change that caused it, such as a thumbnail moving into a new slot. Respect reduced motion. In a Linear team interview, the 15:25–17:22 discussion connects fluid interaction to locally available state and describes animation confirming a drag destination. The design implication here is to update the selected file immediately and associate a background job with that exact file. [Interview segment](https://www.youtube.com/watch?v=icRjQePEa_A&t=925s) · [Transcript](https://www.usetranscribe.io/yt/icRjQePEa_A/linear-design-process)

## Review for generated-looking UI

Remove a heading that repeats the button beneath it. Remove a “pro”, “smart”, or privacy badge when the same information is already adjacent. Omit invented usage counters, decorative chapter numbers, generic marketing claims and repetitive icons that imply distinct functions. Keep the aspect, size, layers or page sequence visible when they carry the real story. Gradients belong in the user's exported design when chosen; bright decorative gradients should not compete with a private document.

Run a two-second recognition test on an actual screenshot. Ask a participant which file is active, what will change if they press the primary action and where the result goes. If one of those answers is unclear, change the layout or wording before adding an animation. Compare at least one populated, error and empty state. Stageshow's upload study and Linear's design process supply the composition references for this review. [Stageshow](https://github.com/benjitaylor/skills/tree/main/stageshow) · [Linear redesign](https://linear.app/now/how-we-redesigned-the-linear-ui)

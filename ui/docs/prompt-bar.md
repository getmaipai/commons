# Prompt bar schema

`prompt_bar` supports `chips` and `references` for choices and media slots, plus optional `fields` for labelled single-line text inputs written to page state. Each field can set `placeholder` and `max_length`, and `when: { state, equals }` draws it only while that page-state value matches; hidden fields retain their values.

`placement: "console"` draws a floating glass prompt console at `lg` and above when the enclosing split view is side by side. It falls back to the bottom dock in a stacked split view and works in a page body. The console keeps the text field above a row of labeled choice chips and places Generate on the right. Set a chip's `size` to `"compact"` for 32 px desktop and 44 px touch targets. `changed_count_chip` names the chip state whose non-quiet selection count appears on More, or use `"fold"` to count changed folded chips. `panel` and `chat` layouts keep their existing behavior.

# SKY Studio typography research

## Findings

A current design critique identifies Inter used everywhere as a recognizable generic-AI signal. The criticism is not that Inter is a poor typeface; it is that an unchosen default makes the product interchangeable. The same source identifies a broader cluster of defaults—blue/purple gradients, three rounded cards, and generic hero structures—so the remedy is deliberate brand constraints rather than swapping fonts mechanically.

Typography guidance from TypeType recommends assigning roles before choosing families: a more expressive face can handle headings while a quieter, highly legible face handles body copy. It recommends visible contrast, balance, hierarchy, and real-content testing. Two families are usually enough; a third should earn a separate role such as code or tabular data.

## Decision for SKY

Replace the current Inter + Space Grotesk pairing. Use IBM Plex Sans as the workhorse for interface/body text because it has a broad weight range and clear technical-human character. Use Newsreader for display headings and research titles so the public site and Paper Desk carry an editorial research voice instead of a generic geometric-SaaS voice. Use IBM Plex Mono only for compact labels, dates, source tags, and numeric/data contexts where a distinct utility role helps scanning.

Keep the system restrained: body/interface = IBM Plex Sans; display/research headings = Newsreader; metadata/data labels = IBM Plex Mono. Do not add a decorative fourth family. Test the pairing on the public homepage, auth screen, dashboard headings, Paper Desk, plans, and mobile layout.

## Sources

[1] https://www.925studios.co/blog/ai-slop-design-tells — discussion of Inter as a generic AI-design signal and the importance of deliberate typography decisions.
[2] https://typetype.org/blog/font-pairing-guide/ — role assignment, contrast, balance, hierarchy, two-family limit, and real-content testing.
[3] https://fonts.google.com/specimen/IBM+Plex+Sans — official Google Fonts specimen and weight range for IBM Plex Sans.
[4] https://fonts.google.com/specimen/Newsreader — official Google Fonts specimen and weight range for Newsreader.

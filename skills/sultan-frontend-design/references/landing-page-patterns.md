# Landing Page & Marketing Site Patterns

A landing page has one job per page: move the visitor toward one primary conversion action. Every section either builds the case for that action or removes a reason to hesitate — anything else is noise.

## Contents

- [Section architecture](#section-architecture)
- [Hero section](#hero-section)
- [Social proof](#social-proof)
- [Feature sections](#feature-sections)
- [Pricing](#pricing)
- [Final CTA and footer](#final-cta-and-footer)
- [Booking/travel and marketplace variants](#bookingtravel-and-marketplace-variants)

## Section architecture

Default order, adjusted by product: hero (value prop + primary CTA) → social proof/trust signal → core feature/benefit sections (2–4, not 10) → deeper proof (case study, testimonial, comparison) → pricing (if applicable) → objection handling/FAQ → final CTA → footer. State the actual section list for the specific product before building — don't default to this list mechanically if the product has a different natural narrative (e.g., a booking site's narrative is closer to "value prop → search/browse → featured listings → trust → CTA").

## Hero section

- One headline that states a specific, believable value proposition tied to this exact product — not a vague aspirational phrase applicable to any SaaS ("Streamline your workflow", "The future of X"). If the headline could be pasted onto a competitor's site unchanged, rewrite it.
- One primary CTA, visually dominant; a secondary CTA (if any) is clearly subordinate (outline/ghost, not a second filled button competing for attention).
- Hero visual (product screenshot, illustration, photography) should show the actual product or a concrete representation of the outcome — not abstract decorative shapes as the only visual content.
- A large hero headline needs to be large for a reason (the product's confidence level and the strength of the specific claim) — default-maximalist 96px headlines on a page with a weak or generic claim just look loud.

## Social proof

Use real-shaped proof: customer logos (grayscale, consistent sizing), a specific metric ("12,000 teams", not "thousands of teams"), or a named testimonial with a real-sounding name/role/company — never unattributed floating quote marks with no source. If no real proof exists yet (early-stage product), do not fabricate logos/testimonials — omit the section or use a founder-voiced statement instead.

## Feature sections

- Each feature section explains one capability with a specific mechanism or outcome, not a repeated three-word phrase + icon pattern with no differentiation between cards.
- Vary layout between sections (alternating image-left/image-right, a mix of full-width and grid sections) rather than stacking identical centered-icon-plus-heading blocks all the way down the page — visual monotony is a strong generic-AI tell even when each individual section is fine.
- Screenshots/mockups shown should look like the real product's actual UI (consistent with the design system established for the rest of the build), not a generic unrelated dashboard image.

## Pricing

- Highlight one recommended tier visually (border, slight elevation, "Most popular" label) — don't leave all tiers visually equal, which forces the user to do the comparison work alone.
- List what's included in concrete terms, not vague "everything you need."
- State billing period toggle (monthly/annual) clearly if applicable, with the savings made explicit.

## Final CTA and footer

- The final CTA section restates the value prop briefly and repeats the primary action — don't just end on the pricing table.
- Footer: organize links by real category (Product, Company, Resources, Legal), include the essentials (privacy, terms, contact) — don't pad with empty columns to look "complete."

## Booking/travel and marketplace variants

These product types diverge from the generic SaaS landing template:

- Lead with a functional search/filter entry point near the top (destination/dates, or category/location) rather than burying it below marketing copy — the user's primary job is often to start searching immediately, not to be persuaded first.
- Featured/curated listings carry real photography as the primary visual weight; UI chrome (cards, filters) should recede and let imagery communicate quality.
- Trust signals shift toward reviews, ratings, verified/security badges, and cancellation/guarantee policy — these are the actual objections a booking user has, not generic "why choose us" feature bullets.
- Price display conventions matter (per night vs. total, currency, taxes/fees disclosure) — be explicit and consistent site-wide.

## Self-check

- [ ] Headline is specific to this product, not a generic SaaS phrase.
- [ ] Exactly one primary CTA is visually dominant per section; secondary actions are subordinate.
- [ ] Social proof is either real-shaped and specific, or omitted rather than fabricated.
- [ ] Feature sections vary in layout, not one repeated block down the page.
- [ ] Section order matches this specific product's actual narrative, not a mechanical default.

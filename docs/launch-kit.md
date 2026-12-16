# RentMagnify launch kit (drafts)

Drafts for you to edit and send yourself. Nothing here has been posted.

---

## 1. Message to friends (send before any public launch)

Goal: 20–50 real submissions so the map isn't empty when strangers arrive.

> Hey! I built a free site where NYC renters anonymously share what they pay, so everyone can see what a fair rent looks like. No ads, no account, takes about a minute.
>
> Could you add your rent? Even just your building or cross streets plus the price helps a ton: https://rentmagnify.com/submit
>
> And if you know anyone apartment hunting or about to renew, send it their way 🙏

Shorter version for group chats:

> Building a free, anonymous NYC rent map. Would mean a lot if you added yours (1 min, no signup): https://rentmagnify.com/submit

---

## 2. Reddit launch posts

**Before posting:** read each subreddit's rules and recent posts. Several NYC subs restrict self-promotion or have weekly threads for it. If unsure, message the mods first and ask if a post is OK. Post from your own account, say plainly that you built it, and stay in the comments to answer questions. Space the posts out over a few days rather than posting everywhere at once.

### r/NYCapartments

**Title:** I built a free, anonymous map of what NYC renters actually pay. Would love feedback

> Apartment hunting here made me realize how hard it is to know what's a *fair* price, since listings show asking rents and nobody talks about what they actually pay.
>
> So I built RentMagnify: https://rentmagnify.com
>
> - Map of real rents shared anonymously by renters
> - Filters for price, bedrooms, W/D, pets, etc.
> - A negotiation helper for renewals and new leases
> - An affordability checker
>
> No ads, no account, nothing sold. It's early, so the map is thin. If you're willing to add your rent (anonymously, about 1 min), it directly makes the map more useful for the next person: https://rentmagnify.com/submit
>
> I'd really like to hear what's missing or confusing.

### r/AskNYC

**Title:** How do you figure out if a rent is fair? (Built a tool for this, looking for input)

> Lead with the question, mention the site once, and ask what data people would actually want, e.g. "by building? by block? broker fee or not?" Discussion-style posts usually land better here than announcements.

### r/NYC

> Most likely to need mod approval. Save this one until the map has some data and you can share an interesting finding, e.g. "the median 1BR people reported in Astoria vs. Bushwick".

---

## 3. Public data to seed the map: candidates

**Verify each source's license or terms before using it, and label it on the map as "public data", not as a renter submission.** I have not checked these terms yet.

| Source | What it has | Likely fit |
|---|---|---|
| U.S. Census ACS (median gross rent by tract) | Area-level medians, public domain | Neighborhood context / shading, not dots |
| HUD Fair Market Rents | Metro/ZIP-level benchmark rents, public domain | Affordability checker benchmarks |
| NYC Rent Guidelines Board reports | Rent-stabilized increase rates, market studies | Negotiation tool (renewal increases) |
| NYC Open Data | Building and housing datasets | Building info, not rents |
| StreetEasy Data Dashboard / Zillow ZORI | Asking-rent indexes by area | Check terms closely. Often allowed only with attribution, or restricted |

Area-level public data works best as **neighborhood averages or shading**, not fake individual dots. That keeps the map honest.

---

## 4. Suggested order

1. Turn on analytics (see the summary in chat) so you can measure.
2. Send the friends message and aim for 20–50 submissions.
3. Post in r/NYCapartments, then r/AskNYC a few days later.
4. Use the first findings in the data to post in r/NYC and pitch local newsletters.

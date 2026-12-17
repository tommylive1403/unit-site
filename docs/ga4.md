# Google Analytics 4 — public website only

Measurement ID: `G-R63NLYKBR5`.

## Before merging/deploying

In [Google Analytics](https://analytics.google.com/analytics/web/), select the matching property:

- Admin → Data streams → select the web stream → turn **Enhanced measurement off**, including form interactions, outbound clicks, URL/history page views and site search. The site sends its own allowlisted events.
- Confirm the Google tag has no additional destinations, advertising tags, automatic user-provided data collection or cross-domain measurement. Do not install another GA4 tag on this site or on private pages.
- Enable email redaction in Redact data, and configure URL-parameter redaction for any known sensitive parameter names. Redaction is a supplementary safeguard, not a substitute for keeping personal data out of URLs.
- Disable Google signals, advertising personalization and granular location/device data collection as appropriate, and select the shortest appropriate data retention (e.g. two months). The site itself also denies all advertising consent.
- Verify the privacy notice and the consent wording against the actual Google Analytics configuration and applicable obligations.

## Implementation

- Basic consent mode: the Google script is fetched only after an affirmative choice, and only on HTTPS production hosts `sobaki-shukaki.army` / `www.sobaki-shukaki.army`, at the exact public paths for home and donations. No previews, localhost or private routes send real GA data. A same-site referrer from a nonpublic route also suppresses tag loading.
- Choice is stored locally, not sent as an identifier. Refusal and acceptance are equally prominent; a footer button allows the choice to be changed. Withdrawal sets Google's per-ID opt-out switch, updates consent to denied if the tag was configured, deletes the normal GA cookies for this property/site and suppresses all subsequent site events. Already transmitted data cannot be recalled. Consent is synchronized when storage is available.
- The Google tag receives fixed canonical page titles/locations, restricted public referrer values, and fixed event names only. No contact fields, copied values, full referral URLs or arbitrary custom parameters are passed. This does not make GA anonymous: Google receives standard browser/network and analytics identifiers after consent. The Google tag is third-party JavaScript; stream settings and actual network payloads still need to be checked before production rollout. This implementation does not preserve arbitrary UTM values.
- GA cookies have a 30-day lifetime without automatic extension. No Google Signals or advertising consent. Local diagnostic mode `?analytics_debug=1` on localhost only logs event names and counts; never sends Google requests.

| Event | Meaning |
| --- | --- |
| page_view | One public page view following consent (a new consent period may start a new view) |
| donation_page_click | Click from home to donation page |
| payment_link_click | Click on a Monobank jar link; not a verified donation |
| copy_click | Click on a copy button; not proof of clipboard success |
| navigation_click | Public menu link |
| social_click | Social link click |
| media_click | Press article link click |
| gallery_open | Successful opening of a photo dialog |
| generate_lead | Formspree returned HTTP success and JSON ok=true; no form fields |

## Acceptance after deployment

1. Open the live site in a private window, DevTools → Network. Before consent and after declining, filter for `googletagmanager`, `google-analytics`, and `/g/collect`: none should be initiated by this integration.
2. Accept. Check GA4 Reports → Realtime for public page views and event names. Inspect payloads: no private path, query/fragment, contact details or payment credentials. On the donation page test links without making a payment.
3. Withdraw consent via footer. New events should stop and GA cookies should be removed. Reload, check that Google does not load. Repeat in a fresh window. Verify across home/donations and typical mobile widths.
4. Check the protected route without entering confidential information: no Google tag or GA requests. No need to submit a real contact form for local tests.
5. Mark `generate_lead` and optionally `payment_link_click` as key events in Admin → Events. The latter counts intent only, not actual money received. Verify events in Realtime, then standard reports.

Official documentation:
- https://developers.google.com/tag-platform/security/concepts/consent-mode
- https://developers.google.com/tag-platform/security/guides/privacy
- https://developers.google.com/analytics/devguides/collection/ga4/reference/config
- https://support.google.com/analytics/answer/13544947

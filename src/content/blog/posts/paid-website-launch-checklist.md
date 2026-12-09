While a site is free, a broken page is annoying. Once it charges for something, the same broken page costs you sales. A buyer who can't finish checkout, or who clicks a refund policy link and lands on a 404, usually leaves instead of emailing you to ask why.

This checklist is for the day before you switch on payments, or before you launch a paid site. It covers the technical basics (is the site up, is HTTPS working, when does the domain expire) and the parts buyers actually touch: checkout, policy pages, confirmation emails and the layout on a phone. Each item links to a free tool or a guide that helps you check it.

## The pre-launch checklist at a glance

| Check | What "pass" looks like | Tool or method |
| --- | --- | --- |
| Uptime | The server answers on every version of your address | [Website down checker](/tools/website-down-checker) |
| HTTPS and SSL | A valid certificate for the exact domain, with auto-renewal on | [SSL checker](/tools/ssl-checker) |
| Domain expiry | Renewal date known, auto-renew on, a card that still works | [Domain expiry checker](/tools/domain-expiry-checker) |
| Checkout | A full test purchase, confirmation page and access or download | Your payment provider's test mode |
| Policy pages | Refund policy, terms and privacy each return 200 | Click every footer and checkout link |
| Emails | Receipts, login links and download emails arrive in the inbox | Send each one to a real mailbox |
| Sitemap and robots | Sitemap lists the right pages and robots.txt doesn't block them | Search Console |
| Mobile layout | Readable, tappable and no sideways scroll at 360px | Browser device toolbar or a real phone |

## 1. Make sure the site is up on every address

Your site can be reachable at `https://example.com`, `https://www.example.com`, `http://example.com` and `http://www.example.com`. Buyers and ads can land on any of them. Check all four, and confirm that the plain HTTP and `www` versions redirect to your main HTTPS address in one hop, not through a chain.

The [website down checker](/tools/website-down-checker) shows whether the server answers, which status code it returns, how long it takes and where it redirects. If it reports that the site is up with a warning, such as HTTPS not working, treat that as a launch blocker. Visitors will see a browser warning before they see your product. For a list of common causes, see [why is my website down?](/blog/why-is-my-website-down)

## 2. Check the SSL certificate visitors actually get

Run the [SSL checker](/tools/ssl-checker) on your domain and on `www`. Look for three things:

- **The certificate covers the exact hostname.** A certificate for `example.com` doesn't always include `www.example.com`, and the other way round.
- **It's trusted and complete.** A missing intermediate certificate works in some browsers and fails in others.
- **There's enough time left, and renewal is automatic.** Most hosts renew free certificates for you, but that can stop quietly after a DNS or hosting change.

An expired certificate turns a paying visitor away at the door. [SSL certificate expired? How to fix it](/blog/ssl-certificate-expired) walks through the fix.

## 3. Check when your domain expires

The [domain expiry checker](/tools/domain-expiry-checker) reads the expiry date from the registry. Confirm it's more than a few weeks away, that auto-renew is switched on, and that the card or payment method on the registrar account is still valid. Also check which email address the registrar has on file, because renewal reminders go there. [What happens when a domain expires](/blog/what-happens-when-a-domain-expires) shows how quickly a lapsed domain takes your site and email down.

## 4. Buy from yourself once, end to end

Don't stop at "the checkout page loads". Go through the whole purchase the way a buyer would, using your payment provider's test mode:

1. Open the pricing or product page and click buy.
2. Check the checkout shows your brand name, logo and the right price, and that it isn't still marked as test mode once you go live.
3. Complete the test payment and land on your confirmation or thank-you page.
4. Confirm the buyer gets what they paid for: an account upgrade, a download or access to the product.
5. Check the payment appears in your provider's dashboard and on your side of the site.

If your checkout offers guest purchase as well as accounts, test both. They often take different paths through your code.

> **Tip:** After you switch your payment provider to live mode, open the checkout once more and look at it without paying. It's the quickest way to catch a checkout that's still in test mode or still using test product settings.

## 5. Open every policy page, including the ones you don't link to

Paid sites need a refund policy, terms of service and a privacy policy that people can actually reach. You usually link to them in the footer, but your payment provider can link to them too. Many providers let you set a refund policy or terms URL on your checkout, and that URL is easy to forget when you rename or move a page.

A real example: [an ALEKS math placement test prep site](https://aleksmath.com/) recently switched from free to paid. Before launch, someone opened the refund policy link that its payment provider showed at checkout, and it returned a 404. The page was added before payments went live, so buyers never saw the broken link.

Check each policy page three ways:

- Click it in your footer.
- Open the links your payment provider uses in its checkout and receipts.
- Paste the URL straight into the browser, and confirm it returns the page, not a 404 or a redirect to the homepage.

Make sure the policy text matches what you actually offer: the refund window, how to ask for a refund and how to contact you.

## 6. Check that transactional emails arrive

Payment receipts, account confirmations, password resets and download links are part of the product once someone has paid. Send each one to a real mailbox, and check spam and promotions folders too. If emails land in spam, check your domain's SPF, DKIM and DMARC records, which tell receiving mail servers that your email service is allowed to send for your domain. Also read the email itself: does it show your brand name, the right support address and a working link?

## 7. Check the sitemap and robots.txt

Your sitemap tells search engines which pages exist. Before launch:

- Open `/sitemap.xml` and confirm it lists your main pages, including the new pricing and policy pages.
- Make sure it doesn't list private pages such as account dashboards, checkout success pages or download links.
- Open `/robots.txt` and confirm it doesn't block pages you want found.
- Submit the sitemap in Google Search Console if you haven't already.

## 8. Test the layout on a small phone

A large share of buyers will pay on a phone. Open your pricing page, checkout, confirmation page and policy pages at a 360px-wide screen. Look for text that runs off the edge, buttons that are hard to tap, and forms whose placeholders or labels are cut off. Also switch between light and dark mode if your site has both, and check that error messages are readable.

## 9. After launch: keep watching

The checklist gets you to launch day. After that, the same checks need to keep running, because certificates expire, domains lapse and checkouts break after updates. [Websites With Punch](/uptime-monitoring) monitors uptime and tracks [SSL certificate](/ssl-certificate-monitoring) and [domain expiry](/domain-expiry-monitoring) dates for every site you add, and emails you when a site goes down or a renewal is 30, 7 or 1 days away. For ongoing upkeep after launch, use the [website maintenance checklist for client sites](/blog/website-maintenance-checklist).

## Launch day, in short

Before you take your first payment, make sure the site answers on every address, HTTPS works without warnings, the domain won't expire soon, a full test purchase works, every policy page opens, the emails arrive, search engines can find your pages and it all looks right on a phone. None of these take long to check, and each one is much cheaper to fix before launch than after a buyer finds it.

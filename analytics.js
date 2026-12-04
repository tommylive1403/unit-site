/* Local-only diagnostics. No network, persistent storage or identifiers. */
(() => {
  "use strict";
  if (!['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return;
  const page = ['/','/index.html','/static-site.html'].includes(location.pathname) ? 'home' :
    ['/donaty/','/donaty','/donaty/index.html'].includes(location.pathname) ? 'donaty' : null;
  if (!page || new URLSearchParams(location.search).get('analytics_debug') !== '1') return;
  const counts = Object.create(null);
  const record = name => {
    counts[name] = (counts[name] || 0) + 1;
    console.info('[analytics debug]', page, name, counts[name]);
  };
  record('page_view');
  document.addEventListener('click', event => {
    const element = event.target instanceof Element ? event.target : null;
    if (!element) return;
    if (element.closest('button.copy[data-copy]')) { record('copy_click'); return; }
    const link = element.closest('a[href]');
    if (!link) return;
    if (link.closest('.nav')) { record('navigation_click'); return; }
    if (link.closest('.socialRow')) { record('social_click'); return; }
    if (link.closest('.mediaRail')) { record('media_click'); return; }
    if (link.closest('.payCard') || link.closest('#donationsList')) record('payment_link_click');
  });
})();

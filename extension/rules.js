// Allow only the bare domain or www. Keep the list explicit so lookalike
// hosts, internal subdomains, and arbitrary google.* names cannot match.
// Based on Chromium's Google country domains, excluding non-search services.
const suffixes = new Set(
  `
  ac ad ae af ag al am as at aw az ba be bf bg bi bj bm bn bo bs bt by ca
  cat cc cd cf cg ch ci cl cm cn co co.ao co.bw co.ck co.cr co.gy co.hu co.id
  co.il co.im co.in co.je co.jp co.ke co.kr co.ls co.ma co.mz co.nz co.rs co.th
  co.tz co.ug co.uk co.uz co.ve co.vi co.za co.zm co.zw com com.af com.ag com.ai
  com.ar com.au com.bd com.bh com.bi com.bn com.bo com.br com.by com.bz com.cn
  com.co com.cu com.cy com.do com.dz com.ec com.eg com.er com.et com.fj com.ge
  com.gh com.gi com.gp com.gr com.gt com.gy com.hk com.ht com.iq com.jm com.jo
  com.kh com.kw com.kz com.lb com.lv com.ly com.mm com.mt com.mx com.my com.na
  com.nc com.nf com.ng com.ni com.np com.nr com.om com.pa com.pe com.pg com.ph
  com.pk com.pl com.pr com.ps com.pt com.py com.qa com.ru com.sa com.sb com.sg
  com.sl com.sv com.tj com.tm com.tn com.tr com.tw com.ua com.uy com.vc com.ve
  com.vn cv cz de dj dk dm do dz ec ee es eu fi fm fr ga gd ge gf gg gl gm gp
  gr gw gy hk hn hr ht hu ie im in io iq is it it.ao je jo jp kg ki km kr kz
  la li lk lt lu lv ma md me mg mh mk ml mn mr ms mu mv mw mx ne ng nl no nr
  nu pf ph pk pl pn ps pt qa re ro rs ru rw sc se sg sh si sk sl sm sn so sr
  st sz td tg tk tl tm tn to tt tw ua us uz vg vn vu ws yt
`
    .trim()
    .split(/\s+/),
);

export function isGoogleSearch(raw) {
  let url;
  try {
    url = new URL(raw);
  } catch {
    return false;
  }
  if (!['https:', 'http:'].includes(url.protocol) || url.port || url.username || url.password)
    return false;
  const host = url.hostname.replace(/^www\./, '');
  return (
    host.startsWith('google.') &&
    suffixes.has(host.slice(7)) &&
    (url.pathname === '/search' || url.pathname === '/search/') &&
    url.searchParams.getAll('q').some(q => q.trim().length > 0)
  );
}

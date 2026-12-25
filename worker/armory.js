// Worker route (see worker/index.js): GET /api/armory?name=Name&surname=Surname&region=us|eu|kr|tw|any
// Looks up a WoW Forever character on Blizzard's profile API (namespace profile-forever-{region})
// and returns its race, class, level, equipped gear and talents for the Quick Sim page.
// Needs two secrets in the Worker's settings (Variables and Secrets): BNET_ID and BNET_SECRET
// (a Battle.net developer client, client-credentials flow). Nothing is stored.
const REGIONS = ['us', 'eu', 'kr', 'tw'];
const ROLL_RANGES = [[12688, 12691], [12718, 12761], [12905, 12920], [12945, 12989], [12992, 13041], [13044, 13064], [13084, 13109], [13138, 13172], [13177, 13182], [13188, 13205], [13777, 13784]];
const isRoll = (id) => ROLL_RANGES.some(([a, b]) => id >= a && id <= b);
let token = null, tokenUntil = 0;

const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, OPTIONS' };
const json = (body, status = 200, extra = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors, ...extra } });

async function getToken(env) {
  if (token && Date.now() < tokenUntil) return token;
  const r = await fetch('https://oauth.battle.net/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + btoa(env.BNET_ID + ':' + env.BNET_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials',
  });
  if (!r.ok) throw new Error('token ' + r.status);
  const j = await r.json();
  token = j.access_token;
  tokenUntil = Date.now() + Math.max(60, (j.expires_in || 3600) - 300) * 1000;
  return token;
}

async function api(region, path, tok) {
  const sep = path.includes('?') ? '&' : '?';
  const r = await fetch(`https://${region}.api.blizzard.com${path}${sep}namespace=profile-forever-${region}&locale=en_US`, {
    headers: { Authorization: 'Bearer ' + tok },
  });
  if (r.status === 404) return null;
  if (!r.ok) throw new Error(`${path} ${r.status}`);
  return r.json();
}

function gear(eq) {
  return ((eq && eq.equipped_items) || []).map((it) => {
    const perm = (it.enchantments || []).find((e) => !e.enchantment_slot || e.enchantment_slot.type === 'PERMANENT' || e.enchantment_slot.id === 0);
    const bonus = (it.bonus_list || []).find(isRoll);
    return {
      slot: it.slot && it.slot.type,
      id: it.item && it.item.id,
      name: it.name,
      enchant: perm ? perm.enchantment_id || 0 : 0,
      suffix: bonus || (it.random_enchantment && it.random_enchantment.id) || 0,
    };
  }).filter((x) => x.id);
}

function talents(sp) {
  const groups = (sp && sp.specialization_groups) || [];
  const g = groups.find((x) => x.is_active) || groups[0];
  const specs = (g && g.specializations) || (sp && sp.specializations) || [];
  return specs.map((s) => ({
    tree: s.specialization_name || (s.specialization && s.specialization.name) || '',
    talents: (s.talents || []).map((t) => ({
      name: (t.spell_tooltip && t.spell_tooltip.spell && t.spell_tooltip.spell.name) || (t.talent && t.talent.name) || '',
      rank: t.talent_rank || t.rank || 0,
    })),
  }));
}

export function armoryOptions() {
  return new Response(null, { status: 204, headers: { ...cors, 'Access-Control-Max-Age': '86400' } });
}

export async function armory(request, env, ctx) {
  const waitUntil = (p) => ctx.waitUntil(p);
  const u = new URL(request.url);
  const clean = (s) => (s || '').trim();
  const name = clean(u.searchParams.get('name')), surname = clean(u.searchParams.get('surname'));
  const region = (u.searchParams.get('region') || 'any').toLowerCase();
  const ok = (s) => /^[\p{L}'-]{2,24}$/u.test(s);
  if (!ok(name) || !ok(surname)) return json({ error: 'bad_name', message: 'Type the first name and the surname, letters only.' }, 400);
  if (region !== 'any' && !REGIONS.includes(region)) return json({ error: 'bad_region' }, 400);
  if (!env.BNET_ID || !env.BNET_SECRET) return json({ error: 'not_configured', message: 'The character lookup is not set up yet.' }, 503);

  const cache = caches.default;
  const key = new Request(`https://armory-cache/${region}/${encodeURIComponent((name + '-' + surname).toLowerCase())}`);
  const hit = await cache.match(key);
  if (hit) { const h = new Headers(hit.headers); for (const k in cors) h.set(k, cors[k]); return new Response(hit.body, { status: hit.status, headers: h }); }

  let tok;
  try { tok = await getToken(env); } catch (e) { return json({ error: 'token', message: 'Blizzard refused the lookup key.' }, 502); }
  const slug = encodeURIComponent((name + '-' + surname).toLowerCase());
  const tries = region === 'any' ? REGIONS : [region];
  try {
    for (const rg of tries) {
      const p = await api(rg, `/profile/wow/character/${slug}`, tok);
      if (!p) continue;
      const [eq, sp] = await Promise.all([
        api(rg, `/profile/wow/character/${slug}/equipment`, tok).catch(() => null),
        api(rg, `/profile/wow/character/${slug}/specializations`, tok).catch(() => null),
      ]);
      const body = {
        region: rg,
        name: p.name, surname: p.surname || surname, level: p.level,
        race: p.race && p.race.name, raceId: p.race && p.race.id,
        cls: p.character_class && p.character_class.name,
        faction: p.faction && p.faction.type,
        gear: gear(eq),
        trees: talents(sp),
      };
      const res = json(body, 200, { 'Cache-Control': 'public, max-age=600' });
      waitUntil(cache.put(key, res.clone()));
      return res;
    }
  } catch (e) {
    return json({ error: 'upstream', message: 'Blizzard\'s armory did not answer. Try again in a minute.' }, 502);
  }
  const miss = json({ error: 'not_found', message: 'Blizzard has no character by that name. The armory lists characters from level 10, after they log out.' }, 404, { 'Cache-Control': 'public, max-age=120' });
  waitUntil(cache.put(key, miss.clone()));
  return miss;
}

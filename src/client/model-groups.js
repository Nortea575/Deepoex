// Pure display grouping for the composer model menu. No dependencies or side effects.

/** Providers whose models carry a vendor suffix after the last " · ". */
export const MAGPIE_PROVIDERS = Object.freeze([
  'magpie', 'magpie-responses', 'magpie-anthropic', 'magpie-gemini',
]);

/**
 * Read the vendor label from a model's display name: the trimmed text after its
 * last " · " separator. Missing or empty suffixes return null (the other bucket);
 * every non-empty suffix, including "__other__", is a real label of its own.
 */
export function vendorOf(name) {
  const at = name.lastIndexOf(' · ');
  const suffix = at < 0 ? '' : name.slice(at + 3).trim();
  return suffix === '' ? null : suffix;
}

function isSubsequence(haystack, needle) {
  let at = 0;
  for (let i = 0; i < haystack.length && at < needle.length; i++) {
    if (haystack[i] === needle[at]) at++;
  }
  return at === needle.length;
}

/** Case-insensitive ordered-subsequence match over the model's full name or its id. */
export function matchesModel(model, query) {
  const needle = String(query).trim().toLowerCase();
  if (needle === '') return true;
  return isSubsequence(model.name.toLowerCase(), needle) || isSubsequence(model.id.toLowerCase(), needle);
}

/** Magpie route groups are exposed as ordinary models whose id starts with "group/". */
export const MAGPIE_ROUTE_GROUP_PREFIX = 'group/';

/** Whether a catalog model is a Magpie route group entry (not a plain provider model). */
export function isMagpieRouteGroup(model) {
  return typeof model?.id === 'string' && model.id.startsWith(MAGPIE_ROUTE_GROUP_PREFIX);
}

/**
 * Collect only route-group models for the read-only mode. Each choice keeps
 * the original provider id so selection still uses the provider's own model
 * and reasoning metadata. Query matching is the same ordered subsequence over
 * the full model name or id as the regular menu; provider order follows the
 * same account/official-first ordering as the ordinary provider list.
 */
export function routeGroupChoices(groups, query = '') {
  const choices = [];
  for (const provider of orderProviders(groups)) {
    for (const model of provider.models ?? []) {
      if (!isMagpieRouteGroup(model) || !matchesModel(model, query)) continue;
      choices.push({ providerId: provider.id, model });
    }
  }
  return choices;
}

/** Account and official providers lead; every other provider keeps its catalog order. */
export function orderProviders(groups) {
  const rank = id => id === 'deepseek-account' ? 0 : id === 'deepseek-official' ? 1 : 2;
  return groups
    .map((group, index) => ({ group, index }))
    .sort((a, b) => rank(a.group.id) - rank(b.group.id) || a.index - b.index)
    .map(({ group }) => group);
}

function vendorBuckets(models, query) {
  const buckets = new Map();
  for (const model of models) {
    const key = vendorOf(model.name);
    let bucket = buckets.get(key);
    if (bucket === undefined) {
      bucket = { id: key, other: key === null, label: key, models: [], count: 0 };
      buckets.set(key, bucket);
    }
    if (matchesModel(model, query)) {
      bucket.models.push(model);
      bucket.count += 1;
    }
  }
  const visible = [...buckets.values()].filter(bucket => bucket.count > 0);
  // The missing-suffix bucket (id null) always sorts last; real buckets keep first-appearance order.
  return [...visible.filter(bucket => !bucket.other), ...visible.filter(bucket => bucket.other)];
}

/**
 * Derive the drill-down display structure from the catalog. Provider ids, model
 * objects and catalog order are never rewritten; filtering only drops entries.
 *
 * @param {readonly {id: string, name: string, models: readonly object[]}[]} groups
 * @param {string} [query]
 * @returns {{id: string, name: string, grouped: boolean, vendors: object[], models: object[]}[]}
 *   Providers in display order. Every Magpie route is `grouped: true` whenever
 *   it has a matching model, even when it only has one vendor bucket: the
 *   group list shows clickable vendor entries and never its model rows. Other
 *   providers are `grouped: false` with an empty `vendors` array, so their
 *   models stay flat. For grouped providers `models` is the vendor-ordered
 *   flattening; otherwise it is the provider's original model order. `vendors`
 *   contains only buckets with at least one matching model. A bucket carries
 *   `other: true` with `id: null` only for missing or empty suffixes; real
 *   suffixes (including "__other__") are ordinary buckets. Real buckets keep
 *   first-appearance order and the other bucket always sorts last.
 */
export function buildGroupedProviders(groups, query = '') {
  const ordered = orderProviders(groups);
  const result = [];
  for (const group of ordered) {
    const isMagpie = MAGPIE_PROVIDERS.includes(group.id);
    const filtered = group.models.filter(model => matchesModel(model, query));
    if (filtered.length === 0) continue;
    if (!isMagpie) {
      result.push({ id: group.id, name: group.name, grouped: false, vendors: [], models: filtered });
      continue;
    }
    const vendors = vendorBuckets(group.models, query);
    result.push({
      id: group.id, name: group.name, grouped: true, vendors,
      models: vendors.flatMap(vendor => vendor.models),
    });
  }
  return result;
}

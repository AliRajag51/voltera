const SHOWN = 4;
// The picks rotate among this many of the nearest prices.
const NEAREST = 8;

function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const canBuy = (variant) =>
  variant.price > 0 &&
  variant.inStock !== false &&
  (variant.stock == null || variant.stock > 0);

/**
 * What the cart offers beside itself. With `remaining` dollars left to free
 * shipping, only products whose price covers that, picked at random from the
 * nearest prices. If too few do, the dearest others fill the gap. With an empty
 * cart (or free shipping reached, `remaining` 0), any products at random.
 *
 * Returns { picks: [{ product, variant }], reaches } where `reaches` says
 * every pick covers what is left.
 */
export function pickSuggestions(products, inCart, remaining) {
  const options = products
    .filter((product) => product.active !== false && !inCart.has(product.slug))
    .map((product) => ({ product, variants: (product.variants || []).filter(canBuy) }))
    .filter(({ variants }) => variants.length);

  if (!(remaining > 0)) {
    const picks = shuffle(options)
      .slice(0, SHOWN)
      .map(({ product, variants }) => {
        const usual = product.variants[product.defaultVariant];
        return { product, variant: variants.includes(usual) ? usual : variants[0] };
      });
    return { picks, reaches: false };
  }

  const left = Math.round(remaining * 100);
  const cents = (variant) => Math.round(variant.price * 100);
  const reaching = [];
  const short = [];
  for (const { product, variants } of options) {
    const byPrice = [...variants].sort((a, b) => a.price - b.price);
    const enough = byPrice.find((variant) => cents(variant) >= left);
    if (enough) reaching.push({ product, variant: enough });
    else short.push({ product, variant: byPrice.at(-1) });
  }

  reaching.sort((a, b) => a.variant.price - b.variant.price);
  short.sort((a, b) => b.variant.price - a.variant.price);

  const picks = shuffle(reaching.slice(0, NEAREST))
    .slice(0, SHOWN)
    .sort((a, b) => a.variant.price - b.variant.price);
  const reaches = picks.length > 0 && picks.length === Math.min(SHOWN, options.length);
  return { picks: [...picks, ...short.slice(0, SHOWN - picks.length)], reaches };
}

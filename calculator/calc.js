// Works in the browser (window.ShopifyCalc) and in Node (module.exports).
(function (root) {
  // Rates are percentages of sales. Sources: data/facts.csv
  const PLANS = [
    { name: 'Basic', yearly: 29, monthly: 39, card: 2.9, thirdParty: 2 },
    { name: 'Grow', yearly: 79, monthly: 105, card: 2.7, thirdParty: 1 },
    { name: 'Advanced', yearly: 299, monthly: 399, card: 2.5, thirdParty: 0.6 },
  ];
  const PER_ORDER = 0.3;

  function costs({ sales, order, billing, payments, prices }) {
    const orders = order > 0 ? sales / order : 0;
    return PLANS.map((p, i) => {
      const plan = prices ? prices[i] : p[billing];
      const fees = payments === 'shopify'
        ? (sales * p.card) / 100 + orders * PER_ORDER
        : (sales * p.thirdParty) / 100;
      return { name: p.name, plan, fees, total: plan + fees };
    });
  }

  const api = { PLANS, costs };
  if (typeof module !== 'undefined') module.exports = api;
  else root.ShopifyCalc = api;
})(this);

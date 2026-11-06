// Recommendation constraints use only evidence exported from the product source
export function recommend(products, answers) {
  if (answers.concern === 'pain') return [];
  const constraints = ['purpose', 'shoe', 'concern', 'cushion', 'activity']
    .filter(k => answers[k] && answers[k] !== 'any')
    .map(k => `${k}:${answers[k]}`);
  if (!constraints.length) return [];
  return products.filter(p => p.recommendation.eligible && constraints.every(k => p.recommendation.evidence[k]))
    .map(p => ({ product: p, reasons: [...new Set(constraints.map(k => {
      const label = {purpose:'선택한 용도와 일치',shoe:'확인된 신발 용도',concern:'관심 기능에 대한 설명',cushion:'확인된 쿠션 특성',activity:'확인된 활동 용도'}[k.split(':')[0]];
      return `${label}: ${p.recommendation.evidence[k].quote}`;
    }))] }))
    .slice(0, 3);
}

// Preserve exact matching first; disclose every unverified preference on fallback
export function recommendClosest(products, answers) {
  if (!Array.isArray(products) || !products.length || products.some(p => !p?.id || !p.url || !p.image || !p.recommendation?.evidence)) {
    throw new Error('상품 데이터가 올바르지 않습니다');
  }
  if (answers.concern === 'pain') return [];
  const labels = {purpose:'사용 목적', shoe:'신발 종류', concern:'중요 기능', cushion:'중요 기능', activity:'활동 용도'};
  const constraints = Object.keys(labels).filter(k => answers[k] && answers[k] !== 'any').map(k => `${k}:${answers[k]}`);
  const exact = recommend(products, answers);
  if (exact.length) return exact.map(r => ({...r, exact:true, unmatched:[]}));
  const candidates = products.filter(p => p.recommendation.eligible && Object.values(p.recommendation.evidence).some(e => e.quote));
  if (!candidates.length) throw new Error('추천 가능한 상품 데이터가 없습니다');
  return candidates.map(product => {
    const evidence = product.recommendation.evidence;
    const matched = constraints.filter(k => evidence[k]?.quote);
    const unmatched = constraints.filter(k => !evidence[k]?.quote);
    const reasons = matched.map(k => `${labels[k.split(':')[0]]} 일치: ${evidence[k].quote}`);
    if (!matched.length) {
      const general = Object.values(evidence).find(e => e.quote);
      reasons.push(`확인된 제품 특징: ${general.quote}`);
    }
    reasons.push(...unmatched.map(k => `${labels[k.split(':')[0]]}: 선택한 조건과의 일치가 확인되지 않았습니다`));
    return {product, reasons, unmatched, exact:constraints.length === 0, score:matched.length};
  }).sort((a,b) => b.score - a.score).slice(0,3);
}

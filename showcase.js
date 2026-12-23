export const foodTypes = [
  ['Rice','<path d="M8 27c0-8 8-15 20-15s20 7 20 15H8Zm0 3c2 11 10 17 20 17s18-6 20-17"/><path d="m18 20 2-2m6 0 2-2m6 4 2-2"/>','Rice variety or seasoning','e.g. Brown rice, lightly seasoned'],
  ['Bread','<path d="M10 31c-4-4-2-12 4-16 7-5 25-5 32 1 5 4 5 12 0 16v11H10Z"/><path d="m20 18-3 9m13-11-3 9m13-8-3 9"/>','Bread type','e.g. Wholegrain rolls'],
  ['Vegetables','<path d="M23 31c-10 2-16-5-12-12 0-7 9-10 14-6 5-8 16-5 18 2 9 3 8 14-2 17H23Zm2 0-2 15h13l-3-15"/>','Vegetable mix','e.g. Roasted carrots and broccoli'],
  ['Fruit','<path d="M28 19c-15-10-23 2-19 15 3 13 12 17 19 12 8 5 17 0 20-13 4-14-8-23-20-14Zm0 0c0-8 2-12 8-15m-8 9c-7 0-10-3-12-8 7-1 12 2 14 7"/>','Fruit mix','e.g. Apples and oranges'],
  ['Pasta','<path d="M8 30c2 12 10 18 20 18s18-6 20-18H8Zm5-5c0-9 8-9 8 0s8 9 8 0 8-9 8 0 8 9 8 0"/><path d="M10 30h36"/>','Pasta and sauce','e.g. Penne with tomato sauce'],
  ['Sandwiches','<path d="m7 33 21-23 21 23H7Zm0 4h42l-4 7H11Zm2-2 8-2 8 3 9-3 13 2"/>','Filling','e.g. Cheese and cucumber'],
  ['Prepared Meals','<rect x="7" y="10" width="42" height="36" rx="6"/><path d="M29 10v36m0-19h20"/><circle cx="18" cy="27" r="6"/>','Meal contents','e.g. Chicken, rice and vegetables'],
  ['Dairy','<path d="M18 16 23 7h13l6 9v30H18V16Zm0 0h24m-19-9 5 9v30m0-30 8-9"/>','Dairy product','e.g. Sealed yogurt cups'],
  ['Salads','<path d="M7 29c3 13 11 19 21 19s18-6 21-19H7Zm4-1c-1-8 6-12 12-9 2-8 12-10 17-3 8 0 11 6 9 13"/><path d="m19 21 7 7m9-12-3 12"/>','Salad ingredients','e.g. Mixed greens and dressing'],
  ['Packaged Food','<rect x="14" y="10" width="28" height="36" rx="5"/><ellipse cx="28" cy="10" rx="14" ry="4"/><path d="M14 21h28m-28 15h28"/>','Package type','e.g. Sealed tins, individual packs']
];
const safe = v => String(v ?? '').replace(/[&<>"']/g,c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function categoryCards(value = '', detailValue = '') {
  const candidate = value === 'Prepared meals' ? 'Prepared Meals' : value;
  const selected = foodTypes.some(t => t[0] === candidate) ? candidate : '';
  return '<fieldset class="category-picker full"><legend>Food category</legend><div class="category-grid">' +
    foodTypes.map(([name,art]) => '<label class="category-option"><input type="radio" name="category" required value="' + safe(name) + '" ' + (selected === name ? 'checked' : '') + '>' +
      '<span class="category-tile"><svg viewBox="0 0 56 56" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">' + art + '</svg><strong>' + safe(name) + '</strong><i aria-hidden="true">✓</i></span></label>').join('') +
    '</div><label class="category-detail" ' + (selected ? '' : 'hidden') + '><span>' + safe(foodTypes.find(t => t[0] === selected)?.[2] || 'Food details') + '</span>' +
    '<input name="categoryDetail" value="' + safe(detailValue) + '" placeholder="' + safe(foodTypes.find(t => t[0] === selected)?.[3] || '') + '"></label></fieldset>';
}
export function updateCategory(input) {
  const fieldset = input.closest('.category-picker'), info = foodTypes.find(t => t[0] === input.value);
  if (!fieldset || !info) return;
  const detail = fieldset.querySelector('.category-detail');
  detail.hidden = false; detail.querySelector('span').textContent = info[2];
  const box = detail.querySelector('input'); box.placeholder = info[3]; box.value = '';
}
export function priority(deadline, now = Date.now()) {
  const ms = new Date(deadline).getTime() - now;
  if (!Number.isFinite(ms) || ms <= 0) return { level:'expired', label:'Pickup ended', text:'Pickup deadline passed', percent:0 };
  const mins = Math.ceil(ms / 60000), hours = Math.floor(mins / 60);
  return { level:ms > 10800000 ? 'green' : ms >= 3600000 ? 'orange' : 'red',
    label:ms > 10800000 ? 'Plenty of Time' : ms >= 3600000 ? 'Pickup Approaching' : 'Urgent Pickup',
    text:'Pickup in ' + (hours ? hours + 'h ' + (mins % 60) + 'm' : mins + ' minutes'),
    percent:Math.min(100, ms / 14400000 * 100) };
}
export function meter(deadline) {
  const p = priority(deadline);
  return '<div class="priority-meter ' + p.level + '" data-deadline="' + safe(deadline) + '"><div class="priority-label"><strong>' + p.label + '</strong><span>' + p.text + '</span></div>' +
    '<div class="priority-track"><i style="width:' + p.percent + '%"></i></div></div>';
}
const scenes = [
  '<path d="M14 61h112M31 60V35h75v25M25 35l12-16h62l14 16M42 19l-5 16m23-16-2 16m22-16 3 16m17-16 8 16"/><path d="M47 60V43h18v17m12-16h18v12H77Z"/>',
  '<rect x="36" y="12" width="69" height="52" rx="6"/><path d="M36 23h69m-58-5h3m5 0h3m-9 29c3-10 13-15 23-15s19 5 22 15H49Zm-5 7h55"/>',
  '<path d="M19 62h104M29 60V31l25-17 25 17v29M24 32l30-21 30 21m-43 28V40h20v20"/><circle cx="98" cy="34" r="12"/><path d="m106 43 13 13"/>',
  '<path d="M15 62h112M34 56l14-28 23 9 17 20M45 30l-9-9m9 9 13-8m13 15 19-10 19 5v20H85"/><circle cx="52" cy="18" r="8"/><path d="M92 27v-9h14l7 14"/>',
  '<path d="M20 61h102M37 60V37l22-15 22 15v23m-49-23 27-19 27 19M51 60V43h16v17"/><path d="M96 19c-7-9-19 2 0 14 19-12 7-23 0-14Z"/>'
];
export function journeySection() {
  const stages = [['Freshly prepared','A restaurant prepares fresh meals for service.'],['Listed for rescue','The donor lists surplus food on NourishRelay.'],['Discovered nearby','A shelter finds the donation and requests it.'],['Collected','A volunteer collects the packed meals.'],['Shared with care','Meals reach the community and support local impact.']];
  return '<section class="pattern journey-section"><div class="wrap"><div class="section-heading"><span class="eyebrow">FOOD RESCUE STORY</span><h2>The Journey of a Rescued Meal</h2><p>Follow a meal from the kitchen to the community.</p></div>' +
    '<div class="journey-stages"><svg class="journey-line" viewBox="0 0 1000 45" preserveAspectRatio="none" aria-hidden="true"><path d="M0 25 Q100 0 200 25 T400 25 T600 25 T800 25 T1000 25" pathLength="1"/></svg>' +
    stages.map(([title,desc],i) => '<article class="journey-stage"><div class="scene-art"><svg viewBox="0 0 140 76" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">' + scenes[i] + '</svg></div><span class="eyebrow">STAGE 0' + (i+1) + '</span><h3>' + title + '</h3><p>' + desc + '</p></article>').join('') +
    '</div></div></section>';
}
export function comparisonSection() {
  return '<section class="pattern compare-section"><div class="wrap"><div class="section-heading"><span class="eyebrow">THE TRANSFORMATION</span><h2>From Surplus to Second Chances</h2></div>' +
    '<div class="compare-frame" style="--split:50%"><img src="./public/images/rice.jpg" alt="A fresh plated meal before packing">' +
    '<img class="compare-after" src="./public/images/meal-banner.png" alt="Meals packed in containers for collection">' +
    '<span class="compare-label before">Before</span><span class="compare-label after">After</span>' +
    '<span class="compare-divider" aria-hidden="true"><b>↔</b></span><input class="compare-input" type="range" min="0" max="100" value="50" aria-label="Compare before and after meal packing"></div>' +
    '<p class="compare-caption">Slide to compare a plated meal with meals packed for collection. Donors share storage and pickup instructions with the receiving organization.</p></div></section>';
}
export function brandMark() {
  return '<svg class="brand-mark" viewBox="0 0 64 64" width="47" height="47" fill="none" aria-hidden="true">' +
    '<circle class="logo-plate" cx="32" cy="32" r="21" stroke="#285943" stroke-width="3.4" pathLength="1"/>' +
    '<path class="logo-heart" d="M32 42 21 32c-6-7 4-14 11-6 7-8 17-1 11 6Z" fill="#F4A261" stroke="#285943" stroke-width="2.3" stroke-linejoin="round"/>' +
    '<g class="logo-arrows" stroke="#285943" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M8 32A24 24 0 0 1 44 11M44 5v8l-8-1M56 32A24 24 0 0 1 20 53m0 6v-8l8 1"/></g></svg>';
}
export function modeSection() {
  return '<section class="pattern rescue-mode-section"><div class="wrap"><div class="section-heading"><span class="eyebrow">YOUR RESCUE MODE</span><h2>How would you like to help?</h2></div>' +
    '<div class="mode-box panel" id="rescue-mode"><div class="mode-switch"><button type="button" data-x-action="mode" data-id="donor" aria-pressed="true">I have food to donate</button>' +
    '<button type="button" data-x-action="mode" data-id="ngo" aria-pressed="false">I need food donations</button></div><div class="mode-content" aria-live="polite"></div></div></div></section>';
}

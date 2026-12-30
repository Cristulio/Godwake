// Run inside the page: where the notes are, how to point at one, and what an open note does wrong.
export const spots = () => {
  const seen = [];
  document.querySelectorAll('.tip-anchor').forEach((e, i) => {
    const target = e.getBoundingClientRect().width ? e : e.firstElementChild;
    target?.scrollIntoView({ block: 'nearest' });
    const box = target?.getBoundingClientRect();
    if (!box?.width || box.top < 0 || box.bottom > innerHeight) return;
    const at = [box.left + Math.min(box.width / 2, 60), box.top + Math.min(box.height / 2, 20)];
    const top = document.elementFromPoint(...at);
    if (top && e.contains(top)) seen.push({ i, name: (e.getAttribute('aria-label') ?? e.textContent).trim().replace(/\s+/g, ' ').slice(0, 40) });
  });
  return seen;
};

export const place = (i) => {
  const e = document.querySelectorAll('.tip-anchor')[i];
  const target = e.getBoundingClientRect().width ? e : e.firstElementChild;
  target.scrollIntoView({ block: 'nearest' });
  const box = target.getBoundingClientRect();
  return [box.left + Math.min(box.width / 2, 60), box.top + Math.min(box.height / 2, 20)];
};

/** Points at something and says what is wrong with its note. Outside the page. */
export async function readNote(page, i, from, timeout = 3000) {
  // Its own note: the one before may still be up.
  const open = () => page.waitForFunction((i) => document.querySelectorAll('.tip-anchor')[i]?.hasAttribute('aria-describedby') || document.querySelector('.foe-note'), i, { timeout }).catch(() => null);
  await page.mouse.move(...from);
  await page.mouse.move(...(await page.evaluate(place, i)));
  if (!(await open())) return null;
  const wrong = await page.evaluate(judge, i);
  return wrong[0] === 'no note' && (await open()) ? page.evaluate(judge, i) : wrong;
}

/** What the open note covers, and whether its words fit. */
export const judge = (i) => {
  const anchor = document.querySelectorAll('.tip-anchor')[i];
  const note = document.getElementById(anchor.getAttribute('aria-describedby')) ?? document.querySelector('.foe-note');
  if (!note) return ['no note'];
  const out = [];
  const box = note.getBoundingClientRect();
  if (note.scrollHeight > note.clientHeight + 1) out.push(`${note.scrollHeight - note.clientHeight}px of text don't fit`);
  if (box.left < 0 || box.top < 0 || box.right > innerWidth || box.bottom > innerHeight) out.push('the note leaves the window');
  for (const e of document.querySelectorAll('button:not(.place), .card, .tip-anchor, .place-sign, .cast-body, .cast-plate, .fight-plate, .fight-plan')) {
    if (e.contains(anchor) || anchor.contains(e) || note.contains(e)) continue;
    const r = e.getBoundingClientRect();
    const scroller = e.closest('.split-body, .open-body, .open-aside');
    const view = scroller?.getBoundingClientRect() ?? { top: 0, bottom: innerHeight };
    const w = Math.min(box.right, r.right) - Math.max(box.left, r.left);
    const h = Math.min(box.bottom, r.bottom, view.bottom) - Math.max(box.top, r.top, view.top);
    if (r.width && w > 2 && h > 2) { out.push(`covers "${e.textContent.trim().slice(0, 25)}"`); break; }
  }
  return out;
};

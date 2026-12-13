const root = new URL('../src/game/', import.meta.url).href;
const { CARDS, COLLECTIBLE } = await import(root + 'cards.js');
const { PRESET_DECKS, getDeckById } = await import(root + 'decks.js');
const E = await import(root + 'engine.js');
const AI = await import(root + 'ai.js');
console.log('cards', COLLECTIBLE.length);
const decks = [...PRESET_DECKS.map(d=>d.id),'curator'];
const res = {};
let totalTurns = 0, games = 0;
const t0 = Date.now();
for (const a of decks) for (const b of decks) {
  for (let g=0; g<6; g++) {
    const da = getDeckById(a), db = getDeckById(b);
    const st = E.createGame({ player:{name:'A', deck:da.cards, power:da.power, hp:30}, enemy:{name:'B', deck:db.cards, power:db.power, hp:30} });
    let steps=0;
    while(!st.over && st.turn < 80) {
      const me = st.active;
      const act = AI.planNextAction(st, me, 2);
      if (act) { if(!AI.applyAction(st, me, act)) { console.log('ILLEGAL', act); break; } }
      else E.endTurn(st);
      if (++steps > 3000) { console.log('STUCK'); break; }
    }
    games++; totalTurns += st.turn;
    const k = a+' vs '+b; res[k] ??= {A:0,B:0,D:0};
    res[k][st.winner==='player'?'A':st.winner==='enemy'?'B':'D']++;
  }
}
console.log('avg turns', (totalTurns/games).toFixed(1), 'ms/game', ((Date.now()-t0)/games).toFixed(0));
const wins = {}; for (const [k,v] of Object.entries(res)) { const [a,,b]=k.split(' '); wins[a]=(wins[a]||0)+v.A; wins[b]=(wins[b]||0)+v.B; }
console.log(wins);

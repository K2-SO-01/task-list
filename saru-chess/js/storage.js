// 進み具合の保存
// 3重の守り：①この端末（localStorage） ②Claudeアカウント（クラウド） ③復活の呪文（紙にメモできる短いコード）
(function () {
  const KEY = 'saruchess.v1';
  const CODE_CHARS = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // 見間違えやすい 0 O 1 I は使わない

  const empty = () => ({ done: {}, games: {}, epoch: 0, last: null });
  const tidy = (d) => {
    const o = d && typeof d === 'object' ? d : {};
    return {
      done: o.done && typeof o.done === 'object' ? Object.assign({}, o.done) : {},
      games: o.games && typeof o.games === 'object' ? JSON.parse(JSON.stringify(o.games)) : {},
      epoch: typeof o.epoch === 'number' ? o.epoch : 0,
      // 最後にクリアしたレッスン（「続きから」の目印）
      last: o.last && typeof o.last.id === 'string' && typeof o.last.t === 'number' ? { id: o.last.id, t: o.last.t } : null,
    };
  };

  // 2つの記録を合体する。リセット（epoch）が新しい方を優先、同じなら「クリア済み」を全部足す
  function merge(a, b) {
    a = tidy(a); b = tidy(b);
    if (a.epoch !== b.epoch) return a.epoch > b.epoch ? a : b;
    const last = !a.last ? b.last : !b.last ? a.last : a.last.t >= b.last.t ? a.last : b.last;
    const out = { done: Object.assign({}, a.done, b.done), games: {}, epoch: a.epoch, last };
    new Set(Object.keys(a.games).concat(Object.keys(b.games))).forEach((lv) => {
      const x = a.games[lv] || {}, y = b.games[lv] || {};
      out.games[lv] = { w: Math.max(x.w || 0, y.w || 0), l: Math.max(x.l || 0, y.l || 0), d: Math.max(x.d || 0, y.d || 0) };
    });
    return out;
  }
  const same = (a, b) => JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));

  const Store = {
    data: empty(),
    cloud: 'connecting', // connecting / on / off
    listeners: [],
    onChange(fn) { this.listeners.push(fn); },
    emit() { this.listeners.forEach((fn) => fn()); },

    load() {
      try { this.data = tidy(JSON.parse(localStorage.getItem(KEY))); } catch (e) { this.data = empty(); }
    },

    save() {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* 保存できない環境でも動かす */ }
      this.push();
    },

    reset() {
      this.data = empty();
      this.data.epoch = Date.now();
      this.save();
    },

    // ---- クラウド（Claudeアカウントごとの非公開の保存場所） ----
    async connect() {
      const timer = setTimeout(() => { if (this.cloud === 'connecting') { this.cloud = 'off'; this.emit(); } }, 15000);
      try {
        if (!window.claude || !window.claude.use) throw new Error('no runtime');
        const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]);
        if (!db || !user) throw new Error('no db');
        const id = await user.id();
        if (!id) throw new Error('no id');
        this.ref = db.doc('data/users/' + id + '/progress');
        const snap = await this.ref.get();
        // キャッシュだけで「空」と言われたときは、空と決めつけない（上書き事故を防ぐ）
        if (!snap.exists && snap.metadata && snap.metadata.fromCache) throw new Error('cache only');
        const remote = snap.exists ? snap.data() : null;
        const merged = remote ? merge(this.data, remote) : this.data;
        this.data = merged;
        try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* noop */ }
        this.cloudReady = true;
        this.cloud = 'on';
        if (!remote || !same(merged, remote)) this.push();
        clearTimeout(timer);
        this.emit();
      } catch (e) {
        clearTimeout(timer);
        this.cloud = 'off';
        this.emit();
      }
    },

    // 書き込みは同時に1つだけ。途中で変わったら最後の状態をもう一度書く
    push() {
      if (!this.cloudReady || !this.ref) return;
      if (this.writing) { this.again = true; return; }
      this.writing = true;
      const body = JSON.parse(JSON.stringify(this.data));
      Promise.resolve(this.ref.set(body)).catch(() => {}).then(() => {
        this.writing = false;
        if (this.again) { this.again = false; this.push(); }
      });
    },

    // ---- 復活の呪文 ----
    allIds() {
      return window.CHAPTERS.slice().sort((a, b) => a.no - b.no).flatMap((c) => c.lessons.map((l) => l.id));
    },

    code() {
      const ids = this.allIds();
      const bits = ids.map((id) => (this.data.done[id] ? 1 : 0));
      while (bits.length % 5) bits.push(0);
      let s = '';
      let sum = 7;
      for (let i = 0; i < bits.length; i += 5) {
        const v = bits[i] * 16 + bits[i + 1] * 8 + bits[i + 2] * 4 + bits[i + 3] * 2 + bits[i + 4];
        s += CODE_CHARS[v];
        sum = (sum * 31 + v + i) % 32;
      }
      s += CODE_CHARS[sum];
      return s.match(/.{1,3}/g).join('-');
    },

    // 呪文から復元。成功したら復元したレッスン数、失敗なら -1
    restore(text) {
      const s = String(text || '').toUpperCase().replace(/[^0-9A-Z]/g, '');
      const ids = this.allIds();
      const n = Math.ceil(ids.length / 5);
      if (s.length !== n + 1) return -1;
      const vals = [];
      for (const ch of s) {
        const v = CODE_CHARS.indexOf(ch);
        if (v < 0) return -1;
        vals.push(v);
      }
      let sum = 7;
      for (let k = 0; k < n; k++) sum = (sum * 31 + vals[k] + k * 5) % 32;
      if (sum !== vals[n]) return -1;
      const restored = { done: {}, games: this.data.games, epoch: this.data.epoch, last: this.data.last };
      ids.forEach((id, i) => {
        const v = vals[Math.floor(i / 5)];
        if ((v >> (4 - (i % 5))) & 1) restored.done[id] = true;
      });
      this.data = merge(this.data, restored);
      this.save();
      this.emit();
      return Object.keys(restored.done).length;
    },
  };

  Store.load();
  window.Store = Store;
  window.StoreUtil = { merge };
})();

// Faux Firebase en mémoire, pour tester l'interface sans compte Firebase.
(() => {
  const store = {}; // collection -> Map(id -> data)
  const listeners = [];
  let n = 0;
  const col = name => (store[name] = store[name] || new Map());
  const snapDoc = (id, data) => ({id, exists: data !== undefined, data: () => data && JSON.parse(JSON.stringify(data)), metadata: {fromCache: false, hasPendingWrites: false}});
  const notify = name => listeners.filter(l => l.name === name).forEach(l => l.fire());
  const seed = window.__SEED || {};
  Object.keys(seed).forEach(c => seed[c].forEach(d => col(c).set(d.id, d.data)));

  function query(name, order, lim) {
    return {
      orderBy(f, dir = 'asc') { return query(name, [f, dir], lim); },
      limit(k) { return query(name, order, k); },
      get() { return Promise.resolve(qsnap()); },
      onSnapshot(next) {
        const l = {name, fire: () => setTimeout(() => next(qsnap()), 0)};
        listeners.push(l); l.fire();
        return () => listeners.splice(listeners.indexOf(l), 1);
      }
    };
    function qsnap() {
      let docs = [...col(name).entries()].map(([id, d]) => snapDoc(id, d));
      if (order) docs.sort((a, b) => (a.data()[order[0]] > b.data()[order[0]] ? 1 : -1) * (order[1] === 'desc' ? -1 : 1));
      if (lim) docs = docs.slice(0, lim);
      return {docs, size: docs.length, empty: !docs.length, metadata: {fromCache: false}};
    }
  }
  function docRef(name, id) {
    return {
      id,
      get: () => Promise.resolve(snapDoc(id, col(name).get(id))),
      set: async d => { col(name).set(id, JSON.parse(JSON.stringify(d))); notify(name); },
      update: async d => {
        const cur = col(name).get(id);
        if (!cur) throw {code: 'not-found'};
        col(name).set(id, {...cur, ...JSON.parse(JSON.stringify(d))}); notify(name);
      },
      delete: async () => { col(name).delete(id); notify(name); },
      collection: sub => fs.collection(name + '/' + id + '/' + sub)
    };
  }
  const fs = {
    collection(name) {
      const q = query(name);
      return {...q, doc: id => docRef(name, id || 'id' + (++n) + Date.now()), add: async d => { const r = docRef(name, 'id' + (++n) + Date.now()); await r.set(d); return r; }};
    },
    enablePersistence: () => Promise.resolve()
  };
  window.firebase = {
    apps: [],
    initializeApp(c) { this.apps.push(c); return {}; },
    auth: () => ({signInAnonymously: () => window.__AUTH_FAIL ? Promise.reject({code: window.__AUTH_FAIL}) : Promise.resolve({user: {uid: 'test'}})}),
    firestore: () => fs
  };
  window.__store = store;
})();

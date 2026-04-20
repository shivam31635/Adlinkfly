const { getDb, newId } = require('./firebase');

const Link = {
  async create(data) {
    const db = getDb();
    const id = newId();
    const link = {
      _id: id,
      user: data.user,
      originalUrl: data.originalUrl,
      shortCode: data.shortCode,
      title: data.title || data.originalUrl.substring(0, 60),
      totalViews: 0,
      earnings: 0,
      isActive: true,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await db.ref(`links/${id}`).set(link);
    await db.ref(`idx/shortCodeToLink/${data.shortCode}`).set(id);
    await db.ref(`idx/userLinks/${data.user}/${id}`).set(true);
    return link;
  },

  async findById(id) {
    if (!id) return null;
    const snap = await getDb().ref(`links/${id}`).once('value');
    return snap.val();
  },

  async findOne(query) {
    if (query._id) return this.findById(query._id);

    if (query.shortCode !== undefined) {
      const idSnap = await getDb().ref(`idx/shortCodeToLink/${query.shortCode}`).once('value');
      if (!idSnap.val()) return null;
      const link = await this.findById(idSnap.val());
      if (!link) return null;
      if (query.isActive !== undefined && link.isActive !== query.isActive) return null;
      return link;
    }

    // Fallback: scan (slow, use sparingly)
    const snap = await getDb().ref('links').once('value');
    let found = null;
    snap.forEach(child => {
      if (found) return;
      const l = child.val();
      let match = true;
      for (const [k, v] of Object.entries(query)) {
        if (l[k] !== v) { match = false; break; }
      }
      if (match) found = l;
    });
    return found;
  },

  async findAllByUser(userId, filter = {}, skip = 0, limit = 20, sortField = 'createdAt', sortDir = -1) {
    const db = getDb();
    const indexSnap = await db.ref(`idx/userLinks/${userId}`).once('value');
    if (!indexSnap.val()) return [];

    const ids = Object.keys(indexSnap.val());
    let links = await Promise.all(ids.map(id => this.findById(id)));
    links = links.filter(Boolean);

    if (filter.originalUrl?.$regex) {
      links = links.filter(l => l.originalUrl?.toLowerCase().includes(filter.originalUrl.$regex.toLowerCase()));
    }
    if (filter.isActive !== undefined) {
      links = links.filter(l => l.isActive === filter.isActive);
    }

    links.sort((a, b) => sortDir === -1
      ? (b[sortField] || 0) - (a[sortField] || 0)
      : (a[sortField] || 0) - (b[sortField] || 0));

    return links.slice(skip, skip + limit);
  },

  async countByUser(userId, filter = {}) {
    const indexSnap = await getDb().ref(`idx/userLinks/${userId}`).once('value');
    if (!indexSnap.val()) return 0;
    const ids = Object.keys(indexSnap.val());

    if (Object.keys(filter).length === 0) return ids.length;

    let links = await Promise.all(ids.map(id => this.findById(id)));
    links = links.filter(Boolean);
    if (filter.originalUrl?.$regex) {
      links = links.filter(l => l.originalUrl?.toLowerCase().includes(filter.originalUrl.$regex.toLowerCase()));
    }
    return links.length;
  },

  async findAll(skip = 0, limit = 20) {
    const snap = await getDb().ref('links').once('value');
    let links = [];
    snap.forEach(child => { links.push(child.val()); });
    links.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return links.slice(skip, skip + limit);
  },

  async countDocuments() {
    const snap = await getDb().ref('links').once('value');
    return snap.numChildren();
  },

  async save(link) {
    link.updatedAt = Date.now();
    await getDb().ref(`links/${link._id}`).set(link);
    return link;
  },

  async deleteById(id) {
    const db = getDb();
    const link = await this.findById(id);
    if (!link) return;
    await db.ref(`links/${id}`).remove();
    if (link.shortCode) await db.ref(`idx/shortCodeToLink/${link.shortCode}`).remove();
    if (link.user) await db.ref(`idx/userLinks/${link.user}/${id}`).remove();
  },

  async deleteByUser(userId) {
    const db = getDb();
    const indexSnap = await db.ref(`idx/userLinks/${userId}`).once('value');
    if (!indexSnap.val()) return;
    const ids = Object.keys(indexSnap.val());
    for (const id of ids) {
      await this.deleteById(id);
    }
  }
};

module.exports = Link;

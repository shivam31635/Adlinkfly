const { getDb, newId } = require('./firebase');

const Click = {
  async create(data) {
    const db = getDb();
    const id = newId();
    const click = {
      _id: id,
      link: data.link,
      user: data.user || null,
      ip: data.ip || '',
      country: data.country || 'Unknown',
      earnings: data.earnings || 0,
      createdAt: Date.now()
    };
    await db.ref(`clicks/${id}`).set(click);
    await db.ref(`idx/linkClicks/${data.link}/${id}`).set(true);
    if (data.user) await db.ref(`idx/userClicks/${data.user}/${id}`).set(true);

    // Store in daily stats index for fast aggregation
    const dateKey = new Date().toISOString().substring(0, 10); // YYYY-MM-DD
    await db.ref(`idx/dailyStats/${data.user || 'anon'}/${dateKey}/views`).transaction(v => (v || 0) + 1);
    await db.ref(`idx/dailyStats/${data.user || 'anon'}/${dateKey}/earnings`).transaction(v => (v || 0) + (data.earnings || 0));

    return click;
  },

  async findByLink(linkId, limit = 100) {
    const db = getDb();
    const indexSnap = await db.ref(`idx/linkClicks/${linkId}`).once('value');
    if (!indexSnap.val()) return [];
    const ids = Object.keys(indexSnap.val()).slice(-limit);
    const clicks = await Promise.all(ids.map(id => db.ref(`clicks/${id}`).once('value').then(s => s.val())));
    return clicks.filter(Boolean).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  },

  async deleteByLink(linkId) {
    const db = getDb();
    const indexSnap = await db.ref(`idx/linkClicks/${linkId}`).once('value');
    if (!indexSnap.val()) return;
    const ids = Object.keys(indexSnap.val());
    for (const id of ids) {
      await db.ref(`clicks/${id}`).remove();
    }
    await db.ref(`idx/linkClicks/${linkId}`).remove();
  },

  async countDocuments() {
    const snap = await getDb().ref('clicks').once('value');
    return snap.numChildren();
  },

  // Get daily stats for a user in a month (uses pre-aggregated index)
  async getDailyStatsByUser(userId, yearMonth) {
    const db = getDb();
    const statsSnap = await db.ref(`idx/dailyStats/${userId}`).once('value');
    if (!statsSnap.val()) return [];

    const all = [];
    statsSnap.forEach(child => {
      const dateKey = child.key; // YYYY-MM-DD
      if (dateKey.startsWith(yearMonth)) {
        const data = child.val();
        // Format: DD-MM-YYYY
        const parts = dateKey.split('-');
        const formattedDate = `${parts[2]}-${parts[1]}-${parts[0]}`;
        all.push({
          _id: formattedDate,
          views: data.views || 0,
          earnings: data.earnings || 0
        });
      }
    });

    return all.sort((a, b) => b._id.localeCompare(a._id));
  },

  // Get total earnings for admin dashboard
  async getTotalEarnings() {
    const snap = await getDb().ref('clicks').once('value');
    let total = 0;
    snap.forEach(child => {
      total += child.val()?.earnings || 0;
    });
    return total;
  }
};

module.exports = Click;

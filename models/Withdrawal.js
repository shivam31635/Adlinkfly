const { getDb, newId } = require('./firebase');

const Withdrawal = {
  async create(data) {
    const db = getDb();
    const id = newId();
    const w = {
      _id: id,
      user: data.user,
      amount: data.amount,
      method: data.method,
      accountDetails: data.accountDetails,
      status: 'pending',
      note: data.note || '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };
    await db.ref(`withdrawals/${id}`).set(w);
    await db.ref(`idx/userWithdrawals/${data.user}/${id}`).set(true);
    await db.ref(`idx/statusWithdrawals/pending/${id}`).set(true);
    return w;
  },

  async findById(id) {
    if (!id) return null;
    const snap = await getDb().ref(`withdrawals/${id}`).once('value');
    return snap.val();
  },

  async findByUser(userId) {
    const db = getDb();
    const indexSnap = await db.ref(`idx/userWithdrawals/${userId}`).once('value');
    if (!indexSnap.val()) return [];
    const ids = Object.keys(indexSnap.val());
    const ws = await Promise.all(ids.map(id => db.ref(`withdrawals/${id}`).once('value').then(s => s.val())));
    return ws.filter(Boolean).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  },

  async findByStatus(status) {
    const db = getDb();
    const indexSnap = await db.ref(`idx/statusWithdrawals/${status}`).once('value');
    if (!indexSnap.val()) return [];
    const ids = Object.keys(indexSnap.val());
    const ws = await Promise.all(ids.map(id => db.ref(`withdrawals/${id}`).once('value').then(s => s.val())));
    const result = ws.filter(Boolean);

    // Populate user info
    const User = require('./User');
    for (const w of result) {
      if (w.user) {
        const user = await User.findById(w.user);
        w.userInfo = user ? { username: user.username, email: user.email } : null;
      }
    }
    return result.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
  },

  async countByStatus(status) {
    const snap = await getDb().ref(`idx/statusWithdrawals/${status}`).once('value');
    return snap.numChildren();
  },

  async updateStatus(id, status) {
    const db = getDb();
    const w = await this.findById(id);
    if (!w) return null;

    // Re-index status
    await db.ref(`idx/statusWithdrawals/${w.status}/${id}`).remove();
    await db.ref(`idx/statusWithdrawals/${status}/${id}`).set(true);

    w.status = status;
    w.updatedAt = Date.now();
    await db.ref(`withdrawals/${id}`).update({ status, updatedAt: w.updatedAt });
    return w;
  },

  async deleteByUser(userId) {
    const db = getDb();
    const indexSnap = await db.ref(`idx/userWithdrawals/${userId}`).once('value');
    if (!indexSnap.val()) return;
    const ids = Object.keys(indexSnap.val());
    for (const id of ids) {
      const w = await this.findById(id);
      if (w) {
        await db.ref(`withdrawals/${id}`).remove();
        await db.ref(`idx/statusWithdrawals/${w.status}/${id}`).remove();
      }
    }
    await db.ref(`idx/userWithdrawals/${userId}`).remove();
  }
};

module.exports = Withdrawal;

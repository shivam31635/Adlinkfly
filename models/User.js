const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { getDb, newId, emailKey } = require('./firebase');

const User = {
  async create(data) {
    const db = getDb();
    const id = newId();
    const hashedPassword = await bcrypt.hash(data.password, 12);
    const apiToken = crypto.randomBytes(20).toString('hex');
    const referralCode = crypto.randomBytes(5).toString('hex');

    const user = {
      _id: id,
      username: data.username,
      email: data.email.toLowerCase(),
      password: hashedPassword,
      apiToken,
      balance: 0,
      totalEarnings: 0,
      referralCode,
      referredBy: data.referredBy || null,
      referralEarnings: 0,
      isAdmin: data.isAdmin || false,
      isActive: data.isActive !== undefined ? data.isActive : true,
      withdrawalMethod: data.withdrawalMethod || '',
      withdrawalAccount: data.withdrawalAccount || '',
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    await db.ref(`users/${id}`).set(user);
    await db.ref(`idx/emailToUser/${emailKey(user.email)}`).set(id);
    await db.ref(`idx/usernameToUser/${user.username.toLowerCase()}`).set(id);
    await db.ref(`idx/apiTokenToUser/${apiToken}`).set(id);
    await db.ref(`idx/refCodeToUser/${referralCode}`).set(id);
    return user;
  },

  async findById(id) {
    if (!id) return null;
    const snap = await getDb().ref(`users/${id}`).once('value');
    return snap.val();
  },

  async findOne(query) {
    if (!query) return null;

    if (query._id && typeof query._id === 'string') return this.findById(query._id);

    if (query.email && !query.$or) {
      const idSnap = await getDb().ref(`idx/emailToUser/${emailKey(query.email)}`).once('value');
      if (!idSnap.val()) return null;
      return this.findById(idSnap.val());
    }

    if (query.username && !query.$or) {
      const idSnap = await getDb().ref(`idx/usernameToUser/${query.username.toLowerCase()}`).once('value');
      if (!idSnap.val()) return null;
      return this.findById(idSnap.val());
    }

    if (query.apiToken) {
      const idSnap = await getDb().ref(`idx/apiTokenToUser/${query.apiToken}`).once('value');
      if (!idSnap.val()) return null;
      const user = await this.findById(idSnap.val());
      if (query.isActive !== undefined && user?.isActive !== query.isActive) return null;
      return user;
    }

    if (query.referralCode) {
      const idSnap = await getDb().ref(`idx/refCodeToUser/${query.referralCode}`).once('value');
      if (!idSnap.val()) return null;
      return this.findById(idSnap.val());
    }

    if (query.$or) {
      const excludeId = query._id?.$ne || null;
      for (const cond of query.$or) {
        const result = await this.findOne(cond);
        if (result && result._id !== excludeId) return result;
      }
      return null;
    }

    return null;
  },

  async findAll(filter = {}, sortField = 'createdAt', sortDir = -1, skip = 0, limit = 1000) {
    const snap = await getDb().ref('users').once('value');
    let users = [];
    snap.forEach(child => { users.push(child.val()); });

    if (filter.referredBy) users = users.filter(u => u.referredBy === filter.referredBy);

    if (filter.$or) {
      users = users.filter(u =>
        filter.$or.some(cond => {
          if (cond.username?.$regex) return u.username?.toLowerCase().includes(cond.username.$regex.toLowerCase());
          if (cond.email?.$regex) return u.email?.toLowerCase().includes(cond.email.$regex.toLowerCase());
          return false;
        })
      );
    }

    users.sort((a, b) => sortDir === -1
      ? (b[sortField] || 0) - (a[sortField] || 0)
      : (a[sortField] || 0) - (b[sortField] || 0));

    return users.slice(skip, skip + limit);
  },

  async countDocuments(filter = {}) {
    const snap = await getDb().ref('users').once('value');
    let count = 0;
    snap.forEach(child => {
      const u = child.val();
      if (filter.$or) {
        if (filter.$or.some(cond => {
          if (cond.username?.$regex) return u.username?.toLowerCase().includes(cond.username.$regex.toLowerCase());
          if (cond.email?.$regex) return u.email?.toLowerCase().includes(cond.email.$regex.toLowerCase());
          return false;
        })) count++;
      } else {
        count++;
      }
    });
    return count;
  },

  async findByIdAndUpdate(id, update, options = {}) {
    const db = getDb();
    const user = await this.findById(id);
    if (!user && !options.upsert) return null;

    const updates = {};
    if (update.$inc) {
      for (const [k, v] of Object.entries(update.$inc)) {
        updates[k] = (user?.[k] || 0) + v;
      }
    }
    if (update.$set) Object.assign(updates, update.$set);
    for (const [k, v] of Object.entries(update)) {
      if (!k.startsWith('$')) updates[k] = v;
    }
    updates.updatedAt = Date.now();

    const oldEmail = user?.email;
    const oldUsername = user?.username;

    await db.ref(`users/${id}`).update(updates);

    if (updates.email && oldEmail && emailKey(oldEmail) !== emailKey(updates.email)) {
      await db.ref(`idx/emailToUser/${emailKey(oldEmail)}`).remove();
      await db.ref(`idx/emailToUser/${emailKey(updates.email)}`).set(id);
    }
    if (updates.username && oldUsername && oldUsername.toLowerCase() !== updates.username.toLowerCase()) {
      await db.ref(`idx/usernameToUser/${oldUsername.toLowerCase()}`).remove();
      await db.ref(`idx/usernameToUser/${updates.username.toLowerCase()}`).set(id);
    }

    return { ...(user || {}), ...updates };
  },

  async save(user) {
    const db = getDb();
    user.updatedAt = Date.now();
    if (user.password && user.password.length < 60) {
      user.password = await bcrypt.hash(user.password, 12);
    }
    await db.ref(`users/${user._id}`).set(user);
    return user;
  },

  async deleteById(id) {
    const db = getDb();
    const user = await this.findById(id);
    if (!user) return;
    await db.ref(`users/${id}`).remove();
    if (user.email) await db.ref(`idx/emailToUser/${emailKey(user.email)}`).remove();
    if (user.username) await db.ref(`idx/usernameToUser/${user.username.toLowerCase()}`).remove();
    if (user.apiToken) await db.ref(`idx/apiTokenToUser/${user.apiToken}`).remove();
    if (user.referralCode) await db.ref(`idx/refCodeToUser/${user.referralCode}`).remove();
  },

  comparePassword(user, password) {
    return bcrypt.compare(password, user.password);
  }
};

module.exports = User;

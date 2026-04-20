const { getDb } = require('./firebase');

const Settings = {
  async getSettings() {
    const snap = await getDb().ref('settings').once('value');
    if (snap.val()) return snap.val();

    // Create defaults
    const defaults = {
      siteName: 'AdLinkFly',
      siteUrl: process.env.SITE_URL || 'http://localhost:3000',
      cpmRate: 0.40,
      minWithdrawal: 5,
      referralRate: 20,
      adScript: '',
      announcement: '',
      maintenanceMode: false,
      updatedAt: Date.now()
    };
    await getDb().ref('settings').set(defaults);
    return defaults;
  },

  async update(data) {
    data.updatedAt = Date.now();
    await getDb().ref('settings').update(data);
    return data;
  }
};

module.exports = Settings;

const admin = require('firebase-admin');
let db;

function getDb() {
  if (!db) {
    if (!admin.apps.length) {
      let serviceAccount;
      if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        serviceAccount = JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
      } else {
        try {
          serviceAccount = require('../firebase-service-account.json');
        } catch (e) {
          throw new Error('Firebase credentials missing. Set FIREBASE_SERVICE_ACCOUNT env var.');
        }
      }
      admin.initializeApp({
        credential: admin.credential.cert(serviceAccount),
        databaseURL: process.env.FIREBASE_DATABASE_URL
      });
    }
    db = admin.database();
  }
  return db;
}

function newId() {
  return getDb().ref().push().key;
}

function emailKey(email) {
  return (email || '').toLowerCase().replace(/\./g, ',').replace(/@/g, '_at_');
}

module.exports = { getDb, newId, emailKey };

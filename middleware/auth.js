const requireAuth = (req, res, next) => {
  if (!req.session.userId) {
    req.flash('error', 'Please login to continue');
    return res.redirect('/login');
  }
  next();
};

const redirectIfAuth = (req, res, next) => {
  if (req.session.userId) {
    return res.redirect('/dashboard');
  }
  next();
};

module.exports = { requireAuth, redirectIfAuth };

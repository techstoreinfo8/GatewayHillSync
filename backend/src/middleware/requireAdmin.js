function requireAdmin(req, res, next) {
  if (req.session?.authenticated === true) {
    return next();
  }

  return res.status(401).json({
    success: false,
    message: 'Authentication required. Please log in.',
  });
}

module.exports = requireAdmin;
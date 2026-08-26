const checkQRPermission = (permission) => {
  return (req, res, next) => {
    if (!req.qrAccess) {
      return res.status(403).json({
        success: false,
        message: "QR access not validated",
      });
    }

    if (!req.qrAccess.permissions?.[permission]) {
      return res.status(403).json({
        success: false,
        message: `You do not have ${permission} permission`,
      });
    }

    next();
  };
};

module.exports = checkQRPermission;

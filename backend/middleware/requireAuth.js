const jwt = require("jsonwebtoken");
const { cookieName, jwtSecret } = require("../config/auth");

const requireAuth = (req, res, next) => {
    const token = req.cookies[cookieName];

    if (!token) {
        return res.status(401).json({
            success: false,
            message: "Please sign in to continue"
        });
    }

    try {
        req.auth = jwt.verify(token, jwtSecret, {
            issuer: "student-management-system"
        });
        return next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) {
            return res.status(401).json({
                success: false,
                message: "Your session has expired. Please sign in again."
            });
        }

        return next(error);
    }
};

module.exports = requireAuth;

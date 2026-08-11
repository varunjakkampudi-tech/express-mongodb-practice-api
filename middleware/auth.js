const validateUser = (req, res, next) => {
    const { authorization } = req.headers;

    if (authorization !== "varun") {
        return res.status(401).json({
            error: "Invalid login"
        });
    }

    next();
};

module.exports = validateUser;

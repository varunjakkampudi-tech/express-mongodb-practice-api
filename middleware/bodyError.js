// Match the parser's documented error types, not its implementation-specific messages.
const bodyErrors = new Map([
    ["entity.parse.failed", [400, "Invalid request body"]],
    ["querystring.parse.rangeError", [400, "Invalid request body"]],
    ["request.size.invalid", [400, "Invalid request body"]],
    ["request.aborted", [400, "Invalid request body"]],
    ["entity.too.large", [413, "Request body is too large"]],
    ["parameters.too.many", [413, "Request body is too large"]],
    ["charset.unsupported", [415, "Unsupported request body encoding"]],
    ["encoding.unsupported", [415, "Unsupported request body encoding"]],
]);

module.exports = function bodyError(error, _req, res, next) {
    if (res.headersSent) return next(error);
    const [status, message] = bodyErrors.get(error.type) ?? [500, "Unable to read the request body"];
    return res.status(status).json({ error: message });
};

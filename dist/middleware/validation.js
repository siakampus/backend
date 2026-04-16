export const validatePagination = (req, res, next) => {
    const { skip = '0', take = '10' } = req.query;
    const skipNum = parseInt(skip, 10);
    const takeNum = parseInt(take, 10);
    if (isNaN(skipNum) || skipNum < 0) {
        res.status(400).json({
            error: 'Invalid skip parameter',
            message: 'skip must be a non-negative integer',
        });
        return;
    }
    if (isNaN(takeNum) || takeNum < 1 || takeNum > 100) {
        res.status(400).json({
            error: 'Invalid take parameter',
            message: 'take must be between 1 and 100',
        });
        return;
    }
    req.pagination = { skip: skipNum, take: takeNum };
    next();
};
export const validateRegistrationFilters = (req, res, next) => {
    const { status, programChoice1Faculty } = req.query;
    req.filters = {};
    if (status) {
        req.filters.status = status;
    }
    if (programChoice1Faculty) {
        req.filters.programChoice1Faculty = programChoice1Faculty;
    }
    next();
};

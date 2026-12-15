// Builds the paginated result returned by list endpoints
module.exports = (items, totalRecords, { page, limit }) => ({
  items,
  pagination: { page, limit, totalRecords, totalPages: Math.ceil(totalRecords / limit) },
});

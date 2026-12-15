const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const swaggerSpec = require('./config/swagger');
const authRoutes = require('./routes/authRoutes');
const urlRoutes = require('./routes/urlRoutes');
const adminRoutes = require('./routes/adminRoutes');
const urlController = require('./controllers/urlController');
const { apiLimiter } = require('./middleware/rateLimit');
const { notFound, errorHandler } = require('./middleware/errorHandler');
const respond = require('./utils/respond');

const app = express();

// Hosts like Render sit behind a proxy; this lets rate limiting see the real client IP
if (env.nodeEnv === 'production') app.set('trust proxy', 1);

app.use(helmet()); // security headers
app.use(cors()); // allow other websites/apps to call the API
app.use(express.json({ limit: '10kb' })); // read JSON request bodies

app.get('/', (req, res) =>
  respond(res, 200, 'URL Shortener API is running', { docs: `${env.baseUrl}/api-docs` })
);
app.get('/health', (req, res) => respond(res, 200, 'OK'));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api', apiLimiter);
app.use('/api/auth', authRoutes);
app.use('/api/urls', urlRoutes);
app.use('/api/admin', adminRoutes);

// Public redirect. Keep it after the other routes because it matches any single word.
app.get('/:code', urlController.redirect);

app.use(notFound);
app.use(errorHandler);

module.exports = app;

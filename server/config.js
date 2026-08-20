module.exports = {
  PORT: process.env.PORT || 5000,
  JWT_SECRET: process.env.JWT_SECRET || 'connect_pulse_super_secret_jwt_key_2026_x99!@',
  DB_PATH: process.env.DB_PATH || 'connect_pulse.db',
  UPLOAD_DIR: 'uploads/'
};

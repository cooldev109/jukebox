module.exports = {
  apps: [
    {
      name: 'jukebox-backend',
      script: 'dist/server.js',
      cwd: './apps/backend',
      instances: 1,
      exec_mode: 'fork',
      env_production: {
        NODE_ENV: 'production',
        PORT: 3000,
      },
      max_memory_restart: '500M',
      error_file: '/var/log/jukebox/error.log',
      out_file: '/var/log/jukebox/out.log',
      merge_logs: true,
      log_date_format: 'YYYY-MM-DD HH:mm:ss Z',
    },
  ],
};

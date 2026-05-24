module.exports = {
  apps: [
    {
      name: 'projeto-contas-server',
      script: 'src/app.js',
      cwd: __dirname,
      instances: 1,
      exec_mode: 'fork'
    }
  ]
};
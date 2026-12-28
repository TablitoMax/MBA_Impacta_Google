import { ConfigError, loadConfig } from './config/config.ts';
import { createApp } from './http/app.ts';

function main(): void {
  let config;
  try {
    config = loadConfig(process.env, process.cwd());
  } catch (error) {
    if (error instanceof ConfigError) {
      console.error(error.message);
    } else {
      console.error('Falha ao carregar a configuração do servidor.');
    }
    process.exit(1);
  }

  const server = createApp({ config });

  const shutdown = (): void => {
    server.close(() => {
      process.exit(0);
    });
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  server.listen(config.port, () => {
    console.log(`BuscaChat em execução em http://localhost:${config.port}`);
  });
}

main();

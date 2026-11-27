import { createDemoServer } from './server.mjs';

const port = Number(process.env.PORT ?? 4317);
const server = createDemoServer();
server.listen(port, '127.0.0.1', () => {
  console.log(`Taskora demo · http://127.0.0.1:${server.address().port}`);
});

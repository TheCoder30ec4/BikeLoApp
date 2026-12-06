import { setupServer } from 'msw/node';

// No default handlers: each test declares the network it needs.
export const server = setupServer();

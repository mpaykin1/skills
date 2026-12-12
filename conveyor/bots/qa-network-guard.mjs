// Close before connecting to a server: HTTP routing does not cover WebSocket.
export async function blockExternalWebSockets(page, errors) {
  await page.routeWebSocket('**/*', socket => {
    errors.push('Внешний WebSocket: ' + socket.url());
    socket.close();
  });
}

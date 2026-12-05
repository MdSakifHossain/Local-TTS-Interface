// Dummy that exits with code 3 shortly after start, without ever
// serving /health. Used to test crash detection during startup.

console.log("crash-fixture: about to exit");
setTimeout(() => process.exit(3), 150);